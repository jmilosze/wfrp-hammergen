// 4e characteristics: advances by career level, and the attributes step of guided creation (p. 33).
import { attCost4e } from "./experience4e.ts";
import {
  Attributes,
  AttributeName,
  characteristicList,
  copyAttributes,
  getAttributeValue,
  setAttributeValue,
  zeroAttributes,
} from "@/services/wh/core/attributes.ts";
import { SelectRandomFn } from "@/utils/random.ts";
import {
  CharacteristicRolls,
  characteristicRollsValid,
  newCharacteristicRolls,
} from "@/services/wh/character/generation/shared/characteristics.ts";

const MAX_FILL_UP_TO = 1000;

// Characteristic Advances at creation (p. 35): 5 over the level 1 career characteristics.
export const CREATION_CHARACTERISTIC_ADVANCES_4E = 5;

export function generateAdv(
  attNames: AttributeName[],
  attPoints: number,
  currentAttAdvances: Attributes,
  currentCost: number,
  selectRandomFn: SelectRandomFn,
): [Attributes, number] {
  const updatedAttAdvances = copyAttributes(currentAttAdvances);
  let cost = currentCost;

  for (let i = 0; i < attPoints; ++i) {
    const randomAttName = selectRandomFn(attNames);
    const randomAttValue = getAttributeValue(randomAttName, updatedAttAdvances);
    cost += attCost4e(randomAttValue);
    setAttributeValue(randomAttName, randomAttValue + 1, updatedAttAdvances);
  }
  return [updatedAttAdvances, cost];
}

export function fillUpAdv(
  attNames: AttributeName[],
  fillUpTo: number,
  currentAttAdvances: Attributes,
  currentCost: number,
): [Attributes, number] {
  const updatedAttAdvances = copyAttributes(currentAttAdvances);
  let cost = currentCost;

  if (fillUpTo > MAX_FILL_UP_TO) {
    throw new Error(`fillUpTo to cannot exceed ${MAX_FILL_UP_TO}, value used: ${fillUpTo}`);
  }

  for (const attName of attNames) {
    for (let i = 0; i < fillUpTo; ++i) {
      const careerAttValue = getAttributeValue(attName, updatedAttAdvances);
      if (careerAttValue >= fillUpTo) {
        break;
      }
      cost += attCost4e(careerAttValue);
      setAttributeValue(attName, careerAttValue + 1, updatedAttAdvances);
    }
  }
  return [updatedAttAdvances, cost];
}

// randomCreationAdvances4e spreads the 5 creation Advances over the level 1 career characteristics at random.
export function randomCreationAdvances4e(
  level1Attributes: AttributeName[],
  selectRandomFn: SelectRandomFn,
): Attributes {
  if (level1Attributes.length === 0) {
    return zeroAttributes();
  }
  return generateAdv(level1Attributes, CREATION_CHARACTERISTIC_ADVANCES_4E, zeroAttributes(), 0, selectRandomFn)[0];
}

export const POINT_SPREAD_MAX_4E = 18;

// The attributes step of guided creation: the characteristic rolls, the 5 Advances over the level 1 career
// characteristics and the species' Extra Points put on Fate (the rest go to Resilience; null until settled).
export interface GuidedAttributes4e extends CharacteristicRolls {
  advances: Attributes;
  extraFate: number | null;
}

export function newGuidedAttributes4e(): GuidedAttributes4e {
  return { ...newCharacteristicRolls(), advances: zeroAttributes(), extraFate: null };
}

// advancesFit4e tells whether the Advances stay within the 5 and on the level 1 career characteristics.
export function advancesFit4e(advances: Attributes, level1Attributes: AttributeName[]): boolean {
  const total = Object.values(advances).reduce((sum, x) => sum + x, 0);
  return (
    total <= CREATION_CHARACTERISTIC_ADVANCES_4E &&
    characteristicList.every((name) => {
      const x = getAttributeValue(name, advances);
      return x >= 0 && (x === 0 || level1Attributes.includes(name));
    })
  );
}

// guidedAttributesValid4e tells whether the step is settled: the characteristics, all 5 Advances (none when the career
// has no level 1 characteristics) and the Extra Points.
export function guidedAttributesValid4e(
  a: GuidedAttributes4e,
  level1Attributes: AttributeName[],
  extraPoints: number,
): boolean {
  const used = Object.values(a.advances).reduce((sum, x) => sum + x, 0);
  return (
    characteristicRollsValid(a, POINT_SPREAD_MAX_4E) &&
    advancesFit4e(a.advances, level1Attributes) &&
    used === (level1Attributes.length === 0 ? 0 : CREATION_CHARACTERISTIC_ADVANCES_4E) &&
    a.extraFate !== null &&
    a.extraFate >= 0 &&
    a.extraFate <= extraPoints
  );
}
