import { useRef, useState, type ChangeEvent } from "react";
import { PICTURE_MAX_EDGE, pictureBytes } from "../../core/exercisePictures";
import { megabytes } from "../../core/photos";
import { useFormat, useMessages } from "../../i18n";
import { shrinkImage, toDataUrl } from "../../platform/images";
import { useAppDispatch, useAppSelector } from "../../store";
import { picturesSlice, uiSlice } from "../../store/slices";
import "./exercisePhoto.scss";

/** The small preview next to the name of an exercise; nothing without an own photo. */
export function ExerciseThumb({ exerciseId }: { exerciseId: string }) {
  const picture = useAppSelector((state) => state.pictures[exerciseId]);
  return picture ? <img className="exerciseThumb" src={picture.data} alt="" /> : null;
}

/** Takes or picks the own photo of an exercise and shows what all of them occupy. */
export function ExercisePhoto({ exerciseId, name }: { exerciseId: string; name: string }) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const pictures = useAppSelector((state) => state.pictures);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const picture = pictures[exerciseId];
  const all = Object.values(pictures);

  const chosen = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setBusy(true);
    try {
      const data = await toDataUrl(await shrinkImage(file, PICTURE_MAX_EDGE));
      dispatch(picturesSlice.actions.saved([{ id: exerciseId, data }]));
    } catch {
      dispatch(uiSlice.actions.uiChanged({ toast: { kind: "message", text: m.photos.unreadable } }));
    }
    setBusy(false);
  };

  return (
    <section className="exercisePhoto">
      {picture && <img className="exercisePhoto__image" src={picture.data} alt={name} />}
      <div className="exercisePhoto__actions">
        <button
          type="button"
          className="button"
          disabled={busy}
          aria-busy={busy}
          onClick={() => input.current?.click()}
        >
          {busy ? m.common.loading : picture ? m.exercisePhoto.replace : m.exercisePhoto.add}
        </button>
        {picture && (
          <button
            type="button"
            className="button button--danger"
            onClick={() => dispatch(picturesSlice.actions.removed(exerciseId))}
          >
            {m.exercisePhoto.remove}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(event) => void chosen(event)} />
      {all.length > 0 && (
        <p className="hint">{m.exercisePhoto.storage(all.length, format.number(megabytes(pictureBytes(all)), 1))}</p>
      )}
    </section>
  );
}
