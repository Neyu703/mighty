import type { Ref } from "react";
import { bodyUnit } from "../../../core/body";
import type { Need } from "../../../core/health/missing";
import { BODY_METRICS } from "../../../data/body";
import { useLanguage, useMessages } from "../../../i18n";
import { useAppSelector } from "../../../store";
import { BodyValueButton } from "../../components/BodyValueButton";
import { ProfileRows } from "./ProfileRows";

interface MissingValuesProps {
  needs: Need[];
  titleRef?: Ref<HTMLHeadingElement>;
}

/** The values a result still lacks, each one to fill in right here. */
export function MissingValues({ needs, titleRef }: MissingValuesProps) {
  const m = useMessages();
  const language = useLanguage();
  const unit = useAppSelector((state) => state.settings.unit);
  const lengthUnit = useAppSelector((state) => state.settings.lengthUnit);
  if (needs.length === 0) {
    return null;
  }
  return (
    <>
      <h3 ref={titleRef} tabIndex={-1} className="listTitle">
        {m.health.missing}
      </h3>
      <div className="list">
        {needs.map((need) => {
          if (need === "heightCm" || need === "birthYear") {
            return <ProfileRows key={need} names={[need]} bare />;
          }
          const label = `${BODY_METRICS[need].label[language]} (${bodyUnit(need, { unit, lengthUnit })})`;
          return (
            <div key={need} className="row row--static">
              <span className="row__text">{label}</span>
              <BodyValueButton
                kind={need}
                className="pickerButton pickerButton--empty"
                label={`${label}: ${m.health.unset}`}
              >
                {m.health.unset}
              </BodyValueButton>
            </div>
          );
        })}
      </div>
    </>
  );
}
