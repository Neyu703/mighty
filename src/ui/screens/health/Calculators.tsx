import { useMessages } from "../../../i18n";
import { Sheet } from "../../components/Sheet";
import { BodyResults } from "./BodyResults";

export function Calculators({ onClose }: { onClose: () => void }) {
  const m = useMessages();
  return (
    <Sheet title={m.health.title} onClose={onClose}>
      <BodyResults />
    </Sheet>
  );
}
