import { useState } from "react";
import { withDays } from "../../core/weekPlan";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectTemplates } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";
import { Icon } from "../../ui/components/Icon";
import { Prompt } from "../../ui/components/Prompt";
import { Sheet } from "../../ui/components/Sheet";

/** The seven days, each with the templates trained on it. */
export function WeekPlanForm({ onClose }: { onClose: () => void }) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const plan = useAppSelector((state) => state.settings.weekPlan);
  const templates = useAppSelector(selectTemplates);
  // Templates that were deleted drop out when the week is saved
  const [days, setDays] = useState(() =>
    plan.days.map((day) => day.filter((id) => templates.some((template) => template.id === id))),
  );
  const [open, setOpen] = useState<number | null>(null);
  const namesOf = (day: string[]) => day.map((id) => templates.find((template) => template.id === id)!.name).join(", ");
  const toggle = (id: string) =>
    setDays(
      days.map((day, index) =>
        index !== open ? day : day.includes(id) ? day.filter((other) => other !== id) : [...day, id],
      ),
    );

  return (
    <Sheet
      title={m.weekPlan.title}
      onClose={onClose}
      action={
        <button
          type="button"
          className="button button--primary button--small"
          onClick={() => {
            // Saved without a change, the week goes on as it was
            if (JSON.stringify(days) !== JSON.stringify(plan.days)) {
              dispatch(settingsSlice.actions.settingsChanged({ weekPlan: withDays(plan, days, Date.now()) }));
            }
            onClose();
          }}
        >
          {m.common.save}
        </button>
      }
    >
      <div className="list">
        {days.map((day, index) => (
          <button key={index} type="button" className="row" onClick={() => setOpen(index)}>
            <span className="row__text">
              <span>{format.weekdayName(index)}</span>
              <small>{namesOf(day) || m.weekPlan.rest}</small>
            </span>
            <Icon name="chevron" />
          </button>
        ))}
      </div>
      {open !== null && (
        <Prompt title={format.weekdayName(open)} body={m.weekPlan.pick} onClose={() => setOpen(null)}>
          <div className="chips">
            {templates.map((template) => (
              <button
                key={template.id}
                type="button"
                className="chip"
                aria-pressed={days[open]!.includes(template.id)}
                onClick={() => toggle(template.id)}
              >
                {template.name}
              </button>
            ))}
          </div>
          <button type="button" className="button button--primary" onClick={() => setOpen(null)}>
            {m.common.done}
          </button>
        </Prompt>
      )}
    </Sheet>
  );
}
