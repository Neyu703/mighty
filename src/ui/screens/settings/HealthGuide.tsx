import { useState } from "react";
import { HEALTH_SHORTCUT } from "../../../core/appleHealth";
import { useMessages } from "../../../i18n";
import { Group } from "../../../shared/ui/Group";

/** How to connect Apple Health, where the switch for it is. */
export function HealthGuide() {
  const m = useMessages();
  const [copied, setCopied] = useState(false);
  return (
    <>
      <p className="hint">{m.appleHealth.intro}</p>
      <Group title={m.appleHealth.setup}>
        <ol className="list steps">
          {m.appleHealth.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </Group>
      <div className="list">
        <button
          type="button"
          className="row"
          onClick={() => void navigator.clipboard.writeText(HEALTH_SHORTCUT).then(() => setCopied(true))}
        >
          <span className="row__text">
            {HEALTH_SHORTCUT}
            <small aria-live="polite">{copied ? m.appleHealth.copied : m.appleHealth.copy}</small>
          </span>
        </button>
        <a className="row row--action" href="shortcuts://">
          {m.appleHealth.open}
        </a>
      </div>
      <p className="hint">
        {m.appleHealth.then} {m.appleHealth.untested}
      </p>
    </>
  );
}
