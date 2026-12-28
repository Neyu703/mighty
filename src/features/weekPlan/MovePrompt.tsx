import { addDays, dayStart } from "../../core/calendar";
import type { PlannedSession } from "../../core/weekPlan";
import { useFormat, useMessages } from "../../i18n";
import { Prompt } from "../../ui/components/Prompt";
import { useWeekPlan } from "./useWeekPlan";

/** The coming seven days to put one session on, and the one it stands on in the week. */
export function MovePrompt({ session, onClose }: { session: PlannedSession; onClose: () => void }) {
  const m = useMessages();
  const format = useFormat();
  const { now, move } = useWeekPlan();
  const today = dayStart(now);
  const coming = Array.from({ length: 7 }, (_, index) => addDays(today, index));
  const days = session.from > coming.at(-1)! ? [...coming, session.from] : coming;

  return (
    <Prompt title={m.weekPlan.moveNamed(session.template.name)} body={m.weekPlan.moveTo} onClose={onClose}>
      {days
        .filter((day) => day !== session.day)
        .map((day) => (
          <button
            key={day}
            type="button"
            className="button"
            onClick={() => {
              move(session, day);
              onClose();
            }}
          >
            {day === today ? m.weekPlan.toToday : format.dayMonth(day)}
            {day === session.from && ` (${m.weekPlan.back})`}
          </button>
        ))}
    </Prompt>
  );
}
