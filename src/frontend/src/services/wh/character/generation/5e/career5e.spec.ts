import { describe, expect, test } from "vitest";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { CareerRoll } from "@/services/wh/character/generation/shared/career.ts";
import { careerBonusTrappings5e } from "./career5e.ts";

const roll = (career: string): CareerRoll => ({ roll: 10, species: SpeciesWithRegion.HumanReikland, career: career });

describe("career5e", () => {
  test("level 2 trappings: two for the first roll, one for one of three, none for choosing", () => {
    const three = [roll("a"), roll("b"), roll("c")];
    expect(careerBonusTrappings5e([roll("a")], { fromRoll: 0 })).toBe(2);
    expect(careerBonusTrappings5e(three, { fromRoll: 0 })).toBe(1);
    expect(careerBonusTrappings5e([roll("a")], { chosen: "a" })).toBe(0);
  });
});
