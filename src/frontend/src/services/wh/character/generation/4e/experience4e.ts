// 4e XP: advance costs per bracket of 5 advances, and the bonus XP for keeping random results at creation.
import { keptFirstSpeciesRoll, SpeciesPick, SpeciesRoll } from "@/services/wh/character/generation/shared/species.ts";
import { CareerPick, CareerRoll, careerRollStage } from "@/services/wh/character/generation/shared/career.ts";
import { CharacteristicsMethod } from "@/services/wh/character/generation/shared/characteristics.ts";

const SKILL_COST_TABLE = [10, 15, 20, 30, 40, 60, 80, 110, 140, 180, 220, 270, 320, 380, 440];

const ATT_COST_TABLE = [25, 30, 40, 50, 70, 90, 120, 150, 190, 230, 280, 330, 390, 450, 520];

function advCost(currentAdv: number, costTable: number[]) {
  const bracket = Math.floor(currentAdv / 5);
  if (bracket < costTable.length - 1) {
    return costTable[bracket];
  } else {
    return costTable[costTable.length - 1];
  }
}

export function skillCost4e(currentAdv: number): number {
  return advCost(currentAdv, SKILL_COST_TABLE);
}

export function attCost4e(currentAdv: number): number {
  return advCost(currentAdv, ATT_COST_TABLE);
}

// Keeping the species roll gives +20 XP (p. 24).
export function speciesBonusXp4e(rolls: SpeciesRoll[], pick: SpeciesPick): number {
  return keptFirstSpeciesRoll(rolls, pick) ? 20 : 0;
}

// Keeping the first career roll gives +50 XP, taking one of three rolls +25 XP, choosing nothing (p. 30).
export function careerBonusXp4e(rolls: CareerRoll[], pick: CareerPick): number {
  if ("chosen" in pick) {
    return 0;
  }
  const stage = careerRollStage(rolls);
  return stage === "first" ? 50 : stage === "three" ? 25 : 0;
}

// Keeping the characteristic rolls in order gives +50 XP, rearranging them +25 XP, the other methods nothing (p. 33).
export const CHARACTERISTICS_BONUS_XP_4E: Record<CharacteristicsMethod, number> = {
  inOrder: 50,
  rearranged: 25,
  rolledAgain: 0,
  pointSpread: 0,
};
