/**
 * Progress photos: kept on the device only. They are not part of the backup, which is shared more
 * freely than pictures of one's body should be, and have their own export instead.
 */

export const PHOTO_POSES = ["front", "side", "back"] as const;
export type PhotoPose = (typeof PHOTO_POSES)[number];

export interface Photo {
  id: string;
  /** Epoch milliseconds. */
  time: number;
  pose: PhotoPose;
  image: Blob;
}

/** Longest side of a stored photo: sharp on a phone, a few hundred kilobytes each. */
export const PHOTO_MAX_EDGE = 1600;

/** The size a picture is stored at; small ones are not enlarged. */
export function fitWithin(width: number, height: number, edge = PHOTO_MAX_EDGE): [number, number] {
  const scale = Math.min(1, edge / Math.max(width, height));
  return [Math.round(width * scale), Math.round(height * scale)];
}

/** Photos of one pose, oldest first. */
export const photosOf = (photos: readonly Photo[], pose: PhotoPose): Photo[] =>
  photos.filter((photo) => photo.pose === pose).sort((first, second) => first.time - second.time);

export const storageBytes = (photos: readonly Photo[]): number =>
  photos.reduce((total, photo) => total + photo.image.size, 0);

export const megabytes = (bytes: number): number => bytes / (1024 * 1024);

const APP = "mighty-photos";
/** Bytes turned into text per step, small enough for the argument list of one call. */
const CHUNK = 0x8000;

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let start = 0; start < bytes.length; start += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(start, start + CHUNK));
  }
  return btoa(binary);
}

export async function writePhotoFile(photos: readonly Photo[]): Promise<string> {
  const stored = [];
  for (const { id, time, pose, image } of photos) {
    stored.push({ id, time, pose, type: image.type, data: await toBase64(image) });
  }
  return JSON.stringify({ app: APP, photos: stored });
}

function readPhoto(value: unknown): Photo | null {
  const { id, time, pose, type, data } = (value ?? {}) as Record<string, unknown>;
  if (
    typeof id !== "string" ||
    typeof time !== "number" ||
    !PHOTO_POSES.includes(pose as PhotoPose) ||
    typeof type !== "string" ||
    !type.startsWith("image/") ||
    typeof data !== "string"
  ) {
    return null;
  }
  try {
    const bytes = Uint8Array.from(atob(data), (character) => character.charCodeAt(0));
    return { id, time, pose: pose as PhotoPose, image: new Blob([bytes], { type }) };
  } catch {
    return null;
  }
}

/** @returns the usable photos of an exported file, or null when it is none */
export function readPhotoFile(text: string): Photo[] | null {
  try {
    const parsed = JSON.parse(text) as { app?: string; photos?: unknown } | null;
    return parsed?.app === APP && Array.isArray(parsed.photos)
      ? parsed.photos.map(readPhoto).filter((photo) => photo !== null)
      : null;
  } catch {
    return null;
  }
}
