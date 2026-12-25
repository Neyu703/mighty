/** The questions about a muscle after a workout; each has three answers, 0 to 2. */
export const FEEDBACK_QUESTIONS = ["soreness", "joints", "workload"] as const;
export const ANSWERS = [0, 1, 2] as const;

export type FeedbackQuestion = (typeof FEEDBACK_QUESTIONS)[number];
export type Answer = (typeof ANSWERS)[number];
export type Feedback = Partial<Record<FeedbackQuestion, Answer>>;
