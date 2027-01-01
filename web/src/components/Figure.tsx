import type { Drawing } from "../content/types";
import { buildSkeleton, type Point } from "../skeleton";

const PLATE = 0.129;
const MID_FOOT = 0.045;

/** Side-view drawing of one step, built from joint angles. */
export function Figure({ drawing, label }: { drawing: Drawing; label: string }) {
  const { pose, highlight, barOnFloor, barPath, arrow } = drawing;
  // Keep the bar over mid-foot unless the arms just hang.
  const reach = barOnFloor ? 0.02 : MID_FOOT - buildSkeleton(pose).shoulder.x;
  const s = buildSkeleton({ ...pose, reach });
  const bar = barOnFloor ? { x: MID_FOOT, y: PLATE } : { x: s.wrist.x, y: Math.max(PLATE, s.wrist.y) };
  if (!barOnFloor) s.wrist = bar;

  const path = (...points: Point[]) => points.map((p, i) => `${i ? "L" : "M"}${p.x} ${-p.y}`).join("");
  const tone = (part: Drawing["highlight"]) => (highlight === part ? "stroke-plate" : "stroke-body");

  return (
    <svg viewBox="-0.5 -1.04 1 1.1" role="img" aria-label={label} className="h-full w-full">
      <defs>
        <marker id="tip" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto">
          <path d="M0 0L10 5L0 10z" className="fill-plate" />
        </marker>
      </defs>
      <line x1={-0.5} x2={0.5} y1={0.012} y2={0.012} className="stroke-line" strokeWidth={0.008} />
      {barPath && (
        <line
          x1={MID_FOOT} x2={MID_FOOT} y1={0} y2={-0.72}
          className="stroke-plate" strokeWidth={0.006} strokeDasharray="0.018 0.016"
        />
      )}
      <circle cx={bar.x} cy={-bar.y} r={PLATE - 0.008} className="fill-plate/15 stroke-plate" strokeWidth={0.012} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={path({ ...s.heel, y: 0.02 }, { ...s.toe, y: 0.02 })} strokeWidth={0.036} className={tone("foot")} />
        <path d={path(s.ankle, s.knee, s.hip)} strokeWidth={0.066} className={tone("leg")} />
        <path d={path(s.hip, s.shoulder)} strokeWidth={0.1} className={tone("trunk")} />
        <path d={path(s.shoulder, s.head)} strokeWidth={0.045} className="stroke-body" />
        <path d={path(s.shoulder, s.wrist)} strokeWidth={0.062} className="stroke-paper" />
        <path d={path(s.shoulder, s.wrist)} strokeWidth={0.04} className={highlight === "arm" ? "stroke-plate" : "stroke-arm"} />
      </g>
      <circle cx={s.head.x} cy={-s.head.y} r={0.058} className="fill-body" />
      {highlight === "hip" && (
        <circle cx={s.hip.x} cy={-s.hip.y} r={0.036} className="fill-plate stroke-paper" strokeWidth={0.01} />
      )}
      <circle cx={bar.x} cy={-bar.y} r={0.016} className="fill-ink" />
      {arrow && (
        <path
          d={
            arrow === "hipsBack"
              ? path({ x: s.hip.x - 0.09, y: s.hip.y }, { x: s.hip.x - 0.22, y: s.hip.y })
              : path(
                  { x: 0.28, y: arrow === "up" ? 0.18 : 0.42 },
                  { x: 0.28, y: arrow === "up" ? 0.42 : 0.18 },
                )
          }
          className="stroke-plate" strokeWidth={0.014} markerEnd="url(#tip)"
        />
      )}
    </svg>
  );
}
