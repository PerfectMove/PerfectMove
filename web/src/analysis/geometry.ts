import type { Point } from "../skeleton";

const deg = (r: number) => (r * 180) / Math.PI;

/** Angle ABC in degrees at vertex b. */
export function jointAngle(a: Point, b: Point, c: Point): number {
  const u = { x: a.x - b.x, y: a.y - b.y };
  const v = { x: c.x - b.x, y: c.y - b.y };
  const cos = (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y));
  return deg(Math.acos(Math.min(1, Math.max(-1, cos))));
}

/** Lean of bottom→top from vertical in image coordinates; positive toward `facing` (+1 right, -1 left). */
export function signedLean(top: Point, bottom: Point, facing: number): number {
  return deg(Math.atan2((top.x - bottom.x) * facing, bottom.y - top.y));
}

/** Linear interpolation over NaNs; edges take the nearest valid value. */
export function fillGaps(values: number[]): number[] {
  const known = values.flatMap((v, i) => (Number.isNaN(v) ? [] : [i]));
  if (known.length === 0) return values;
  let next = 0;
  return values.map((v, i) => {
    while (next < known.length && known[next] < i) next++;
    if (!Number.isNaN(v)) return v;
    const before = known[next - 1];
    const after = known[next];
    if (before === undefined) return values[after];
    if (after === undefined) return values[before];
    return values[before] + ((values[after] - values[before]) * (i - before)) / (after - before);
  });
}

/** Centered moving average. */
export function smooth(values: number[], window: number): number[] {
  const half = Math.floor(window / 2);
  return values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - half), i + half + 1);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });
}

export function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.round((sorted.length - 1) * p)];
}
