import { useState } from "react";
import { sessionsOf } from "../../core/stats";
import { webLink } from "../../core/links";
import { ExercisePhoto } from "../../features/exercisePhoto/ExercisePhoto";
import { Instructions } from "../../features/instructions/Instructions";
import { MotionFigure } from "../../features/motion/MotionFigure";
import { StrengthLevel } from "../../features/strength/StrengthLevel";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts, selectUnitOf } from "../../store/selectors";
import { uiSlice } from "../../store/slices";
import { Choice } from "../charts/Choice";
import { MuscleModel } from "../components/MuscleModel";
import { ExerciseMarks } from "../components/ExerciseMarks";
import { MergeExercise } from "../components/MergeExercise";
import { Sheet } from "../components/Sheet";
import { Toast } from "../components/Toast";
import { CATALOGUE } from "../../data/catalogue";
import { setSummary } from "../setValues";
import { useValueText } from "../useValueText";
import { ExerciseCharts } from "./ExerciseCharts";
import { ExerciseGoal } from "./ExerciseGoal";
import { ExerciseRecords } from "./ExerciseRecords";

const PAGE = 20;
const TABS = ["history", "charts", "records", "about"] as const;
type Tab = (typeof TABS)[number];

export function ExerciseDetail({ exerciseId }: { exerciseId: string }) {
  const m = useMessages();
  const format = useFormat();
  const write = useValueText();
  const dispatch = useAppDispatch();
  const unit = useAppSelector(selectUnitOf)(exerciseId);
  const exercise = useAppSelector((state) => selectExerciseMap(state).get(exerciseId));
  const workouts = useAppSelector(selectWorkouts);
  const [picked, setPicked] = useState<Tab | null>(useAppSelector((state) => state.ui.exerciseTab));
  const [shown, setShown] = useState(PAGE);
  const merged = useAppSelector((state) => state.ui.toast?.kind === "merged");
  if (!exercise) {
    return null;
  }
  const own = !CATALOGUE.some((item) => item.id === exercise.id);
  const video = webLink(exercise.video);
  const sessions = sessionsOf(workouts, exercise.id);
  // Nothing to look back on yet: start with what the exercise works
  const tab = picked ?? (sessions.length > 0 ? "history" : "about");

  return (
    <Sheet
      title={exercise.name}
      onClose={() => dispatch(uiSlice.actions.uiChanged({ exerciseId: null, exerciseTab: null }))}
      footer={merged && <Toast />}
      action={
        <button
          type="button"
          className="button button--quiet button--small"
          onClick={() => dispatch(uiSlice.actions.uiChanged({ form: { id: exercise.id, name: exercise.name } }))}
        >
          {m.common.edit}
        </button>
      }
    >
      <Choice
        look="segments"
        label={m.insights.view}
        options={TABS.map((key) => [key, m.insights.tabs[key]] as const)}
        value={tab}
        onPick={setPicked}
      />
      {tab === "about" && (
        <>
          {exercise.image && <img className="exercise__image" src={exercise.image} alt="" />}
          <ExercisePhoto exerciseId={exercise.id} name={exercise.name} />
          {video && (
            <a className="button" href={video} target="_blank" rel="noopener noreferrer">
              {m.exercises.watchVideo}
            </a>
          )}
          <MotionFigure exerciseId={exercise.id} name={exercise.name} />
          <Instructions exerciseId={exercise.id} />
          {exercise.primary.length + exercise.secondary.length > 0 ? (
            <section className="card">
              <MuscleModel usage={exercise} />
            </section>
          ) : (
            <p className="empty">{m.exercises.noMuscles}</p>
          )}
          <ExerciseMarks exerciseId={exercise.id} />
          {own && <MergeExercise key={exercise.id} exercise={exercise} />}
        </>
      )}
      {tab === "charts" && (
        <ExerciseCharts exerciseId={exercise.id} sessions={sessions} measurement={exercise.measurement} />
      )}
      {tab === "records" && (
        <>
          <ExerciseGoal exerciseId={exercise.id} sessions={sessions} measurement={exercise.measurement} />
          <StrengthLevel
            exerciseId={exercise.id}
            sessions={sessions}
            writeWeight={(kg) => write(kg, "weight", exercise.id)}
          />
          <ExerciseRecords exerciseId={exercise.id} sessions={sessions} measurement={exercise.measurement} />
        </>
      )}
      {tab === "history" && (
        <>
          {sessions.length === 0 && <p className="empty">{m.exercises.noHistory}</p>}
          {sessions.slice(0, shown).map((session) => (
            <section key={session.workoutId} className="card">
              <h4 className="card__title">{format.day(session.startedAt)}</h4>
              <p className="hint">{session.workoutName}</p>
              <ol className="setLines">
                {session.sets.map((set) => (
                  <li key={set.id}>
                    {set.type !== "normal" && <span className="tag">{m.editor.typeMarks[set.type]}</span>}{" "}
                    {format.decimals(setSummary(set, unit))}
                  </li>
                ))}
              </ol>
            </section>
          ))}
          {sessions.length > shown && (
            <button type="button" className="button" onClick={() => setShown(shown + PAGE)}>
              {m.history.showMore}
            </button>
          )}
        </>
      )}
    </Sheet>
  );
}
