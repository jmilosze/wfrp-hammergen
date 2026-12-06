import { describe, expect, test } from "vitest";
import { getRollDiceTest } from "@/testing.ts";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { rollTableValid } from "./rollTables.ts";
import { keptFirstSpeciesRoll, pickedSpecies, rollSpecies, SPECIES_TABLE } from "./species.ts";

describe("species", () => {
  test("the Species Table covers 1 to 100 with the book's ranges", () => {
    expect(rollTableValid(SPECIES_TABLE)).toBe(true);
    expect(rollSpecies(getRollDiceTest(90))).toEqual({ roll: 90, species: SpeciesWithRegion.HumanReikland });
    expect(rollSpecies(getRollDiceTest(94)).species).toBe(SpeciesWithRegion.HalflingDefault);
    expect(rollSpecies(getRollDiceTest(98)).species).toBe(SpeciesWithRegion.DwarfDefault);
    expect(rollSpecies(getRollDiceTest(99)).species).toBe(SpeciesWithRegion.HighElfDefault);
    expect(rollSpecies(getRollDiceTest(100)).species).toBe(SpeciesWithRegion.WoodElfDefault);
  });

  const rolls = [
    { roll: 93, species: SpeciesWithRegion.HalflingDefault },
    { roll: 12, species: SpeciesWithRegion.HumanReikland },
  ];

  test("the species is the kept roll's or the chosen one", () => {
    expect(pickedSpecies(rolls, { fromRoll: 1 })).toBe(SpeciesWithRegion.HumanReikland);
    expect(pickedSpecies(rolls, { chosen: SpeciesWithRegion.DwarfDefault })).toBe(SpeciesWithRegion.DwarfDefault);
  });

  test("only keeping the first roll without rolling again counts as keeping it", () => {
    expect(keptFirstSpeciesRoll(rolls.slice(0, 1), { fromRoll: 0 })).toBe(true);
    expect(keptFirstSpeciesRoll(rolls, { fromRoll: 0 })).toBe(false);
    expect(keptFirstSpeciesRoll(rolls, { fromRoll: 1 })).toBe(false);
    expect(keptFirstSpeciesRoll(rolls.slice(0, 1), { chosen: SpeciesWithRegion.HalflingDefault })).toBe(false);
  });
});
