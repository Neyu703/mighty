import { useState } from "react";
import type { Photo } from "../../core/photos";
import { useFormat, useMessages } from "../../i18n";
import { Icon } from "../../ui/components/Icon";
import { Prompt } from "../../ui/components/Prompt";
import { Sheet } from "../../ui/components/Sheet";
import { PhotoImage } from "./PhotoImage";

/** Two photos of the same pose side by side; starts with the first and the latest one. */
export function PhotoCompare({ photos, onClose }: { photos: Photo[]; onClose: () => void }) {
  const m = useMessages();
  const format = useFormat();
  const [picked, setPicked] = useState([photos[0]!.id, photos.at(-1)!.id]);
  const [changing, setChanging] = useState<number | null>(null);
  const titles = [m.photos.before, m.photos.after];

  return (
    <Sheet title={m.photos.compare} onClose={onClose}>
      <div className="photos__pair">
        {picked.map((id, side) => {
          const photo = photos.find((item) => item.id === id)!;
          return (
            <figure key={side}>
              <figcaption className="hint">{titles[side]}</figcaption>
              <PhotoImage image={photo.image} alt={format.day(photo.time)} />
              <button type="button" className="pickerButton photos__date" onClick={() => setChanging(side)}>
                <span>{format.day(photo.time)}</span>
                <Icon name="down" />
              </button>
            </figure>
          );
        })}
      </div>
      {changing !== null && (
        <Prompt title={titles[changing]!} onClose={() => setChanging(null)}>
          <ul className="list list--scroll">
            {[...photos].reverse().map((photo) => (
              <li key={photo.id}>
                <button
                  type="button"
                  className="row"
                  aria-pressed={photo.id === picked[changing]}
                  onClick={() => {
                    setPicked(picked.map((current, side) => (side === changing ? photo.id : current)));
                    setChanging(null);
                  }}
                >
                  <span className="photos__thumb">
                    <PhotoImage image={photo.image} alt="" />
                  </span>
                  <span className="row__text">{format.day(photo.time)}</span>
                  {photo.id === picked[changing] && <Icon name="check" />}
                </button>
              </li>
            ))}
          </ul>
        </Prompt>
      )}
    </Sheet>
  );
}
