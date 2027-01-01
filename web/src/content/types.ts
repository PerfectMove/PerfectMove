import type { Text } from "../i18n";
import type { Pose } from "../skeleton";

export interface Drawing {
  pose: Pose;
  /** Body part to emphasize. */
  highlight?: "trunk" | "arm" | "leg" | "foot" | "hip";
  /** The bar rests on the floor instead of in the hands. */
  barOnFloor?: boolean;
  /** Show the vertical line over mid-foot that the bar should follow. */
  barPath?: boolean;
  arrow?: "up" | "down" | "hipsBack";
}

export interface Step {
  title: Text;
  description: Text;
  watchFor: Text[];
  drawing: Drawing;
}

export interface Exercise {
  id: string;
  name: Text;
  summary: Text;
  muscles: Text;
  steps: Step[];
  filmingTips: Text[];
}
