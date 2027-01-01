/**
 * Rule-based conventional deadlift analysis from a side view.
 *
 * Thresholds were tuned on five people from the MyDeadlift dataset (README, "Checked on real recordings").
 * Pose landmarks contain no spine points, so back rounding is not judged.
 */
import type { Point } from "../skeleton";
import { fillGaps, jointAngle, percentile, signedLean, smooth } from "./geometry";
import { AnalysisError, LM, type Check, type CheckId, type Frame, type Rep, type Report, type Status } from "./types";

export const RULES = {
  minPresence: 0.6,
  /** Shoulder width / torso length while standing; above this the view is not from the side. */
  maxWidthRatio: 0.45,
  /** Shoulder height relative to standing. */
  low: 0.78,
  high: 0.93,
  minVisibility: 0.5,
  /** Visible segment length at liftoff relative to standing; outside this the joints were guessed. */
  segmentLength: { min: 0.6, max: 1.4 },
  trunkAtStart: { pass: 85, warn: 92 },
  kneeAtStart: { min: 75, max: 150 },
  hipsFirst: { pass: 8, warn: 15 },
  barOffset: { pass: 0.25, warn: 0.35 },
  lockoutHip: { pass: 160, warn: 145 },
  lockoutKnee: { pass: 155, warn: 140 },
  leanBack: { pass: 15, warn: 22 },
  lowering: 0.45,
};

const JOINTS = ["shoulder", "wrist", "hip", "knee", "ankle", "heel", "toe"] as const;
type Joint = (typeof JOINTS)[number];
type Tracks = Record<Joint, Point[]>;

const landmarkIndex = (side: "left" | "right", joint: Joint) =>
  LM[`${side}${joint[0].toUpperCase()}${joint.slice(1)}` as keyof typeof LM];

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/** Grade where a lower value is better. */
const atMost = (v: number, t: { pass: number; warn: number }): Status =>
  v <= t.pass ? "pass" : v <= t.warn ? "warn" : "fail";
/** Grade where a higher value is better. */
const atLeast = (v: number, t: { pass: number; warn: number }): Status =>
  v >= t.pass ? "pass" : v >= t.warn ? "warn" : "fail";
const SEVERITY: Record<Status, number> = { skipped: -1, pass: 0, warn: 1, fail: 2 };
const worst = (...s: Status[]) => s.reduce((a, b) => (SEVERITY[b] > SEVERITY[a] ? b : a));

interface RepIndex {
  liftoff: number;
  lockout: number;
  /** Last frame of standing. */
  topEnd: number;
  end: number | null;
}

/**
 * A rep is low → high. The recording may start with the lifter already bent over the bar.
 * Hands rest on the bar before the pull, so liftoff is the last frame with the wrists still at the bottom.
 */
function findReps(shoulder: number[], wrist: number[]): RepIndex[] {
  const reps: RepIndex[] = [];
  const n = shoulder.length;
  let i = 0;
  let searchFrom = 0;
  while (i < n) {
    while (i < n && shoulder[i] >= RULES.low) i++;
    const lowStart = i;
    while (i < n && shoulder[i] <= RULES.high) i++;
    if (i >= n) break;
    const lockout = i;
    while (i < n && shoulder[i] > RULES.high) i++;
    const topEnd = i - 1;

    const from = Math.max(searchFrom, lowStart);
    const floor = Math.min(...wrist.slice(from, lockout + 1));
    const nearFloor = floor + 0.05 * (wrist[lockout] - floor);
    let liftoff = lockout;
    while (liftoff > from && wrist[liftoff] > nearFloor) liftoff--;

    let end: number | null = null;
    for (let j = topEnd; j < n; j++) {
      if (shoulder[j] > RULES.high && j > topEnd) break;
      if (wrist[j] <= floor + 0.1 * (wrist[lockout] - floor)) {
        end = j;
        break;
      }
    }
    reps.push({ liftoff, lockout, topEnd, end });
    searchFrom = topEnd;
  }
  return reps;
}

