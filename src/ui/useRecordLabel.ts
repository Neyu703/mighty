import type { RecordRow } from "../core/records";
import { useMessages } from "../i18n";

export function useRecordLabel() {
  const m = useMessages();
  return ({ kind, reps }: RecordRow): string => {
    if (kind === "reps") {
      return m.insights.reps(reps!);
    }
    return kind === "bestSession" ? m.insights.bestSession : m.records[kind];
  };
}
