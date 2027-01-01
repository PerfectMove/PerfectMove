import { deadlift } from "./deadlift";
import type { Exercise } from "./types";

export const exercises: Exercise[] = [deadlift];
export const findExercise = (id?: string) => exercises.find((e) => e.id === id);