export function analyzeDeadlift(frames: Frame[]): Report {
  const present = frames.filter((f) => f.landmarks);
  if (frames.length < 10 || present.length / frames.length < RULES.minPresence) {
    throw new AnalysisError(
      "body_not_visible",
    );
  }

  const visibility = (index: number) => mean(present.map((f) => f.landmarks![index].visibility));
  const sideScore = (side: "left" | "right") =>
    mean((["hip", "knee", "ankle", "shoulder"] as const).map((j) => visibility(landmarkIndex(side, j))));
  const side = sideScore("left") >= sideScore("right") ? "left" : "right";

  const times = frames.map((f) => f.time);
  const fps = (frames.length - 1) / (times[times.length - 1] - times[0]);
  const window = Math.max(3, Math.round(0.2 * fps) | 1);
  const series = (index: number, axis: "x" | "y") =>
    smooth(fillGaps(frames.map((f) => f.landmarks?.[index][axis] ?? NaN)), window);
  const tracks = Object.fromEntries(
    JOINTS.map((joint) => {
      const index = landmarkIndex(side, joint);
      const ys = series(index, "y");
      return [joint, series(index, "x").map((x, i) => ({ x, y: ys[i] }))];
    }),
  ) as Tracks;

  const heightAboveAnkle = (joint: Joint) => tracks[joint].map((p, i) => tracks.ankle[i].y - p.y);
  const shoulderHeight = heightAboveAnkle("shoulder");
  const standing = percentile(shoulderHeight, 0.97);
  const shoulder = shoulderHeight.map((h) => h / standing);
  const wrist = heightAboveAnkle("wrist").map((h) => h / standing);

  const widthRatios = frames.flatMap((f, i) => {
    if (!f.landmarks || shoulder[i] < RULES.high) return [];
    const l = f.landmarks;
    const torso = Math.hypot(
      tracks.shoulder[i].x - tracks.hip[i].x,
      tracks.shoulder[i].y - tracks.hip[i].y,
    );
    return [Math.abs(l[LM.leftShoulder].x - l[LM.rightShoulder].x) / torso];
  });
  if (widthRatios.length > 0 && percentile(widthRatios, 0.5) > RULES.maxWidthRatio) {
    throw new AnalysisError("not_side_view");
  }

  const reps = findReps(shoulder, wrist);
  if (reps.length === 0) {
    throw new AnalysisError(
      "no_reps",
    );
  }

  const facing = mean(tracks.toe.map((p, i) => p.x - tracks.heel[i].x)) >= 0 ? 1 : -1;
  const trunk = tracks.shoulder.map((p, i) => signedLean(p, tracks.hip[i], facing));
  const knee = tracks.knee.map((p, i) => jointAngle(tracks.hip[i], p, tracks.ankle[i]));
  const hip = tracks.hip.map((p, i) => jointAngle(tracks.shoulder[i], p, tracks.knee[i]));
  const leg = percentile(
    tracks.hip.map((p, i) => tracks.ankle[i].y - p.y),
    0.97,
  );
  const barForward = tracks.wrist.map(
    (p, i) => ((p.x - (tracks.heel[i].x + tracks.toe[i].x) / 2) * facing) / leg,
  );

  const grade = (
    id: CheckId,
    measure: (r: RepIndex) => { value: number; status: Status } | null,
  ): Check => {
    const results = reps.map(measure);
    const measured = results.flatMap((r) => (r ? [r] : []));
    if (measured.length === 0) {
      return { id, status: "skipped", reps: [] };
    }
    const status = worst(...measured.map((m) => m.status));
    const { value } = measured.find((m) => m.status === status)!;
    return {
      id,
      status,
      value: Math.round(value * 100) / 100,
      reps: results.flatMap((r, i) => (r && r.status !== "pass" ? [i + 1] : [])),
    };
  };

  const range = (values: number[], from: number, to: number) => values.slice(from, to + 1);
  const length = (a: Joint, b: Joint, i: number) =>
    Math.hypot(tracks[a][i].x - tracks[b][i].x, tracks[a][i].y - tracks[b][i].y);
  const jointVisibility = (joint: Joint, i: number) =>
    mean(range(frames.map((f) => f.landmarks?.[landmarkIndex(side, joint)].visibility ?? 0), Math.max(0, i - 1), i + 1));

  /** Full-size plates often cover the lower legs at the start, and then the model guesses where they are. */
  const legsVisible = ({ liftoff, lockout, topEnd }: RepIndex) =>
    (["knee", "ankle"] as const).every((j) => jointVisibility(j, liftoff) >= RULES.minVisibility) &&
    ([["ankle", "knee"], ["knee", "hip"]] as const).every(([a, b]) => {
      const standingLength = percentile(
        Array.from({ length: topEnd - lockout + 1 }, (_, k) => length(a, b, lockout + k)),
        0.5,
      );
      const ratio = length(a, b, liftoff) / standingLength;
      return ratio >= RULES.segmentLength.min && ratio <= RULES.segmentLength.max;
    });
  const wristVisible = visibility(landmarkIndex(side, "wrist")) >= RULES.minVisibility;

  const checks: Check[] = [
    grade(
      "start_hips",
      (rep) => {
        if (!legsVisible(rep)) return null;
        const { liftoff } = rep;
        const k = knee[liftoff];
        const kneeOk = k >= RULES.kneeAtStart.min && k <= RULES.kneeAtStart.max;
        return { value: k, status: worst(kneeOk ? "pass" : "warn", atMost(trunk[liftoff], RULES.trunkAtStart)) };
      },
    ),
    grade(
      "hips_first",
      (rep) => {
        if (!legsVisible(rep)) return null;
        const { liftoff, lockout } = rep;
        const value = Math.max(...range(trunk, liftoff, lockout)) - trunk[liftoff];
        return { value, status: atMost(value, RULES.hipsFirst) };
      },
    ),
    grade(
      "bar_path",
      (rep) => {
        if (!wristVisible || !legsVisible(rep)) return null;
        // The median ignores single frames where a passing plate confuses the model.
        const value = percentile(range(barForward, rep.liftoff, rep.lockout), 0.5);
        return { value, status: atMost(value, RULES.barOffset) };
      },
    ),
    grade(
      "lockout",
      ({ lockout, topEnd }) => {
        const value = Math.max(...range(hip, lockout, topEnd));
        const k = Math.max(...range(knee, lockout, topEnd));
        return { value, status: worst(atLeast(value, RULES.lockoutHip), atLeast(k, RULES.lockoutKnee)) };
      },
    ),
    grade(
      "lean_back",
      ({ lockout, topEnd }) => {
        const value = Math.max(0, -Math.min(...range(trunk, lockout, topEnd)));
        return { value, status: atMost(value, RULES.leanBack) };
      },
    ),
    grade(
      "lowering",
      ({ topEnd, end }) => {
        if (end === null) return null;
        const value = times[end] - times[topEnd];
        return { value, status: value >= RULES.lowering ? "pass" : "warn" };
      },
    ),
  ];

  const credit: Record<Status, number> = { pass: 1, warn: 0.5, fail: 0, skipped: 0 };
  const graded = checks.filter((c) => c.status !== "skipped");
  return {
    exercise: "deadlift",
    rulesVersion: 2,
    score: Math.round((100 * graded.reduce((sum, c) => sum + credit[c.status], 0)) / graded.length),
    reps: reps.map(
      (r, i): Rep => ({
        number: i + 1,
        liftoff: times[r.liftoff],
        lockout: times[r.lockout],
        end: r.end === null ? null : times[r.end],
      }),
    ),
    checks,
  };
}
