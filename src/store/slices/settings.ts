import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Settings } from "../../core/types";
import { DEFAULT_SETTINGS } from "../../core/settings";

export const settingsSlice = createSlice({
  name: "settings",
  initialState: DEFAULT_SETTINGS,
  reducers: {
    settingsChanged: (state, action: PayloadAction<Partial<Settings>>) => ({ ...state, ...action.payload }),
  },
});
