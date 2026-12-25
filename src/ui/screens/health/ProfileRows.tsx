import { SETTING_SECTIONS } from "../../../core/settings";
import { SettingRow } from "../../components/SettingRow";

const PROFILE = SETTING_SECTIONS.find((section) => section.id === "profile")!;

/** The given settings of the profile, editable where their results are shown. */
export function ProfileRows({ names }: { names: string[] }) {
  return (
    <div className="list">
      {names.flatMap((name) =>
        PROFILE.fields[name]!.rows.map((row) => <SettingRow key={name} name={name} row={row} />),
      )}
    </div>
  );
}
