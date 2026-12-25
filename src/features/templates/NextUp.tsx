import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectTemplates, selectWorkouts } from "../../store/selectors";
import { startWorkout } from "../../ui/startWorkout";
import { folderSections, nextInRotation } from "./logic";

/** One button per rotating folder that starts the template which is due. */
export function NextUp() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const templates = useAppSelector(selectTemplates);
  const workouts = useAppSelector(selectWorkouts);
  const rotating = useAppSelector((state) => state.settings.rotationFolders);

  return folderSections(templates)
    .filter((section) => rotating.includes(section.folder))
    .map((section) => {
      const next = nextInRotation(section.templates, workouts)!;
      return (
        <button
          key={section.folder}
          type="button"
          className="button button--large"
          onClick={() => dispatch(startWorkout(m, next))}
        >
          {m.start.nextUp(next.name)}
        </button>
      );
    });
}
