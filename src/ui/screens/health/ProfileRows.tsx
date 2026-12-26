import { SETTING_SECTIONS } from "../../../core/settings";
import { SettingRow } from "../../components/SettingRow";

const PROFILE = SETTING_SECTIONS.find((section) => section.id === "profile")!;

/**
 * The given settings of the profile, editable where their results are shown.
 * @param bare Rows only, for a list that is already there.
 */
export function ProfileRows({ names, bare }: { names: string[]; bare?: boolean }) {
  const rows = names.flatMap((name) =>
    PROFILE.fields[name]!.rows.map((row) => <SettingRow key={name} name={name} row={row} />),
  );
  return bare ? rows : <div className="list">{rows}</div>;
}
