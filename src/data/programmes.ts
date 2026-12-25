/** Ready-made plans, written for this app. Copying one gives ordinary templates that can be edited. */
export interface ReadyPlan {
  id: "fullBody" | "upperLower" | "pushPullLegs";
  weeks: number;
  /** Load added per week in percent. */
  step: number;
  /** The sessions of one week in order; each entry is an exercise id and its number of sets. */
  sessions: { name: string; exercises: [string, number][] }[];
}

export const READY_PLANS: ReadyPlan[] = [
  {
    id: "fullBody",
    weeks: 6,
    step: 2.5,
    sessions: [
      {
        name: "Full body A",
        exercises: [
          ["squat-barbell", 3],
          ["bench-press-barbell", 3],
          ["seated-row-cable", 3],
          ["lateral-raise-dumbbell", 2],
          ["plank", 2],
        ],
      },
      {
        name: "Full body B",
        exercises: [
          ["romanian-deadlift-barbell", 3],
          ["overhead-press-dumbbell", 3],
          ["lat-pulldown-cable", 3],
          ["leg-press", 2],
          ["bicep-curl-dumbbell", 2],
        ],
      },
      {
        name: "Full body C",
        exercises: [
          ["deadlift-barbell", 2],
          ["incline-bench-press-dumbbell", 3],
          ["bent-over-row-barbell", 3],
          ["leg-extension-machine", 2],
          ["triceps-pushdown-cable-rope", 2],
        ],
      },
    ],
  },
  {
    id: "upperLower",
    weeks: 8,
    step: 2,
    sessions: [
      {
        name: "Upper A",
        exercises: [
          ["bench-press-barbell", 4],
          ["bent-over-row-barbell", 4],
          ["overhead-press-dumbbell", 3],
          ["lat-pulldown-cable", 3],
          ["triceps-pushdown-cable-rope", 2],
          ["bicep-curl-barbell", 2],
        ],
      },
      {
        name: "Lower A",
        exercises: [
          ["squat-barbell", 4],
          ["romanian-deadlift-barbell", 3],
          ["leg-press", 3],
          ["calf-press-on-leg-press", 3],
          ["plank", 3],
        ],
      },
      {
        name: "Upper B",
        exercises: [
          ["incline-bench-press-dumbbell", 4],
          ["seated-row-cable", 4],
          ["lat-pulldown-close-grip-cable", 3],
          ["lateral-raise-dumbbell", 3],
          ["triceps-extension-dumbbell", 2],
          ["incline-curl-dumbbell", 2],
        ],
      },
      {
        name: "Lower B",
        exercises: [
          ["deadlift-barbell", 3],
          ["squat-dumbbell", 3],
          ["leg-extension-machine", 3],
          ["calf-press-on-seated-leg-press", 3],
        ],
      },
    ],
  },
  {
    id: "pushPullLegs",
    weeks: 6,
    step: 2,
    sessions: [
      {
        name: "Push",
        exercises: [
          ["bench-press-barbell", 4],
          ["overhead-press-barbell", 3],
          ["incline-bench-press-dumbbell", 3],
          ["lateral-raise-cable", 3],
          ["triceps-pushdown-cable-straight-bar", 3],
        ],
      },
      {
        name: "Pull",
        exercises: [
          ["deadlift-barbell", 3],
          ["lat-pulldown-cable", 4],
          ["seated-row-machine", 3],
          ["bicep-curl-barbell", 3],
          ["incline-curl-dumbbell", 2],
        ],
      },
      {
        name: "Legs",
        exercises: [
          ["squat-barbell", 4],
          ["romanian-deadlift-dumbbell", 3],
          ["leg-press", 3],
          ["leg-extension-machine", 3],
          ["calf-press-on-leg-press", 4],
        ],
      },
    ],
  },
];
