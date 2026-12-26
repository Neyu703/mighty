import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import {
  fitWithin,
  megabytes,
  photosOf,
  readPhotoFile,
  storageBytes,
  writePhotoFile,
  type Photo,
} from "../../src/core/photos";
import { openDatabase } from "../../src/db/database";
import { connectDatabase } from "../../src/db/persist";
import { createAppStore } from "../../src/store";
import { photosSlice } from "../../src/store/slices";

const photo = (id: string, time: number, pose: Photo["pose"] = "front", bytes = [1, 2, 255]): Photo => ({
  id,
  time,
  pose,
  image: new Blob([new Uint8Array(bytes)], { type: "image/jpeg" }),
});

const bytesOf = async (item: Photo) => [...new Uint8Array(await item.image.arrayBuffer())];

describe("progress photos", () => {
  it("shrinks big pictures only", () => {
    expect(fitWithin(4000, 3000)).toEqual([1600, 1200]);
    expect(fitWithin(300, 400)).toEqual([300, 400]);
  });

  it("lists one pose oldest first and adds up the space", () => {
    const all = [photo("b", 2), photo("a", 1), photo("c", 3, "back")];
    expect(photosOf(all, "front").map((item) => item.id)).toEqual(["a", "b"]);
    expect(storageBytes(all)).toBe(9);
    expect(megabytes(1024 * 1024)).toBe(1);
  });

  it("goes through its own file unchanged, large pictures included", async () => {
    const large = Array.from({ length: 70_000 }, (_, index) => index % 256);
    const [read] = readPhotoFile(await writePhotoFile([photo("a", 1, "side", large)]))!;
    expect(read).toMatchObject({ id: "a", time: 1, pose: "side" });
    expect(read!.image.type).toBe("image/jpeg");
    expect(await bytesOf(read!)).toEqual(large);
  });

  it("refuses foreign files and skips damaged entries", () => {
    for (const text of ["x", "null", "{}", '{"app":"mighty-photos"}']) {
      expect(readPhotoFile(text)).toBeNull();
    }
    const good = { id: "a", time: 1, pose: "front", type: "image/png", data: "AQ==" };
    const damaged = [null, { ...good, pose: "up" }, { ...good, type: "text/html" }, { ...good, data: "%" }, good];
    expect(readPhotoFile(JSON.stringify({ app: "mighty-photos", photos: damaged }))).toHaveLength(1);
  });

  it("is stored on the device and survives a restart", async () => {
    const factory = new IDBFactory();
    const start = async () => {
      const store = createAppStore();
      const database = await openDatabase("photos", factory);
      await connectDatabase(store, database, (error) => {
        throw error;
      });
      return { store, database };
    };
    const first = await start();
    first.store.dispatch(photosSlice.actions.saved([photo("a", 1), photo("b", 2)]));
    first.store.dispatch(photosSlice.actions.removed("b"));
    // Writes run in the background, so wait for what they leave behind rather than for some time
    await vi.waitFor(async () => expect((await first.database.load()).photos?.map((item) => item.id)).toEqual(["a"]));
    first.database.close();
    const { store } = await start();
    expect(Object.keys(store.getState().photos)).toEqual(["a"]);
    expect(await bytesOf(store.getState().photos["a"]!)).toEqual([1, 2, 255]);
  });
});
