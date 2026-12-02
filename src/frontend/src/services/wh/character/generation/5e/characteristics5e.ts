// 5e characteristics at creation: rolls plus points over the level 1 career characteristics.
import { SelectRandomFn } from "@/utils/random.ts";
import {
  AttributeName,
  Attributes,
  characteristicList,
  getAttributeValue,
  setAttributeValue,
  zeroAttributes,
} from "@/services/wh/core/attributes.ts";
import {
  CharacteristicRolls,
  characteristicRollsValid,
  CharacteristicsMethod,
  newCharacteristicRolls,
} from "@/services/wh/character/generation/shared/characteristics.ts";

// The points each method (p. 38) gives over the three level 1 career characteristics. They are not Advances, so they
// are added to the rolls.
export const CREATION_CHARACTERISTIC_POINTS_5E: Record<CharacteristicsMethod, number> = {
  inOrder: 6,
  rearranged: 3,
  rolledAgain: 0,
  pointSpread: 0,
};

export const POINT_SPREAD_MAX_5E = 16;

// randomCreationPoints5e spreads the points over the level 1 career characteristics at random.
export function randomCreationPoints5e(
  level1Attributes: AttributeName[],
  points: number,
  selectRandomFn: SelectRandomFn,
): Attributes {
  const spread = zeroAttributes();
  if (level1Attributes.length === 0) {
    return spread;
  }
  for (let i = 0; i < points; ++i) {
    const att = selectRandomFn(level1Attributes);
    setAttributeValue(att, getAttributeValue(att, spread) + 1, spread);
  }
  return spread;
}

// The characteristics step of guided creation: the rolls and the creation points over the level 1 career
// characteristics (A and B).
export interface GuidedCharacteristics5e extends CharacteristicRolls {
  points: Attributes;
}

export function newGuidedCharacteristics5e(): GuidedCharacteristics5e {
  return { ...newCharacteristicRolls(), points: zeroAttributes() };
}

// pointsFit5e tells whether the creation points stay within the method's points and on the level 1 career
// characteristics.
export function pointsFit5e(
  points: Attributes,
  method: CharacteristicsMethod,
  level1Attributes: AttributeName[],
): boolean {
  const total = Object.values(points).reduce((sum, x) => sum + x, 0);
  return (
    total <= CREATION_CHARACTERISTIC_POINTS_5E[method] &&
    characteristicList.every((name) => {
      const x = getAttributeValue(name, points);
      return x >= 0 && (x === 0 || level1Attributes.includes(name));
    })
  );
}

// characteristicsValid5e tells whether the step is settled by the rules (p. 38): the method's points all distributed.
export function characteristicsValid5e(c: GuidedCharacteristics5e, level1Attributes: AttributeName[]): boolean {
  if (c.method === null || !pointsFit5e(c.points, c.method, level1Attributes)) {
    return false;
  }
  // Every point is spent, unless the career has no level 1 characteristics to spend them on.
  const used = Object.values(c.points).reduce((sum, x) => sum + x, 0);
  const toSpend = level1Attributes.length === 0 ? 0 : CREATION_CHARACTERISTIC_POINTS_5E[c.method];
  return used === toSpend && characteristicRollsValid(c, POINT_SPREAD_MAX_5E);
}
