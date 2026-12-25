import { withRestorePoint, type RestorePoint } from "../../core/restorePoints";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export const restorePointsSlice = createSlice({
  name: "restorePoints",
  initialState: [] as RestorePoint[],
  reducers: {
    taken: (state, action: PayloadAction<RestorePoint>) => withRestorePoint(state, action.payload),
    loaded: (_state, action: PayloadAction<RestorePoint[]>) => action.payload,
  },
});
