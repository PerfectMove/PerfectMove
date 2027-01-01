import { describe, expect, it } from "vitest";
import { buildSkeleton, DEADLIFT_START, STANDING, type Pose } from "../skeleton";
import { analyzeDeadlift } from "./deadlift";
import { fillGaps } from "./geometry";
import { LM, type Frame, type Landmark } from "./types";

const FPS = 15;
const SCALE = 800;

interface Options {
  reps?: number;
  start?: Pose;
  top?: Pose;
  /** Pose passed through on the way up, at 40% of the pull. */
  via?: Pose;
  lowerSeconds?: number;
  startStanding?: boolean;
  facing?: 1 | -1;
  shoulderWidth?: number;
}

const mix = (a: Pose, b: Pose, t: number): Pose => ({
  shin: a.shin + (b.shin - a.shin) * t,
  knee: a.knee + (b.knee - a.knee) * t,
  trunk: a.trunk + (b.trunk - a.trunk) * t,
  reach: (a.reach ?? 0) + ((b.reach ?? 0) - (a.reach ?? 0)) * t,
});

function record(o: Options = {}): Frame[] {
  const { reps = 3, start = DEADLIFT_START, top = STANDING, lowerSeconds = 1.2, facing = 1 } = o;
  const poses: Pose[] = [];
  const move = (a: Pose, b: Pose, s: number) => {
    const n = Math.round(s * FPS);
    for (let i = 0; i < n; i++) poses.push(mix(a, b, i / n));
  };
  if (o.startStanding) {
    move(top, top, 1);
    move(top, start, 1.2);
  }
  for (let r = 0; r < reps; r++) {
    move(start, start, 0.7);
    if (o.via) {
      move(start, o.via, 0.5);
      move(o.via, top, 0.8);
    } else move(start, top, 1.2);
    move(top, top, 0.7);
    move(top, start, lowerSeconds);
  }
  move(start, start, 0.5);

  return poses.map((pose, i) => {
    const s = buildSkeleton(pose);
    const landmarks: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
    const put = (name: string, p: { x: number; y: number }, spread = 0) => {
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        landmarks[LM[`${side}${name}` as keyof typeof LM]] = {
          x: 500 + facing * p.x * SCALE + sign * spread * SCALE,
          y: 950 - p.y * SCALE,
          visibility: 0.95,
        };
      }
    };
    put("Shoulder", s.shoulder, (o.shoulderWidth ?? 0) / 2);
    put("Wrist", s.wrist);
    put("Hip", s.hip);
    put("Knee", s.knee);
    put("Ankle", s.ankle);
    put("Heel", s.heel);
    put("Toe", s.toe);
    return { time: i / FPS, landmarks };
  });
}

const statuses = (frames: Frame[]) =>
  Object.fromEntries(analyzeDeadlift(frames).checks.map((c) => [c.id, c.status]));

describe("analyzeDeadlift", () => {
  it.each([1, -1] as const)("passes a clean set (facing %i)", (facing) => {
    const report = analyzeDeadlift(record({ facing }));
    expect(report.reps).toHaveLength(3);
    expect(report.checks.filter((c) => c.status !== "pass")).toEqual([]);
    expect(report.score).toBe(100);
  });

  it("counts reps the same when the recording starts standing", () => {
    const report = analyzeDeadlift(record({ startStanding: true, reps: 2 }));
    expect(report.reps).toHaveLength(2);
    // 1 s standing + 1.2 s down + 0.7 s holding the bar.
    expect(report.reps[0].liftoff).toBeGreaterThan(2.6);
    expect(report.reps[0].liftoff).toBeLessThan(3.2);
  });

  it("flags only the hips when they rise first", () => {
    const s = statuses(record({ via: { shin: 2, knee: 150, trunk: 88 } }));
    expect(s.hips_first).toBe("fail");
    expect(s.lockout).toBe("pass");
  });

  it("flags an unfinished lockout", () => {
    const s = statuses(record({ top: { shin: 4, knee: 150, trunk: 25 } }));
    expect(s.lockout).not.toBe("pass");
    expect(s.hips_first).toBe("pass");
  });

  it("flags leaning back at the top", () => {
    expect(statuses(record({ top: { ...STANDING, trunk: -28, reach: 0.1 } })).lean_back).toBe("fail");
  });

  it("flags a bar that drifts forward", () => {
    const s = statuses(record({ start: { ...DEADLIFT_START, reach: 0.12 }, top: { ...STANDING, reach: 0.2 } }));
    expect(s.bar_path).not.toBe("pass");
  });

  it("flags starting in a squat", () => {
    expect(statuses(record({ start: { shin: 25, knee: 65, trunk: 45 } })).start_hips).toBe("warn");
  });

  it("flags a dropped bar", () => {
    expect(statuses(record({ lowerSeconds: 0.25 })).lowering).toBe("warn");
  });

  it("does not grade lowering when the recording ends at the top", () => {
    const frames = record({ reps: 1 });
    expect(statuses(frames.slice(0, Math.round(2.5 * FPS))).lowering).toBe("skipped");
  });

  it("does not grade the bar path when the hands are hidden", () => {
    const frames = record();
    for (const f of frames) for (const i of [LM.leftWrist, LM.rightWrist]) f.landmarks![i].visibility = 0.2;
    expect(statuses(frames).bar_path).toBe("skipped");
  });

  it("does not grade what a plate hides at the start", () => {
    const frames = record();
    for (const f of frames) {
      const l = f.landmarks!;
      if (l[LM.leftWrist].y > 700) for (const i of [LM.leftAnkle, LM.rightAnkle]) l[i].visibility = 0.2;
    }
    const s = statuses(frames);
    expect([s.start_hips, s.hips_first, s.bar_path]).toEqual(["skipped", "skipped", "skipped"]);
    expect(s.lockout).toBe("pass");
  });

  it("survives short gaps in detection", () => {
    const frames = record().map((f, i) => (i % 7 === 0 ? { ...f, landmarks: null } : f));
    expect(analyzeDeadlift(frames).reps).toHaveLength(3);
  });

  it("explains unusable recordings", () => {
    const frames = record();
    expect(() => analyzeDeadlift(frames.map((f) => ({ ...f, landmarks: null })))).toThrow("body_not_visible");
    expect(() => analyzeDeadlift(frames.slice(0, 11))).toThrow("no_reps");
    expect(() => analyzeDeadlift(record({ shoulderWidth: 0.25 }))).toThrow("not_side_view");
  });
});

it("fillGaps interpolates and extends edges", () => {
  expect(fillGaps([NaN, 1, NaN, 3, NaN])).toEqual([1, 1, 2, 3, 3]);
});
