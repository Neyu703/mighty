import { useState } from "react";
import { templateLink, writeTemplate } from "../../core/templateShare";
import type { Template } from "../../core/types";
import { useMessages } from "../../i18n";
import { saveFile } from "../../platform/files";
import { useAppSelector } from "../../store";
import { Prompt } from "./Prompt";

/** Passes a template on as a link or a file; nothing leaves the phone on its own. */
export function ShareTemplate({ template }: { template: Template }) {
  const m = useMessages();
  const own = useAppSelector((state) => state.exercises);
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const content = () => writeTemplate(template, Object.values(own));

  const copy = async () => {
    const next = templateLink(content(), location.href.split("#")[0]!);
    setLink(next);
    try {
      await navigator.clipboard.writeText(next);
      setCopied(true);
    } catch {
      // The link stays visible to be copied by hand
      setCopied(false);
    }
  };

  return (
    <>
      <button type="button" className="button" onClick={() => setOpen(true)}>
        {m.templateShare.share}
      </button>
      {open && (
        <Prompt title={m.templateShare.title(template.name)} body={m.templateShare.hint} onClose={() => setOpen(false)}>
          <button type="button" className="button button--primary" onClick={() => void copy()}>
            {copied ? m.templateShare.copied : m.templateShare.copyLink}
          </button>
          {link && !copied && (
            <input
              className="textInput"
              readOnly
              aria-label={m.templateShare.copyLink}
              value={link}
              onFocus={(event) => event.target.select()}
            />
          )}
          <button
            type="button"
            className="button"
            onClick={() => void saveFile(`${template.name || "template"}.json`, content(), "application/json")}
          >
            {m.templateShare.saveFile}
          </button>
          <button type="button" className="button button--quiet" onClick={() => setOpen(false)}>
            {m.common.done}
          </button>
        </Prompt>
      )}
    </>
  );
}
