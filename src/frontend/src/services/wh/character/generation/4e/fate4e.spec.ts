import { describe, expect, test } from "vitest";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { Character } from "@/services/wh/character/character.ts";
import { fateResilience4e, populateFateAndResilience, randomExtraFate4e } from "./fate4e.ts";

describe("fate4e", () => {
  test("the Extra Points go to Fate or Resilience", () => {
    expect(fateResilience4e(SpeciesWithRegion.HumanReikland, 1)).toEqual({ fate: 2 + 1, resilience: 1 + 2 });
    expect(fateResilience4e(SpeciesWithRegion.DwarfDefault, 0)).toEqual({ fate: 0, resilience: 2 + 2 });
  });

  test("randomExtraFate4e puts each Extra Point on Fate or Resilience by a roll", () => {
    expect(randomExtraFate4e(SpeciesWithRegion.HumanReikland, () => 1)).toBe(3);
    expect(randomExtraFate4e(SpeciesWithRegion.HumanReikland, () => 2)).toBe(0);
  });

  test("populateFateAndResilience generates and updates fate and resilience", () => {
    const character = new Character({ species: SpeciesWithRegion.HumanReikland });
    populateFateAndResilience(character, () => 2);
    expect(character.fate).toBe(2);
    expect(character.resilience).toBe(1 + 3);
    expect(character.fortune).toBe(character.fate);
    expect(character.resolve).toBe(character.resilience);
  });
});
