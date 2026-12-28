import { useRef, useState, type ChangeEvent } from "react";
import { fromDateInput } from "../../core/body";
import { dayKey } from "../../core/calendar";
import { newId } from "../../core/ids";
import {
  megabytes,
  PHOTO_POSES,
  photosOf,
  readPhotoFile,
  storageBytes,
  writePhotoFile,
  type Photo,
  type PhotoPose,
} from "../../core/photos";
import { useFormat, useMessages } from "../../i18n";
import { saveFile } from "../../platform/files";
import { shrinkImage } from "../../platform/images";
import { useAppDispatch, useAppSelector } from "../../store";
import { photosSlice, uiSlice } from "../../store/slices";
import { Choice } from "../../ui/charts/Choice";
import { Prompt } from "../../ui/components/Prompt";
import { Sheet } from "../../ui/components/Sheet";
import { PhotoCompare } from "./PhotoCompare";
import { PhotoImage } from "./PhotoImage";
import "./photos.scss";

/** The progress photos of one pose at a time: add, look, compare, and take them along. */
export function Photos({ onClose }: { onClose: () => void }) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const all = Object.values(useAppSelector((state) => state.photos));
  const [pose, setPose] = useState<PhotoPose>("front");
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [busy, setBusy] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const photos = photosOf(all, pose);
  const open = photos.find((photo) => photo.id === openId);

  const say = (text: string) => dispatch(uiSlice.actions.uiChanged({ toast: { kind: "message", text } }));
  const save = (items: Photo[]) => dispatch(photosSlice.actions.saved(items));
  const close = () => {
    setOpenId(null);
    setConfirming(false);
  };

  /** Hands over the chosen file and frees the input for the same one again. */
  const chosen = (read: (picked: File) => Promise<void>) => async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (picked) {
      setBusy(true);
      await read(picked).catch(() => say(m.photos.unreadable));
      setBusy(false);
    }
  };

  return (
    <Sheet title={m.photos.title} onClose={onClose}>
      <Choice
        label={m.photos.pose}
        look="segments"
        options={PHOTO_POSES.map((key) => [key, m.photos.poses[key]] as const)}
        value={pose}
        onPick={setPose}
      />
      <button
        type="button"
        className="button button--primary"
        disabled={busy}
        aria-busy={busy}
        onClick={() => camera.current?.click()}
      >
        {busy ? m.common.loading : m.photos.add}
      </button>
      <input
        ref={camera}
        type="file"
        accept="image/*"
        hidden
        onChange={chosen(async (picked) => {
          save([{ id: newId(), time: Date.now(), pose, image: await shrinkImage(picked) }]);
        })}
      />
      {photos.length === 0 ? (
        <p className="empty">{m.photos.empty}</p>
      ) : (
        <ul className="photos__grid">
          {[...photos].reverse().map((photo) => (
            <li key={photo.id}>
              <button type="button" className="photos__tile" onClick={() => setOpenId(photo.id)}>
                <PhotoImage image={photo.image} alt="" />
                <span>{format.day(photo.time)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {photos.length > 1 && (
        <button type="button" className="button" onClick={() => setComparing(true)}>
          {m.photos.compare}
        </button>
      )}
      <p className="hint">
        {m.photos.storage(all.length, format.number(megabytes(storageBytes(all)), 1))} {m.photos.privacy}
      </p>
      {all.length > 0 && (
        <button
          type="button"
          className="button"
          onClick={() =>
            void writePhotoFile(all)
              .then((text) => saveFile(`mighty-photos-${dayKey(Date.now())}.json`, text, "application/json"))
              .catch(() => say(m.photos.exportFailed))
          }
        >
          {m.photos.export}
        </button>
      )}
      <button type="button" className="button" disabled={busy} onClick={() => file.current?.click()}>
        {m.photos.import}
      </button>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={chosen(async (picked) => {
          const found = readPhotoFile(await picked.text());
          if (found) {
            save(found);
            say(m.photos.imported(found.length));
          } else {
            say(m.photos.unreadable);
          }
        })}
      />

      {comparing && <PhotoCompare photos={photos} onClose={() => setComparing(false)} />}
      {open && (
        <Prompt title={format.day(open.time)} onClose={close}>
          <PhotoImage image={open.image} alt={format.day(open.time)} />
          <label className="field">
            <span>{m.body.date}</span>
            <input
              type="date"
              className="textInput"
              value={dayKey(open.time)}
              max={dayKey(Date.now())}
              onChange={(event) => {
                const time = fromDateInput(event.target.value, open.time);
                if (time !== null) {
                  save([{ ...open, time }]);
                }
              }}
            />
          </label>
          <button
            type="button"
            className="button button--danger"
            onClick={() => {
              if (!confirming) {
                setConfirming(true);
                return;
              }
              dispatch(photosSlice.actions.removed(open.id));
              close();
            }}
          >
            {confirming ? m.body.confirmDelete : m.common.delete}
          </button>
          <button type="button" className="button button--primary" onClick={close}>
            {m.common.done}
          </button>
        </Prompt>
      )}
    </Sheet>
  );
}
