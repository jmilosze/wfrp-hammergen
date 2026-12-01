// Characteristic rolls (2d10) and the ways to settle them at creation (4e p. 33, 5e p. 38), the same in both
// editions apart from their rewards and the point spread's maximum.
import { Attributes, zeroAttributes } from "@/services/wh/core/attributes.ts";
import { RollDiceFn } from "@/utils/random.ts";
import { isKey } from "@/utils/object.ts";

// 2d10 for each characteristic (both editions).
export function generateRolls(rollDiceFn: RollDiceFn): Attributes {
  const rolls = zeroAttributes();
  for (const key of Object.keys(rolls)) {
    if (isKey(rolls, key)) {
      rolls[key] = rollDiceFn(10, 2);
    }
  }
  return rolls;
}

// The ways to settle the characteristics: the rolls kept in order (A), rearranged (B), ten new rolls assigned freely
// (C) or 100 points spread (D).
export type CharacteristicsMethod = "inOrder" | "rearranged" | "rolledAgain" | "pointSpread";

// The point spread of method D: 100 points over the ten characteristics, at least 4 each; the maximum is per edition.
export const POINT_SPREAD_TOTAL = 100;
export const POINT_SPREAD_MIN = 4;

// The rolls of guided creation. Once the new rolls of C are made, A and B are gone.
export interface CharacteristicRolls {
  firstRolls: Attributes | null;
  newRolls: Attributes | null;
  method: CharacteristicsMethod | null;
  // The values as the player has them: the first rolls rearranged (B), the new rolls assigned (C) or the point spread
  // (D); unused when the first rolls are kept in order (A).
  assigned: Attributes;
}

export function newCharacteristicRolls(): CharacteristicRolls {
  return { firstRolls: null, newRolls: null, method: null, assigned: zeroAttributes() };
}

// The values the method gives, before the species: the first rolls in order (A), else as assigned.
export function characteristicRolls(c: CharacteristicRolls): Attributes | null {
  if (c.method === null) {
    return null;
  }
  return c.method === "inOrder" ? c.firstRolls : c.assigned;
}

export function pointSpreadValid(values: Attributes, max: number): boolean {
  const list = Object.values(values);
  return (
    list.reduce((sum, x) => sum + x, 0) === POINT_SPREAD_TOTAL &&
    list.every((x) => Number.isInteger(x) && x >= POINT_SPREAD_MIN && x <= max)
  );
}

function sameValues(a: Attributes, b: Attributes): boolean {
  const sorted = (x: Attributes) =>
    Object.values(x)
      .sort((m, n) => m - n)
      .join();
  return sorted(a) === sorted(b);
}

// characteristicRollsValid tells whether the method's values are settled: the first rolls kept or rearranged before
// any new rolls, the new rolls rearranged, or a valid point spread.
export function characteristicRollsValid(c: CharacteristicRolls, pointSpreadMax: number): boolean {
  switch (c.method) {
    case null:
      return false;
    case "inOrder":
      return c.firstRolls !== null && c.newRolls === null;
    case "rearranged":
      return c.firstRolls !== null && c.newRolls === null && sameValues(c.assigned, c.firstRolls);
    case "rolledAgain":
      return c.newRolls !== null && sameValues(c.assigned, c.newRolls);
    case "pointSpread":
      return pointSpreadValid(c.assigned, pointSpreadMax);
  }
}
