import type { AppData, BodyEntry, Exercise, Programme, Settings, Template, Workout } from "../core/types";
import type { Photo } from "../core/photos";
import type { ExercisePicture } from "../core/exercisePictures";
import type { RestorePoint } from "../core/restorePoints";
import type { EditorState } from "../store/slices";

export const COLLECTIONS = ["workouts", "templates", "exercises", "body", "photos", "programmes", "pictures"] as const;
export type Collection = (typeof COLLECTIONS)[number];
const KEY_VALUE = "keyValue";

/**
 * Schema changes, one entry per database version. Append only: released entries must never change,
 * so that an app update can never lose data.
 */
const MIGRATIONS: ((db: IDBDatabase) => void)[] = [
  (db) => {
    for (const name of ["workouts", "templates", "exercises"]) {
      db.createObjectStore(name, { keyPath: "id" });
    }
    db.createObjectStore(KEY_VALUE);
  },
  (db) => {
    db.createObjectStore("body", { keyPath: "id" });
  },
  (db) => {
    db.createObjectStore("photos", { keyPath: "id" });
  },
  (db) => {
    db.createObjectStore("programmes", { keyPath: "id" });
  },
  (db) => {
    db.createObjectStore("pictures", { keyPath: "id" });
  },
];

export type Change =
  | { store: Collection; put: Workout | Template | Exercise | BodyEntry | Photo | Programme | ExercisePicture }
  | { store: Collection; remove: string }
  | { key: "settings"; value: Settings }
  | { key: "editor"; value: EditorState }
  | { key: "restorePoints"; value: RestorePoint[] };

export interface StoredData extends Partial<Omit<AppData, "settings">> {
  settings?: Settings;
  editor?: EditorState;
  restorePoints?: RestorePoint[];
  workouts: Workout[];
  templates: Template[];
  customExercises: Exercise[];
  body: BodyEntry[];
  photos?: Photo[];
  pictures?: ExercisePicture[];
  programmes: Programme[];
}

const done = <Result>(request: IDBRequest<Result>): Promise<Result> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export interface Database {
  load(): Promise<StoredData>;
  /** Writes all changes in one transaction. */
  write(changes: Change[]): Promise<void>;
  close(): void;
}

export async function openDatabase(name: string, factory: IDBFactory = indexedDB): Promise<Database> {
  const request = factory.open(name, MIGRATIONS.length);
  request.onupgradeneeded = (event) => {
    for (const migrate of MIGRATIONS.slice(event.oldVersion)) {
      migrate(request.result);
    }
  };
  const db = await done(request);
  // Let a newer app version in another tab upgrade instead of blocking it
  db.onversionchange = () => db.close();

  return {
    async load() {
      const transaction = db.transaction([...COLLECTIONS, KEY_VALUE], "readonly");
      const [
        workouts,
        templates,
        customExercises,
        body,
        photos,
        programmes,
        pictures,
        settings,
        editor,
        restorePoints,
      ] = await Promise.all([
        done(transaction.objectStore("workouts").getAll() as IDBRequest<Workout[]>),
        done(transaction.objectStore("templates").getAll() as IDBRequest<Template[]>),
        done(transaction.objectStore("exercises").getAll() as IDBRequest<Exercise[]>),
        done(transaction.objectStore("body").getAll() as IDBRequest<BodyEntry[]>),
        done(transaction.objectStore("photos").getAll() as IDBRequest<Photo[]>),
        done(transaction.objectStore("programmes").getAll() as IDBRequest<Programme[]>),
        done(transaction.objectStore("pictures").getAll() as IDBRequest<ExercisePicture[]>),
        done(transaction.objectStore(KEY_VALUE).get("settings") as IDBRequest<Settings | undefined>),
        done(transaction.objectStore(KEY_VALUE).get("editor") as IDBRequest<EditorState | undefined>),
        done(transaction.objectStore(KEY_VALUE).get("restorePoints") as IDBRequest<RestorePoint[] | undefined>),
      ]);
      return {
        workouts,
        templates,
        customExercises,
        body,
        photos,
        programmes,
        pictures,
        settings,
        editor,
        restorePoints,
      };
    },
    write(changes) {
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([...COLLECTIONS, KEY_VALUE], "readwrite");
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
        try {
          for (const change of changes) {
            if ("key" in change) {
              transaction.objectStore(KEY_VALUE).put(change.value, change.key);
            } else if ("put" in change) {
              transaction.objectStore(change.store).put(change.put);
            } else {
              transaction.objectStore(change.store).delete(change.remove);
            }
          }
        } catch (error) {
          // Otherwise what was asked for before the failing one would still be stored
          transaction.abort();
          throw error;
        }
      });
    },
    close: () => db.close(),
  };
}
