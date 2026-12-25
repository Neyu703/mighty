import { useState } from "react";
import { useMessages } from "../../../i18n";
import { Choice } from "../../charts/Choice";
import { Sheet } from "../../components/Sheet";
import { BodyResults } from "./BodyResults";
import { EnergyResults } from "./EnergyResults";
import { PlanResults } from "./PlanResults";

const TABS = { body: BodyResults, energy: EnergyResults, plan: PlanResults };
type Tab = keyof typeof TABS;

export function Calculators({ onClose }: { onClose: () => void }) {
  const m = useMessages();
  const [tab, setTab] = useState<Tab>("body");
  const Results = TABS[tab];
  return (
    <Sheet title={m.health.title} onClose={onClose}>
      <Choice
        look="segments"
        label={m.health.title}
        options={(Object.keys(TABS) as Tab[]).map((key) => [key, m.health.tabs[key]] as const)}
        value={tab}
        onPick={setTab}
      />
      <Results />
    </Sheet>
  );
}
