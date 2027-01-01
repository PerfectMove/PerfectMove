/** MediaPipe Pose landmark indices used by the analyzers. */
export const LM = {
  leftShoulder: 11, rightShoulder: 12,
  leftWrist: 15, rightWrist: 16,
  leftHip: 23, rightHip: 24,
  leftKnee: 25, rightKnee: 26,
  leftAnkle: 27, rightAnkle: 28,
  leftHeel: 29, rightHeel: 30,
  leftToe: 31, rightToe: 32,
} as const;

/** x and y in pixels (y grows downward), visibility in 0..1. */
export interface Landmark {
  x: number;
  y: number;
  visibility: number;
}

/** One sampled video frame. `landmarks` is null when nobody was found. */
export interface Frame {
  time: number;
  landmarks: Landmark[] | null;
}

export type Status = "pass" | "warn" | "fail" | "skipped";

export type CheckId = "start_hips" | "hips_first" | "bar_path" | "lockout" | "lean_back" | "lowering";

/** Holds no display text, so a stored report can be shown in any language (see i18n). */
export interface Check {
  id: CheckId;
  status: Status;
  /** Measured in the first rep with this status; absent when skipped. */
  value?: number;
  /** 1-based numbers of the reps that did not pass. */
  reps: number[];
}

export interface Rep {
  number: number;
  liftoff: number;
  lockout: number;
  /** Null when the recording ends before the bar is back down. */
  end: number | null;
}

export interface Report {
  exercise: "deadlift";
  /** Bump when rules change, so stored reports can be told apart. */
  rulesVersion: number;
  score: number;
  reps: Rep[];
  checks: Check[];
}

export type AnalysisErrorCode =
  | "body_not_visible"
  | "not_side_view"
  | "no_reps"
  | "unreadable_video"
  | "too_long";

export class AnalysisError extends Error {
  constructor(readonly code: AnalysisErrorCode) {
    super(code);
  }
}
