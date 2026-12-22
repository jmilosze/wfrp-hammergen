import { describe, expect, test } from "vitest";
import { testCareer } from "@/services/wh/character/generation/fixtures.ts";
import { Species, SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { AttributeName, zeroAttributes } from "@/services/wh/core/attributes.ts";
import { Career } from "@/services/wh/content/career.ts";
import { testGuidedContext4e } from "./fixtures4e.ts";
import {
  completeChoices4e,
  GUIDED_STEPS_4E,
  guidedBonusXp4e,
  guidedPreview4e,
  GuidedState4e,
  guidedStepDone4e,
  newGuidedState4e,
  revalidate4e,
} from "./guided4e.ts";

const HUMAN = SpeciesWithRegion.HumanReikland;
const DWARF = SpeciesWithRegion.DwarfDefault;

function career(id: string, species: Species[]): Career {
  const c = testCareer();
  c.id = id;
  c.species = species;
  return c;
}
const careers = [career("soldier", [Species.Human, Species.Dwarf]), career("priest", [Species.Human])];
const context = testGuidedContext4e({ careers });

function finished(): GuidedState4e {
  return {
    ...newGuidedState4e(),
    speciesRolls: [{ roll: 10, species: HUMAN }],
    species: { fromRoll: 0 },
    career: { chosen: "soldier" },
    attributes: {
      firstRolls: { ...zeroAttributes(), WS: 12 },
      newRolls: null,
      method: "inOrder",
      assigned: zeroAttributes(),
      advances: { ...zeroAttributes(), WS: 3, S: 2 },
      extraFate: 1,
    },
    starSign: { roll: null, starSign: "", talent: null },
    skills: {
      species: {
        sp1: { skill: "sp1", advances: 5 },
        sp2: { skill: "sp2", advances: 5 },
        sp3: { skill: "sp3", advances: 5 },
        sp4: { skill: "sp4", advances: 3 },
        sp5: { skill: "sp5", advances: 3 },
        sp6: { skill: "sp6", advances: 3 },
      },
      specialisations: {},
      advances: { s1: 10, s2: 10, s3: 10, s4: 5, s5: 5 },
    },
    talents: { options: {}, members: {}, randomRolls: ["rand1", "rand2"], career: "t1a" },
    // Class 0: Clothing, Hood or Mask, 1d10 Matches; testCareer has no career trappings or money.
    trappings: {
      options: { "0:1": 1 },
      bonus: [],
      rolledClass: {
        "0:0:0": [{ id: "clothing", number: 1, value: "" }],
        "0:1:1": [{ id: "mask", number: 1, value: "" }],
        "0:2:0": [{ id: "match", number: 4, value: "" }],
      },
      rolledCareer: {},
      rolledCoins: { "soldier:wealth": [16, 0, 0], "soldier:1": [0, 0, 0] },
    },
    details: {
      name: "Anna",
      description: "Tall",
      motivation: "Greed",
      shortTermAmbition: "",
      longTermAmbition: "Own an inn",
      partyShortTermAmbition: "",
      partyLongTermAmbition: "",
      background: "",
    },
  };
}

describe("guided4e", () => {
  test("nothing is done at the start", () => {
    expect(GUIDED_STEPS_4E.some((x) => guidedStepDone4e(x.id, newGuidedState4e(), context))).toBe(false);
  });

  test("every step is done once every choice is made; kept rolls give their XP", () => {
    const state = finished();
    expect(GUIDED_STEPS_4E.every((x) => guidedStepDone4e(x.id, state, context))).toBe(true);
    const choices = completeChoices4e(state, context);
    expect(choices?.species).toBe(HUMAN);
    expect(choices?.career.id).toBe("soldier");
    // +20 for the species roll, +50 for the characteristics in order; the career was chosen.
    expect(choices?.bonusXp).toBe(70);
    expect(choices?.attributeRolls.WS).toBe(12);
    expect(choices?.attributeAdvances).toEqual({ ...zeroAttributes(), WS: 3, S: 2 });
    expect(choices?.extraFate).toBe(1);
    expect(choices?.speciesSkills).toEqual({ sp1: 5, sp2: 5, sp3: 5, sp4: 3, sp5: 3, sp6: 3 });
    expect(choices?.careerSkillAdvances).toEqual({ s1: 10, s2: 10, s3: 10, s4: 5, s5: 5 });
    expect(choices?.speciesTalents).toEqual(["doomed", "rand1", "rand2"]);
    expect(choices?.careerTalent).toBe("t1a");
    expect(choices?.classTrappings.map((x) => x.id)).toEqual(["clothing", "mask", "match"]);
    expect(choices?.coins).toEqual([16, 0, 0]);
    expect([choices?.name, choices?.description, choices?.notes]).toEqual([
      "Anna",
      "Tall",
      "Motivation: Greed\nLong-term ambition: Own an inn",
    ]);
  });

  test("the star sign: keeping the roll gives 25 XP, a sign gives its talent and characteristics", () => {
    const state = finished();
    state.starSign = { roll: { roll: 60, outcomeRoll: 3, id: "witchling-a" }, starSign: null, talent: null };
    expect(guidedStepDone4e("starSign", state, context)).toBe(false);
    state.starSign.starSign = "witchling-a";
    const kept = completeChoices4e(state, context);
    expect(kept?.starSign).toEqual({ starSign: "witchling-a", talent: "t4b" });
    expect(kept?.bonusXp).toBe(70 + 25);
    expect(guidedPreview4e(state, context)?.getTotalAttributes().S).toBe(
      (guidedPreview4e(finished(), context)?.getTotalAttributes().S ?? 0) - 3,
    );
    state.starSign.starSign = "big-cross";
    expect(completeChoices4e(state, context)?.starSign).toEqual({ starSign: "big-cross", talent: null });
    expect(completeChoices4e(state, context)?.bonusXp).toBe(70);
  });

  test("the career roll gives +50 XP for the first roll and +25 XP for one of three", () => {
    const state = finished();
    state.careerRolls = [{ roll: 96, species: HUMAN, career: "soldier" }];
    state.career = { fromRoll: 0 };
    expect(guidedBonusXp4e(state)).toEqual({ species: 20, career: 50, attributes: 50, starSign: 0 });
    state.careerRolls.push(
      { roll: 10, species: HUMAN, career: "priest" },
      { roll: 11, species: HUMAN, career: "priest" },
    );
    expect(guidedBonusXp4e(state).career).toBe(25);
    state.attributes.method = "pointSpread";
    expect(guidedBonusXp4e(state).attributes).toBe(0);
  });

  test("the Advances need all 5 on level 1 career characteristics, and the Extra Points placed", () => {
    const state = finished();
    state.attributes.advances = { ...zeroAttributes(), WS: 4 };
    expect(guidedStepDone4e("attributes", state, context)).toBe(false);
    state.attributes.advances = { ...zeroAttributes(), WS: 4, T: 1 };
    expect(guidedStepDone4e("attributes", state, context)).toBe(false);
    state.attributes.advances = { ...zeroAttributes(), WS: 5 };
    state.attributes.extraFate = null;
    expect(guidedStepDone4e("attributes", state, context)).toBe(false);
    state.attributes.extraFate = 4;
    expect(guidedStepDone4e("attributes", state, context)).toBe(false);
    state.attributes.extraFate = 3;
    expect(guidedStepDone4e("attributes", state, context)).toBe(true);
  });

  test("Advances on characteristics the new career doesn't have are cleared, and Extra Points the species lacks", () => {
    const state = finished();
    const other = career("scholar", [Species.Human, Species.Dwarf]);
    other.level1.attributes = [AttributeName.Int, AttributeName.WP, AttributeName.Fel];
    state.career = { chosen: "scholar" };
    state.attributes.extraFate = 3;
    state.species = { chosen: DWARF };
    revalidate4e(state, testGuidedContext4e({ careers: [...careers, other] }));
    expect(state.attributes.advances).toEqual(zeroAttributes());
    // A Dwarf has 2 Extra Points.
    expect(state.attributes.extraFate).toBeNull();
    expect(state.attributes.firstRolls?.WS).toBe(12);
    expect(state.attention).toContain("attributes");
  });

  test("a career not open to the new species is cleared and marked; a rolled one is cleared too", () => {
    const state = finished();
    state.career = { chosen: "priest" };
    state.species = { chosen: DWARF };
    revalidate4e(state, context);
    expect(state.career).toBeNull();
    // Without a career, its Advances, skill picks and talent go too; the test data has no dwarf species skills.
    expect(state.attention).toEqual(["career", "attributes", "skills", "talents"]);
    expect(completeChoices4e(state, context)).toBeNull();

    const rolled = finished();
    rolled.careerRolls = [{ roll: 96, species: HUMAN, career: "soldier" }];
    rolled.career = { fromRoll: 0 };
    rolled.species = { chosen: DWARF };
    revalidate4e(rolled, context);
    expect(rolled.career).toBeNull();
    expect(rolled.careerRolls).toHaveLength(1);
  });

  test("the preview has Fate and Resilience with the Extra Points once placed", () => {
    const state = finished();
    expect([guidedPreview4e(state, context)?.fate, guidedPreview4e(state, context)?.resilience]).toEqual([3, 3]);
    state.attributes.extraFate = null;
    expect([guidedPreview4e(state, context)?.fate, guidedPreview4e(state, context)?.resilience]).toEqual([2, 1]);
  });
});
