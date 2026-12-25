import { instructionsFor } from "../../core/instructions";
import { useLanguage } from "../../i18n";
import "./instructions.scss";

/** Numbered how-to steps; renders nothing for an exercise without a text. */
export function Instructions({ exerciseId }: { exerciseId: string }) {
  const language = useLanguage();
  const steps = instructionsFor(exerciseId, language);
  if (!steps) {
    return null;
  }
  return (
    <section className="card">
      <ol className="howTo">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}
