/**
 * Side-view stick figure facing right, built from joint angles.
 * Used for the slide drawings and as synthetic input for the analysis tests.
 * Units are body heights; x grows forward from the ankle, y grows upward from the floor.
 */
export interface Pose {
  /** Shin lean forward from vertical, degrees. */
  shin: number;
  /** Knee angle, 180 = straight. */
  knee: number;
  /** Trunk lean forward from vertical, degrees. */
  trunk: number;
  /** Forward shift of the hands from hanging straight below the shoulder. */
  reach?: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Skeleton {
  heel: Point;
  toe: Point;
  ankle: Point;
  knee: Point;
  hip: Point;
  shoulder: Point;
  wrist: Point;
  head: Point;
}

const SHIN = 0.246;
const THIGH = 0.245;
const TRUNK = 0.3;
const ARM = 0.33;
const NECK = 0.1;
const ANKLE_HEIGHT = 0.04;

const rad = (deg: number) => (deg * Math.PI) / 180;
const along = (from: Point, length: number, leanDeg: number): Point => ({
  x: from.x + length * Math.sin(rad(leanDeg)),
  y: from.y + length * Math.cos(rad(leanDeg)),
});

export function buildSkeleton({ shin, knee, trunk, reach = 0 }: Pose): Skeleton {
  const ankle = { x: 0, y: ANKLE_HEIGHT };
  const kneePoint = along(ankle, SHIN, shin);
  // Bending the knee tips the thigh backward relative to the shin.
  const hip = along(kneePoint, THIGH, shin - (180 - knee));
  const shoulder = along(hip, TRUNK, trunk);
  return {
    heel: { x: -0.04, y: 0.01 },
    toe: { x: 0.11, y: 0.01 },
    ankle,
    knee: kneePoint,
    hip,
    shoulder,
    wrist: {
      x: shoulder.x + reach,
      y: shoulder.y - Math.sqrt(ARM ** 2 - Math.min(Math.abs(reach), ARM) ** 2),
    },
    head: along(shoulder, NECK, trunk * 0.75),
  };
}

export const STANDING: Pose = { shin: 0, knee: 178, trunk: 2, reach: 0.03 };
export const DEADLIFT_START: Pose = { shin: 6, knee: 95, trunk: 64 };
