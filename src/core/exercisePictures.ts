/** Own photos of exercises: small enough to keep many of them, stored on the device. */

/** One picture per exercise, so the id is the one of the exercise. */
export interface ExercisePicture {
  id: string;
  /** A data URL, so that it can go into a backup as it is. */
  data: string;
}

/** Longest side of a stored picture: enough to recognise a machine, some ten kilobytes each. */
export const PICTURE_MAX_EDGE = 640;

/** Characters of the data URLs, which is what they occupy. */
export const pictureBytes = (pictures: readonly ExercisePicture[]): number =>
  pictures.reduce((total, picture) => total + picture.data.length, 0);

/** Whether a picture from a file can be shown without loading anything from elsewhere. */
export const isPicture = (value: unknown): value is ExercisePicture => {
  const { id, data } = (value ?? {}) as Partial<Record<keyof ExercisePicture, unknown>>;
  return typeof id === "string" && typeof data === "string" && data.startsWith("data:image/");
};
