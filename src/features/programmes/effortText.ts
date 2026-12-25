import type { Settings } from "../../core/settings";
import type { Messages } from "../../i18n/en";

/** A target effort in the scale the lifter logs in. */
export const effortText = (rir: number, scale: Settings["effortScale"], m: Messages): string =>
  scale === "rir" ? m.block.rir(rir) : `RPE ${10 - rir}`;
