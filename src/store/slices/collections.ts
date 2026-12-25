import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { BodyEntry, Exercise, Programme, Template, Workout } from "../../core/types";
import type { Photo } from "../../core/photos";
import type { ExercisePicture } from "../../core/exercisePictures";

const byId = <Item extends { id: string }>(items: Item[]): Record<string, Item> =>
  Object.fromEntries(items.map((item) => [item.id, item]));

function collectionSlice<Item extends { id: string }, Name extends string>(name: Name) {
  return createSlice({
    name,
    initialState: {} as Record<string, Item>,
    reducers: {
      saved: (state, action: PayloadAction<Item[]>) => ({ ...state, ...byId(action.payload) }) as typeof state,
      removed: (state, action: PayloadAction<string>) => {
        delete (state as Record<string, unknown>)[action.payload];
      },
      replaced: (_state, action: PayloadAction<Item[]>) => byId(action.payload) as never,
    },
  });
}

export const historySlice = collectionSlice<Workout, "history">("history");
export const templatesSlice = collectionSlice<Template, "templates">("templates");
export const exercisesSlice = collectionSlice<Exercise, "exercises">("exercises");
export const bodySlice = collectionSlice<BodyEntry, "body">("body");
export const photosSlice = collectionSlice<Photo, "photos">("photos");
export const picturesSlice = collectionSlice<ExercisePicture, "pictures">("pictures");
export const programmesSlice = collectionSlice<Programme, "programmes">("programmes");
