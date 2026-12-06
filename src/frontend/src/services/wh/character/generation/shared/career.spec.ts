import { describe, expect, test } from "vitest";
import { getRollDiceTest } from "@/testing.ts";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { canKeepCareerRoll, CareerRoll, careerRollStage, pickedCareer, rollCareers } from "./career.ts";

const HUMAN = SpeciesWithRegion.HumanReikland;
const DWARF = SpeciesWithRegion.DwarfDefault;
const table = [
  { id: "apothecary", minRoll: 1, maxRoll: 51 },
  { id: "soldier", minRoll: 51, maxRoll: 101 },
];
const roll = (career: string, species = HUMAN): CareerRoll => ({ roll: 10, species: species, career: career });

describe("career", () => {
  test("rolls the first roll, then two more", () => {
    const first = rollCareers([], table, HUMAN, getRollDiceTest(70));
    expect(first).toEqual([{ roll: 70, species: HUMAN, career: "soldier" }]);
    const three = rollCareers(first, table, HUMAN, getRollDiceTest(10));
    expect(three.map((x) => x.career)).toEqual(["soldier", "apothecary", "apothecary"]);
  });

  test("the stage follows the number of rolls", () => {
    expect(careerRollStage([])).toBe("none");
    expect(careerRollStage([roll("a")])).toBe("first");
    expect(careerRollStage([roll("a"), roll("b"), roll("c")])).toBe("three");
  });

  test("keeps any roll, but never one rolled for another species", () => {
    const three = [roll("a"), roll("b"), roll("c")];
    expect(canKeepCareerRoll(three, 0, HUMAN)).toBe(true);
    expect(canKeepCareerRoll(three, 2, HUMAN)).toBe(true);
    expect(canKeepCareerRoll([roll("a", DWARF)], 0, HUMAN)).toBe(false);
  });

  test("the career is the kept roll's or the chosen one", () => {
    const three = [roll("a"), roll("b"), roll("c")];
    expect(pickedCareer(three, { fromRoll: 1 })).toBe("b");
    expect(pickedCareer(three, { chosen: "x" })).toBe("x");
  });
});
