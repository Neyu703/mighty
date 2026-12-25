import { useState } from "react";
import { blockTemplate } from "../../core/block";
import { newId } from "../../core/ids";
import { adopt, nextPosition, scaled, sessionAt, started, statusOf, totalSessions } from "../../core/programme";
import type { Programme } from "../../core/types";
import { READY_PLANS } from "../../data/programmes";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectTemplates, selectWorkouts } from "../../store/selectors";
import { programmesSlice, templatesSlice, uiSlice } from "../../store/slices";
import { Icon } from "../../ui/components/Icon";
import { Prompt } from "../../ui/components/Prompt";
import { startWorkout } from "../../ui/startWorkout";
import { GeneratorSheet } from "./GeneratorSheet";
import { effortText } from "./effortText";
import { ProgrammeForm } from "./ProgrammeForm";

/** The programmes on the start page, each with its next session. */
export function Programmes() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const programmes = useAppSelector((state) => state.programmes);
  const templates = useAppSelector(selectTemplates);
  const workouts = useAppSelector(selectWorkouts);
  const unit = useAppSelector((state) => state.settings.unit);
  const scale = useAppSelector((state) => state.settings.effortScale);
  const [menu, setMenu] = useState<Programme | null>(null);
  const [editing, setEditing] = useState<Programme | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const list = Object.values(programmes).sort((first, second) => first.name.localeCompare(second.name));
  const save = (programme: Programme) => dispatch(programmesSlice.actions.saved([programme]));
  /** Runs an entry of the menu and closes it. */
  const act = (action: () => void) => () => {
    action();
    setMenu(null);
  };
  const blank = (): Programme => ({
    id: newId(),
    name: "",
    weeks: 6,
    step: 2.5,
    sessions: [],
    startedAt: null,
    paused: false,
    skipped: 0,
  });

  return (
    <>
      <div className="listHeader">
        <h2 className="listTitle">{m.programmes.title}</h2>
        <button type="button" className="button button--quiet button--small" onClick={() => setChoosing(true)}>
          <Icon name="plus" /> {m.programmes.add}
        </button>
      </div>
      {list.map((programme) => {
        const status = statusOf(programme, workouts);
        const position = nextPosition(programme, workouts);
        const total = totalSessions(programme);
        const session = status === "active" ? sessionAt(programme, position) : null;
        const template = templates.find((item) => item.id === session?.templateId);
        return (
          <article key={programme.id} className="programme">
            <div className="programme__head">
              <h3 className="programme__name">{programme.name}</h3>
              <button
                type="button"
                className="templateCard__more programme__more"
                aria-label={`${m.programmes.options}: ${programme.name}`}
                onClick={() => setMenu(programme)}
              >
                <Icon name="more" />
              </button>
            </div>
            <p className="hint">
              {session
                ? `${m.programmes.session(session.week, programme.weeks, session.day)}: ${template?.name ?? m.programmes.missing}`
                : m.programmes.status[status]}
              {session && session.load !== 100 ? ` · ${session.load} %` : ""}
            </p>
            {session?.target && (
              <p className="programme__target">
                {session.target.deload
                  ? m.block.deloadWeek
                  : `${m.block.sets(session.target.sets)} · ${effortText(session.target.rir, scale, m)}`}
              </p>
            )}
            {status !== "idle" && (
              <progress className="programme__progress" value={Math.min(position, total)} max={total} />
            )}
            {session && template && (
              <button
                type="button"
                className="button button--primary"
                onClick={() => {
                  const { target } = session;
                  const planned = target ? blockTemplate(template, target) : template;
                  const slot = {
                    id: programme.id,
                    position,
                    ...(target && { target: { rir: target.rir, deload: target.deload } }),
                  };
                  dispatch(startWorkout(m, scaled(planned, session.load, unit), slot));
                }}
              >
                {m.programmes.train(template.name)}
              </button>
            )}
            {(status === "idle" || status === "finished") && (
              <button type="button" className="button" onClick={() => save(started(programme, Date.now()))}>
                {status === "idle" ? m.programmes.start : m.programmes.again}
              </button>
            )}
            {status === "paused" && (
              <button type="button" className="button" onClick={() => save({ ...programme, paused: false })}>
                {m.programmes.resume}
              </button>
            )}
          </article>
        );
      })}
      {choosing && (
        <Prompt title={m.programmes.add} onClose={() => setChoosing(false)}>
          {READY_PLANS.map((plan) => (
            <button
              key={plan.id}
              type="button"
              className="button programme__plan"
              onClick={() => {
                const copy = adopt(plan, m.programmes.plans[plan.id]);
                dispatch(templatesSlice.actions.saved(copy.templates));
                save(copy.programme);
                setChoosing(false);
              }}
            >
              <span>{m.programmes.plans[plan.id]}</span>
              <small>{m.programmes.shape(plan.sessions.length, plan.weeks)}</small>
            </button>
          ))}
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              setGenerating(true);
              setChoosing(false);
            }}
          >
            {m.generator.open}
          </button>
          <button
            type="button"
            className="button"
            onClick={() => {
              setEditing(blank());
              setChoosing(false);
            }}
          >
            {m.programmes.own}
          </button>
        </Prompt>
      )}
      {menu && (
        <Prompt title={menu.name} onClose={() => setMenu(null)}>
          {statusOf(menu, workouts) === "active" && (
            <>
              <button type="button" className="button" onClick={act(() => save({ ...menu, paused: true }))}>
                {m.programmes.pause}
              </button>
              <button
                type="button"
                className="button"
                onClick={act(() => save({ ...menu, skipped: nextPosition(menu, workouts) + 1 }))}
              >
                {m.programmes.skip}
              </button>
            </>
          )}
          {menu.startedAt !== null && (
            <button type="button" className="button" onClick={act(() => save({ ...menu, startedAt: null }))}>
              {m.programmes.end}
            </button>
          )}
          <button type="button" className="button" onClick={act(() => setEditing(menu))}>
            {m.common.edit}
          </button>
          <button
            type="button"
            className="button button--danger"
            onClick={act(() => {
              dispatch(programmesSlice.actions.removed(menu.id));
              dispatch(uiSlice.actions.uiChanged({ toast: { kind: "programmeRemoved", programme: menu } }));
            })}
          >
            {m.programmes.remove}
          </button>
        </Prompt>
      )}
      {generating && <GeneratorSheet onClose={() => setGenerating(false)} />}
      {editing && <ProgrammeForm programme={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
