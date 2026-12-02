// The 5e reward for the career roll (p. 36).
import { CareerPick, CareerRoll, careerRollStage } from "@/services/wh/character/generation/shared/career.ts";

// The number of level 2 trappings the career gives: two for keeping the first roll, one for taking one of three, none
// for choosing.
export function careerBonusTrappings5e(rolls: CareerRoll[], pick: CareerPick): number {
  if ("chosen" in pick) {
    return 0;
  }
  const stage = careerRollStage(rolls);
  return stage === "first" ? 2 : stage === "three" ? 1 : 0;
}
