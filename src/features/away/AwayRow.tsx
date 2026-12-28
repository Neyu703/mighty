import { useState } from "react";
import type { Away } from "../../core/away";
import { timeOf } from "../../core/calendar";
import { useFormat, useMessages } from "../../i18n";
import { Icon } from "../../shared/ui/Icon";
import { AwayDialog } from "./AwayDialog";

/** Time off on a day of the calendar; a tap changes or deletes it. */
export function AwayRow({ entry }: { entry: Away }) {
  const m = useMessages();
  const format = useFormat();
  const [open, setOpen] = useState(false);
  const { reason, from, to } = entry;
  return (
    <>
      <button type="button" className="row" onClick={() => setOpen(true)}>
        <Icon name={reason} />
        <span className="row__text">
          <span>{m.away.reasons[reason]}</span>
          <small>{[...new Set([from, to])].map((day) => format.day(timeOf(day))).join(" – ")}</small>
        </span>
        <Icon name="chevron" />
      </button>
      {open && <AwayDialog entry={entry} onClose={() => setOpen(false)} />}
    </>
  );
}
