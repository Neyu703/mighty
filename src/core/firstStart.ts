/** Whether the set-up of a first start is due. */
export interface FirstStart {
  /** Started from the home screen; a browser tab keeps its data apart from the installed app. */
  installed: boolean;
  dismissed: boolean;
  /** Anything the person has stored: workouts, templates, own exercises or body entries. */
  stored: number;
}

export const needsSetup = ({ installed, dismissed, stored }: FirstStart): boolean =>
  installed && !dismissed && stored === 0;
