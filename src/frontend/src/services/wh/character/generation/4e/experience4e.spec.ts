import { describe, expect, test } from "vitest";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { CareerRoll } from "@/services/wh/character/generation/shared/career.ts";
import { attCost4e, careerBonusXp4e, skillCost4e, speciesBonusXp4e } from "./experience4e.ts";

describe("4e XP costs", () => {
  test("skill and characteristic advances cost by bracket of 5 advances already taken", () => {
    expect(skillCost4e(0)).toBe(10);
    expect(skillCost4e(4)).toBe(10);
    expect(skillCost4e(5)).toBe(15);
    expect(skillCost4e(70)).toBe(440);
    expect(skillCost4e(100)).toBe(440);
    expect(attCost4e(0)).toBe(25);
    expect(attCost4e(10)).toBe(40);
    expect(attCost4e(100)).toBe(520);
  });
});

describe("4e creation bonus XP", () => {
  test("+20 XP for keeping the species roll", () => {
    const rolls = [{ roll: 12, species: SpeciesWithRegion.HumanReikland }];
    expect(speciesBonusXp4e(rolls, { fromRoll: 0 })).toBe(20);
    expect(speciesBonusXp4e(rolls, { chosen: SpeciesWithRegion.HumanReikland })).toBe(0);
  });

  test("+50 XP for the first career roll, +25 XP for one of three, none for choosing", () => {
    const roll = (career: string): CareerRoll => ({ roll: 10, species: SpeciesWithRegion.HumanReikland, career });
    const three = [roll("a"), roll("b"), roll("c")];
    expect(careerBonusXp4e([roll("a")], { fromRoll: 0 })).toBe(50);
    expect(careerBonusXp4e(three, { fromRoll: 2 })).toBe(25);
    expect(careerBonusXp4e(three, { chosen: "a" })).toBe(0);
  });
});
