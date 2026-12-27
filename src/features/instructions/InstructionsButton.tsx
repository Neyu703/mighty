import { useState } from "react";
import { instructionsFor } from "../../core/instructions";
import { useLanguage, useMessages } from "../../i18n";
import { Icon } from "../../ui/components/Icon";
import { Sheet } from "../../ui/components/Sheet";
import { MotionFigure } from "../motion/MotionFigure";
import { Instructions } from "./Instructions";

interface InstructionsButtonProps {
  exerciseId: string;
  name: string;
}

/** One tap to the how-to of an exercise; hidden when there is none. */
export function InstructionsButton({ exerciseId, name }: InstructionsButtonProps) {
  const m = useMessages();
  const language = useLanguage();
  const [open, setOpen] = useState(false);
  if (!instructionsFor(exerciseId, language)) {
    return null;
  }
  return (
    <>
      <button
        type="button"
        className="howTo__button"
        aria-label={m.editor.howTo}
        title={m.editor.howTo}
        onClick={() => setOpen(true)}
      >
        <Icon name="info" />
      </button>
      {open && (
        <Sheet title={name} closeIcon="close" closeLabel={m.common.done} draggable onClose={() => setOpen(false)}>
          <MotionFigure exerciseId={exerciseId} name={name} />
          <Instructions exerciseId={exerciseId} />
        </Sheet>
      )}
    </>
  );
}
