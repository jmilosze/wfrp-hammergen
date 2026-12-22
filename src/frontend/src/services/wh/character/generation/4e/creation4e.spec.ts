import { describe, expect, test } from "vitest";
import { testCareer } from "@/services/wh/character/generation/fixtures.ts";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { StatusTier } from "@/services/wh/content/career.ts";
import { zeroAttributes } from "@/services/wh/core/attributes.ts";
import { buildCharacter4e, CreationChoices4e } from "./creation4e.ts";
import { NO_STAR_SIGN } from "@/services/wh/character/starSign.ts";

describe("buildCharacter4e", () => {
  const choices: CreationChoices4e = {
    species: SpeciesWithRegion.HumanReikland,
    career: testCareer(),
    name: "Anna",
    description: "Tall",
    notes: "Motivation: greed",
    attributeRolls: { ...zeroAttributes(), WS: 12, BS: 7 },
    attributeAdvances: { ...zeroAttributes(), WS: 2, S: 3 },
    extraFate: 1,
    speciesSkills: { s1: 5, sp1: 3 },
    careerSkillAdvances: { s1: 10, s2: 30 },
    speciesTalents: ["doomed", "rand1"],
    careerTalent: "t1a",
    starSign: NO_STAR_SIGN,
    classTrappings: [{ id: "clothing", number: 1, value: "" }],
    careerTrappings: {
      carried: [
        { id: "clothing", number: 1, value: "" },
        { id: "weapon", number: 1, value: "Sickle" },
      ],
      stored: [{ id: "command", number: 1, value: "Crew" }],
    },
    coins: [30, 1, 0],
    bonusXp: 95,
  };

  test("gives exactly the chosen values", () => {
    const character = buildCharacter4e(choices);
    expect(character.edition).toBe("4e");
    expect(character.name).toBe("Anna");
    expect(character.description).toBe("Tall");
    expect(character.notes).toBe("Motivation: greed");
    expect(character.career).toEqual({ id: "career1", number: 1 });
    expect(character.careerPath).toEqual([]);
    // Human: Fate 2, Resilience 1 and 3 Extra Points.
    expect([character.fate, character.fortune, character.resilience, character.resolve]).toEqual([3, 3, 3, 3]);
    expect(character.status).toBe(StatusTier.Brass);
    expect(character.standing).toBe(3);
    expect([character.brass, character.silver, character.gold]).toEqual([30, 1, 0]);
    expect(character.attributeRolls).toEqual({ ...zeroAttributes(), WS: 12, BS: 7 });
    expect(character.attributeAdvances).toEqual({ ...zeroAttributes(), WS: 2, S: 3 });
    expect(character.skills).toEqual({ s1: 15, s2: 30, sp1: 3 });
    expect(character.talents).toEqual({ doomed: 1, rand1: 1, t1a: 1 });
    expect(character.carriedItems).toEqual([
      { id: "clothing", number: 2, value: "" },
      { id: "weapon", number: 1, value: "Sickle" },
    ]);
    expect(character.storedItems).toEqual([{ id: "command", number: 1, value: "Crew" }]);
    expect(character.spentExp).toBe(0);
    expect(character.currentExp).toBe(95);
  });

  test("a star sign sets the sign and adds a rank of its talent", () => {
    const character = buildCharacter4e({ ...choices, starSign: { starSign: "witchling-b", talent: "t1a" } });
    expect(character.starSign).toBe("witchling-b");
    expect(character.talents).toEqual({ doomed: 1, rand1: 1, t1a: 2 });
    const withoutTalent = buildCharacter4e({ ...choices, starSign: { starSign: "big-cross", talent: null } });
    expect(withoutTalent.starSign).toBe("big-cross");
    expect(withoutTalent.talents).toEqual({ doomed: 1, rand1: 1, t1a: 1 });
    expect(buildCharacter4e(choices).starSign).toBe("");
  });

  test("a career talent the species already gives adds a rank", () => {
    expect(buildCharacter4e({ ...choices, careerTalent: "doomed" }).talents).toEqual({ doomed: 2, rand1: 1 });
    expect(buildCharacter4e({ ...choices, careerTalent: null }).talents).toEqual({ doomed: 1, rand1: 1 });
  });
});
