import { dataLoaded, editorSlice, photosSlice, picturesSlice, restorePointsSlice } from "../store/slices";
import { upgradeSettings } from "../core/settings";
import { batched, reduce, type AppStore, type RootState } from "../store";
import type { Change, Collection, Database } from "./database";

const SLICE_STORES = {
  history: "workouts",
  templates: "templates",
  exercises: "exercises",
  body: "body",
  photos: "photos",
  programmes: "programmes",
  pictures: "pictures",
} as const satisfies Record<string, Collection>;

/** The database writes needed to get from one state to the next, by object identity. */
export function diffState(previous: RootState, next: RootState): Change[] {
  const changes: Change[] = [];
  for (const [slice, store] of Object.entries(SLICE_STORES) as [keyof typeof SLICE_STORES, Collection][]) {
    const before = previous[slice];
    const after = next[slice];
    if (before === after) {
      continue;
    }
    for (const [id, item] of Object.entries(after)) {
      if (before[id] !== item) {
        changes.push({ store, put: item });
      }
    }
    for (const id of Object.keys(before)) {
      if (!(id in after)) {
        changes.push({ store, remove: id });
      }
    }
  }
  if (previous.settings !== next.settings) {
    changes.push({ key: "settings", value: next.settings });
  }
  if (previous.editor !== next.editor) {
    changes.push({ key: "editor", value: next.editor });
  }
  if (previous.restorePoints !== next.restorePoints) {
    changes.push({ key: "restorePoints", value: next.restorePoints });
  }
  return changes;
}

/**
 * Loads the stored data into the store and writes every later change immediately,
 * so a running workout survives the app being closed at any moment.
 * @param onError called when a write fails, so the user can be told
 */
export async function connectDatabase(
  store: AppStore,
  database: Database,
  onError: (error: unknown) => void,
): Promise<void> {
  const data = await database.load();
  for (const action of dataLoaded({ ...data, settings: upgradeSettings(data.settings) })) {
    store.dispatch(action);
  }
  store.dispatch(photosSlice.actions.replaced(data.photos ?? []));
  store.dispatch(picturesSlice.actions.replaced(data.pictures ?? []));
  if (data.editor) {
    store.dispatch(editorSlice.actions.editorRestored(data.editor));
  }
  if (data.restorePoints) {
    store.dispatch(restorePointsSlice.actions.loaded(data.restorePoints));
  }
  let previous = store.getState();
  let queue = Promise.resolve();
  // Writes run one after another so they arrive in the order of the changes
  const write = (changes: Change[]): Promise<void> => {
    const written = queue.then(() => database.write(changes));
    queue = written.catch(() => undefined);
    return written;
  };
  store.storage.commit = async (actions) => {
    const state = store.getState();
    const action = batched(actions);
    await write(diffState(state, reduce(state, action)));
    // Written a second time by the subscription below, together with whatever changed meanwhile
    store.dispatch(action);
  };
  store.subscribe(() => {
    const next = store.getState();
    const changes = diffState(previous, next);
    previous = next;
    if (changes.length > 0) {
      write(changes).catch(onError);
    }
  });
}
