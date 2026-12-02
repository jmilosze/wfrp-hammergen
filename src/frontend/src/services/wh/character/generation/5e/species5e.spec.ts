import { describe, expect, test } from "vitest";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { speciesFortuneBonus5e } from "./species5e.ts";

describe("species5e", () => {
  test("+1 Fortune only for keeping the first roll", () => {
    const rolls = [{ roll: 93, species: SpeciesWithRegion.HalflingDefault }];
    expect(speciesFortuneBonus5e(rolls, { fromRoll: 0 })).toBe(1);
    expect(speciesFortuneBonus5e(rolls, { chosen: SpeciesWithRegion.HalflingDefault })).toBe(0);
  });
});
