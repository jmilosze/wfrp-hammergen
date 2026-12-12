import { describe, expect, test } from "vitest";
import {
  canRollRandomTalents,
  careerTalentChoices,
  careerTalentOptions,
  fitGuidedTalents,
  GuidedTalents,
  guidedSpeciesTalents,
  guidedTalentsValid,
  rollGuidedRandomTalent,
  speciesGroupMembers,
  speciesTalentRows,
  TalentsContext,
  generateSpeciesTalents,
  RandomTalents,
  SpeciesTalents,
  calculateMaxTalentRanks,
  resolveAvailableTalents,
  populateSpeciesTalents,
  rollRandomTalent,
  rollRandomTalentRow,
  speciesTalentEntries,
} from "./talents.ts";
import { EntityGroupMap } from "./groups.ts";
import { rollDice, selectRandom } from "@/utils/random.ts";
import { getRollDiceTest, getSelectRandomTest } from "@/testing.ts";
import { Talent } from "@/services/wh/content/talent.ts";
import { CharacterModifiers } from "@/services/wh/core/characterModifiers.ts";
import { AttributeName, zeroAttributes } from "@/services/wh/core/attributes.ts";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { GenerationProps } from "./generationProps.ts";
import { Character } from "@/services/wh/character/character.ts";

describe("generateSpeciesTalents returns expected talents", () => {
  test("non-group non-random single talents", () => {
    const speciesTalents = ["id1", "id2", "id3"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [] as RandomTalents;

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(20),
    );
    expect(actual).toEqual({ id1: 1, id2: 1, id3: 1 });
  });

  test("non-group non-random multi talents", () => {
    const speciesTalents = ["id1,id2,id3", "id4,id5"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [] as RandomTalents;

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(20),
    );
    expect(actual).toEqual({ id1: 1, id4: 1 });
  });

  test("group talents, no multiple talents belonging to the same group", () => {
    const speciesTalents = ["id1", "id2,id3"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = { id1: ["id11", "id12"], id2: ["id21", "id22"], id3: ["id31", "id32"] };
    const randomTalents = [] as RandomTalents;

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(20),
    );
    expect(actual).toEqual({ id11: 1, id21: 1 });
  });

  test("group talents, multiple talents belonging to the same group, group has enough elements", () => {
    const speciesTalents = ["id11", "id1", "id1", "id1,id2"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = { id1: ["id11", "id12", "id13", "id14"] };
    const randomTalents = [] as RandomTalents;

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(20),
    );
    expect(actual).toEqual({ id11: 1, id12: 1, id13: 1, id14: 1 });
  });

  test("single and multi talents, random with no groups in random table", () => {
    const speciesTalents = ["random", "random", "random,id4"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [
      { id: "id1", minRoll: 1, maxRoll: 25 },
      { id: "id2", minRoll: 25, maxRoll: 51 },
      { id: "id3", minRoll: 51, maxRoll: 101 },
    ] as RandomTalents;

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(20),
    );
    expect(actual).toEqual({ id1: 1, id2: 1, id3: 1 });
  });

  test("single and multi talents, random with no groups in random table, randomRoll selects in 2,3,1 order", () => {
    const speciesTalents = ["random", "random", "random,id4"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [
      { id: "id1", minRoll: 1, maxRoll: 25 },
      { id: "id2", minRoll: 25, maxRoll: 51 },
      { id: "id3", minRoll: 51, maxRoll: 101 },
    ] as RandomTalents;

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(30, 60, 20),
    );
    expect(actual).toEqual({ id1: 1, id2: 1, id3: 1 });
  });

  test("single and multi talents, random with groups in random table", () => {
    const speciesTalents = ["id11", "random", "id21", "id22", "random,id4"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = { id1: ["id11", "id12"], id2: ["id21", "id22"] };
    const randomTalents = [
      { id: "id1", minRoll: 1, maxRoll: 25 },
      { id: "id2", minRoll: 25, maxRoll: 51 },
      { id: "id3", minRoll: 51, maxRoll: 101 },
    ] as RandomTalents;

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(20),
    );
    expect(actual).toEqual({ id11: 1, id12: 1, id21: 1, id22: 1, id3: 1 });
  });

  test("trims whitespace from comma-separated options", () => {
    const speciesTalents: SpeciesTalents = ["  id1  ,  id2  "];
    const groupTalents: EntityGroupMap = {};
    const randomTalents: RandomTalents = [];

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(20),
    );
    expect(actual).toEqual({ id1: 1 });
  });
});

describe("generateSpeciesTalents throws exception if not not enough talents to pick", () => {
  test("single talent has group talents with not enough elements", () => {
    const speciesTalents = ["id11", "id1", "id1"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = { id1: ["id11", "id12"] };
    const randomTalents = [] as RandomTalents;

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(20),
    );
    expect(actual).toEqual({ id11: 1, id12: 1 });
  });

  test("multi talent has group talents with not enough elements", () => {
    const speciesTalents = ["id11", "id12", "id1,id2"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = { id1: ["id11", "id12"] };
    const randomTalents = [] as RandomTalents;

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(20),
    );
    expect(actual).toEqual({ id11: 1, id12: 1 });
  });

  test("random table has not enough elements", () => {
    const speciesTalents = ["random", "random", "random"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [
      { id: "id1", minRoll: 1, maxRoll: 50 },
      { id: "id2", minRoll: 50, maxRoll: 101 },
    ] as RandomTalents;

    const actual = generateSpeciesTalents(
      speciesTalents,
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(20),
    );
    expect(actual).toEqual({ id1: 1, id2: 1 });
  });

  test("returns empty record when speciesTalents is undefined", () => {
    const actual = generateSpeciesTalents(undefined, {}, [], getSelectRandomTest(0), getRollDiceTest(20));
    expect(actual).toEqual({});
  });
});

describe("generateSpeciesTalents throws exception if randomTalents is invalid", () => {
  test("randomTalents lower bound range is smaller than 1", () => {
    const speciesTalents = [] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [
      { id: "id1", minRoll: 0, maxRoll: 2 },
      { id: "id2", minRoll: 2, maxRoll: 101 },
    ] as RandomTalents;
    expect(() => {
      generateSpeciesTalents(speciesTalents, groupTalents, randomTalents, getSelectRandomTest(0), getRollDiceTest(20));
    }).toThrow("invalid random talents table");
  });

  test("randomTalents upper bound is larger than 101", () => {
    const speciesTalents = [] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [
      { id: "id1", minRoll: 1, maxRoll: 2 },
      { id: "id2", minRoll: 2, maxRoll: 102 },
    ] as RandomTalents;

    expect(() => {
      generateSpeciesTalents(speciesTalents, groupTalents, randomTalents, getSelectRandomTest(0), getRollDiceTest(20));
    }).toThrow("invalid random talents table");
  });

  test("randomTalents upper bound is smaller than 101", () => {
    const speciesTalents: SpeciesTalents = [];
    const groupTalents: EntityGroupMap = {};
    const randomTalents: RandomTalents = [
      { id: "id1", minRoll: 1, maxRoll: 50 },
      { id: "id2", minRoll: 50, maxRoll: 100 },
    ];

    expect(() => {
      generateSpeciesTalents(speciesTalents, groupTalents, randomTalents, getSelectRandomTest(0), getRollDiceTest(20));
    }).toThrow("invalid random talents table");
  });

  test("randomTalents has overlapping ranges", () => {
    const speciesTalents = [] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [
      { id: "id1", minRoll: 1, maxRoll: 5 },
      { id: "id2", minRoll: 4, maxRoll: 10 },
      { id: "id3", minRoll: 10, maxRoll: 101 },
    ] as RandomTalents;

    expect(() => {
      generateSpeciesTalents(speciesTalents, groupTalents, randomTalents, getSelectRandomTest(0), getRollDiceTest(20));
    }).toThrow("invalid random talents table");
  });

  test("randomTalents has gaps between ranges", () => {
    const speciesTalents = [] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [
      { id: "id1", minRoll: 1, maxRoll: 5 },
      { id: "id2", minRoll: 5, maxRoll: 9 },
      { id: "id3", minRoll: 10, maxRoll: 101 },
    ] as RandomTalents;

    expect(() => {
      generateSpeciesTalents(speciesTalents, groupTalents, randomTalents, getSelectRandomTest(0), getRollDiceTest(20));
    }).toThrow("invalid random talents table");
  });

  test("randomTalents has duplicated ids", () => {
    const speciesTalents = [] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [
      { id: "id1", minRoll: 1, maxRoll: 5 },
      { id: "id2", minRoll: 5, maxRoll: 10 },
      { id: "id2", minRoll: 10, maxRoll: 101 },
    ] as RandomTalents;

    expect(() => {
      generateSpeciesTalents(speciesTalents, groupTalents, randomTalents, getSelectRandomTest(0), getRollDiceTest(20));
    }).toThrow("invalid random talents table");
  });
});

describe("generateSpeciesTalents throws exception if speciesTalents is invalid", () => {
  test("speciesTalents has duplicated single talents", () => {
    const speciesTalents = ["id1", "id1", "id3"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [] as RandomTalents;

    expect(() => {
      generateSpeciesTalents(speciesTalents, groupTalents, randomTalents, getSelectRandomTest(0), getRollDiceTest(20));
    }).toThrow("invalid species talents object");
  });

  test("speciesTalents has duplicated multi talents", () => {
    const speciesTalents = ["id1", "id2", "id3", "id3,id4", "id4,id5"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [] as RandomTalents;

    expect(() => {
      generateSpeciesTalents(speciesTalents, groupTalents, randomTalents, getSelectRandomTest(0), getRollDiceTest(20));
    }).toThrow("invalid species talents object");
  });

  test("speciesTalents has duplicated talents between multi and single", () => {
    const speciesTalents = ["id1", "id2", "id3", "id3,id4", "id5,id6"] as SpeciesTalents;
    const groupTalents: EntityGroupMap = {};
    const randomTalents = [] as RandomTalents;

    expect(() => {
      generateSpeciesTalents(speciesTalents, groupTalents, randomTalents, getSelectRandomTest(0), getRollDiceTest(20));
    }).toThrow("invalid species talents object");
  });

  test("speciesTalents has duplicated talents differing only in whitespace", () => {
    const speciesTalents: SpeciesTalents = [" id1 ", "id1"];
    const groupTalents: EntityGroupMap = {};
    const randomTalents: RandomTalents = [];

    expect(() => {
      generateSpeciesTalents(speciesTalents, groupTalents, randomTalents, getSelectRandomTest(0), getRollDiceTest(20));
    }).toThrow("invalid species talents object");
  });
});

describe("generateSpeciesTalents never loses a talent the species gets by name", () => {
  const randomTalents: RandomTalents = [
    { id: "luck", minRoll: 1, maxRoll: 26 },
    { id: "savvy", minRoll: 26, maxRoll: 51 },
    { id: "acute_sense", minRoll: 51, maxRoll: 76 },
    { id: "hardy", minRoll: 76, maxRoll: 101 },
  ];
  const groupTalents: EntityGroupMap = { acute_sense: ["acute_sight", "acute_taste"] };

  test("a random pick skips a named talent listed after it", () => {
    // Roll 10 lands on Luck, which the species gets by name, so the random pick rolls again and gets Savvy.
    const result = generateSpeciesTalents(
      ["random", "luck", "doomed"],
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(10),
    );
    expect(result).toEqual({ luck: 1, doomed: 1, savvy: 1 });
  });

  test("a group pick skips a named talent listed after it", () => {
    const result = generateSpeciesTalents(
      ["acute_sense", "acute_sight", "doomed"],
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(10),
    );
    expect(result).toEqual({ acute_sight: 1, doomed: 1, acute_taste: 1 });
  });

  test("a random pick that lands on a group skips a named talent listed after it", () => {
    // Roll 60 lands on the Acute Sense group; Sight is named, so the group gives Taste.
    const result = generateSpeciesTalents(
      ["random", "acute_sight", "doomed"],
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(60),
    );
    expect(result).toEqual({ acute_sight: 1, doomed: 1, acute_taste: 1 });
  });

  test("a random pick skips a talent chosen from a later choice", () => {
    // The "savvy,suave" choice picks Savvy, so the random roll that lands on Savvy rolls again.
    const result = generateSpeciesTalents(
      ["random", "savvy,suave"],
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(30),
    );
    expect(result).toEqual({ savvy: 1, acute_sight: 1 });
  });

  test("two random picks never land on the same group row", () => {
    // Roll 60 lands on the Acute Sense group both times; the second roll may not use the group again and gets Hardy.
    const result = generateSpeciesTalents(
      ["random", "random"],
      groupTalents,
      randomTalents,
      getSelectRandomTest(0),
      getRollDiceTest(60),
    );
    expect(result).toEqual({ acute_sight: 1, hardy: 1 });
  });

  test("always gives one talent per species entry, whatever the order", () => {
    for (let i = 0; i < 200; ++i) {
      const result = generateSpeciesTalents(
        ["random", "random", "luck", "doomed"],
        groupTalents,
        randomTalents,
        selectRandom,
        rollDice,
      );
      expect(Object.keys(result).length).toBe(4);
      expect(result.luck).toBe(1);
    }
  });
});

describe("speciesTalentEntries", () => {
  test("splits choices into options", () => {
    expect(speciesTalentEntries(["doomed", "savvy, suave", "random"])).toEqual([
      { options: ["doomed"] },
      { options: ["savvy", "suave"] },
      { options: ["random"] },
    ]);
  });
});

describe("rollRandomTalent", () => {
  const randomTalents: RandomTalents = [
    { id: "luck", minRoll: 1, maxRoll: 26 },
    { id: "savvy", minRoll: 26, maxRoll: 51 },
    { id: "acute_sense", minRoll: 51, maxRoll: 101 },
  ];
  const groupTalents: EntityGroupMap = { acute_sense: ["acute_sight", "acute_taste"] };

  test("gives the rolled talent", () => {
    expect(rollRandomTalent(randomTalents, [], [], groupTalents, getRollDiceTest(30))).toBe("savvy");
  });

  test("rolls again on a talent already taken", () => {
    // Without Luck the table is Savvy 25 and Acute Sense 50: 30 lands on Acute Sense.
    expect(
      rollRandomTalent(randomTalents, ["luck"], [], groupTalents, getRollDiceTest(30), getSelectRandomTest(1)),
    ).toBe("acute_taste");
  });

  test("a group gives a member not taken", () => {
    expect(rollRandomTalent(randomTalents, ["acute_sight"], [], groupTalents, getRollDiceTest(80))).toBe("acute_taste");
  });

  test("a group row an earlier roll landed on is not rolled again", () => {
    // The group row comes first: 10 lands on it while it is in the table, on Luck once it is left out.
    const groupFirst: RandomTalents = [
      { id: "acute_sense", minRoll: 1, maxRoll: 51 },
      { id: "luck", minRoll: 51, maxRoll: 76 },
      { id: "savvy", minRoll: 76, maxRoll: 101 },
    ];
    expect(rollRandomTalent(groupFirst, ["acute_sight"], [], groupTalents, getRollDiceTest(10))).toBe("acute_taste");
    expect(rollRandomTalent(groupFirst, ["acute_sight"], ["acute_sight"], groupTalents, getRollDiceTest(10))).toBe(
      "luck",
    );
  });

  test("rollRandomTalentRow gives the row, a group included, and skips a group an earlier roll gave", () => {
    expect(rollRandomTalentRow(randomTalents, [], [], groupTalents, getRollDiceTest(80))).toBe("acute_sense");
    // With Acute Sense rolled before, the table is Luck 25 and Savvy 25: 30 lands on Savvy.
    expect(rollRandomTalentRow(randomTalents, [], ["acute_sense"], groupTalents, getRollDiceTest(30))).toBe("savvy");
  });

  test("gives null when the whole table is taken", () => {
    const taken = ["luck", "savvy", "acute_sight", "acute_taste"];
    expect(rollRandomTalent(randomTalents, taken, [], groupTalents, getRollDiceTest(30))).toBeNull();
  });
});

const baseAtts = { WS: 10, BS: 10, S: 10, T: 10, I: 0, Ag: 15, Dex: 0, Int: 0, WP: 0, Fel: 0 };

const advances = { WS: 10, BS: 10, S: 10, T: 10, I: 10, Ag: 10, Dex: 10, Int: 10, WP: 10, Fel: 10 };

const listOfWhTalents: Talent[] = [
  new Talent({
    id: "id0",
    modifiers: new CharacterModifiers({
      attributes: { WS: 10, BS: 0, S: 0, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 },
    }),
    maxRank: 0,
    group: new Set(["id3", "id4"]),
    attribute: AttributeName.WS,
  }),
  new Talent({
    id: "id1",
    modifiers: new CharacterModifiers({
      attributes: { WS: 0, BS: 20, S: 0, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 },
    }),
    maxRank: 1,
    group: new Set(["id3"]),
    attribute: AttributeName.S,
  }),
  new Talent({
    id: "id2",
    modifiers: new CharacterModifiers({
      attributes: { WS: 0, BS: 0, S: 30, T: 0, I: 0, Ag: 0, Dex: 0, Int: 0, WP: 0, Fel: 0 },
    }),
    maxRank: 2,
    attribute: AttributeName.Ag,
  }),
  new Talent({
    id: "id3",
    attribute: AttributeName.None,
    isGroup: true,
  }),
  new Talent({
    id: "id4",
    attribute: AttributeName.Various,
    isGroup: true,
  }),
];

describe("calculateMaxTalentRanks", () => {
  test("with 0 selected talents", () => {
    expect(calculateMaxTalentRanks({}, listOfWhTalents, baseAtts, advances)).toEqual({
      id0: 2, // expected = 0 + WS(20)/10
      id1: 3, // expected = 1 + S(20)/10
      id2: 4, // expected = 2 + Ag(25)/10
      id3: 0, // expected = 0 + None
      id4: 0, // expected = 0 + None
    });
  });

  test("with 2 selected talents", () => {
    expect(calculateMaxTalentRanks({ id1: 1, id2: 2 }, listOfWhTalents, baseAtts, advances)).toEqual({
      id0: 2, // expected = 0 + WS(20)/10
      id1: 9, // expected = 1 + S(80)/10
      id2: 4, // expected = 2 + Ag(25)/10
      id3: 0, // expected = 0 + None
      id4: 0, // expected = 0 + None
    });
  });

  test("with selected talent not among whTalents", () => {
    expect(calculateMaxTalentRanks({ otherId: 1 }, listOfWhTalents, baseAtts, advances)).toEqual({
      id0: 2, // expected = 0 + WS(20)/10
      id1: 3, // expected = 1 + S(20)/10
      id2: 4, // expected = 2 + Ag(25)/10
      id3: 0, // expected = 0 + None
      id4: 0, // expected = 0 + None
    });
  });
});

describe("resolveAvailableTalents", () => {
  const talentGroups = {
    groupId1: ["id0"],
    groupId2: ["id0", "id1", "id2"],
  };

  test("when talents list is empty", () => {
    expect(resolveAvailableTalents([], talentGroups, getSelectRandomTest(0))).toEqual([]);
  });

  test("when talents list does not contain group", () => {
    const availTalents = resolveAvailableTalents(["id1", "id2", "id0"], talentGroups, getSelectRandomTest(1));
    expect(availTalents.sort()).toEqual(["id0", "id1", "id2"]);
  });

  test("when talents list contains a group talent", () => {
    const availTalents = resolveAvailableTalents(["groupId2"], talentGroups, getSelectRandomTest(1));
    expect(availTalents).toEqual(["id1"]);
  });

  test("when talents list contains repetitions", () => {
    const availTalents = resolveAvailableTalents(["id1", "id1", "id0"], talentGroups, getSelectRandomTest(1));
    expect(availTalents.sort()).toEqual(["id0", "id1"]);
  });

  test("when talents list contains repetitions in group", () => {
    const availTalents = resolveAvailableTalents(["id1", "groupId2", "id0"], talentGroups, getSelectRandomTest(1));
    expect(availTalents.sort()).toEqual(["id0", "id1"]);
  });
});

describe("populateSpeciesTalents", () => {
  const dummyGenProps: GenerationProps = {
    careerTable: {},
    starSigns: [],
    classItems: {
      0: {
        equipped: { item1: "1", item2: "2" },
        carried: { item3: "1d10" },
      },
    },
    randomTalents: [
      { id: "rand1", minRoll: 1, maxRoll: 50 },
      { id: "rand2", minRoll: 50, maxRoll: 101 },
    ],
    speciesTalents: {
      [SpeciesWithRegion.HumanReikland]: ["talent1", "talent2"],
    },
    speciesSkills: {
      [SpeciesWithRegion.HumanReikland]: ["skill1", "skill2", "skill3", "skill4", "skill5", "skill6"],
    },
  };

  test("populateSpeciesTalents populates talents on character when species is supported", () => {
    const char = new Character({ species: SpeciesWithRegion.HumanReikland });
    const talents = [new Talent({ id: "talent1", name: "Talent 1" }), new Talent({ id: "talent2", name: "Talent 2" })];

    populateSpeciesTalents(char, talents, dummyGenProps);
    expect(char.talents).toEqual({ talent1: 1, talent2: 1 });
  });

  test("populateSpeciesTalents does not modify character talents when species is not supported", () => {
    const char = new Character({ species: SpeciesWithRegion.None });
    populateSpeciesTalents(char, [], dummyGenProps);
    expect(char.talents).toEqual({});
  });
});

describe("career talent options", () => {
  test("careerTalentOptions lists group members and leaves out talents at their maximum rank", () => {
    const maxRanks = { t1: 1, t2: 2, etiquetteNobles: 1, etiquetteGuilds: 1 };
    const groups = { etiquette: ["etiquetteNobles", "etiquetteGuilds"] };
    expect(careerTalentOptions(["t1", "t2", "etiquette", "unknown"], groups, { t1: 1, t2: 1 }, maxRanks)).toEqual([
      "t2",
      "etiquetteNobles",
      "etiquetteGuilds",
    ]);
  });
});

describe("guided talents", () => {
  const talentList = ["doomed", "savvy", "suave", "sightA", "sightB", "luck", "t1a", "t1b"].map(
    (id) => new Talent({ id, name: id, maxRank: 1 }),
  );
  const context: TalentsContext = {
    speciesTalents: ["doomed", "savvy,suave", "sense", "random"],
    randomTalents: [
      { id: "luck", minRoll: 1, maxRoll: 51 },
      { id: "savvy", minRoll: 51, maxRoll: 101 },
    ],
    level1Talents: ["t1a", "t1b", "doomed"],
    talentGroupMap: { sense: ["sightA", "sightB"] },
    talentList,
    attributes: zeroAttributes(),
  };
  const settled: GuidedTalents = {
    options: { 1: "suave" },
    members: { 2: "sightB" },
    randomRolls: ["luck"],
    career: "t1a",
  };

  test("rows settle each entry: fixed, chosen, a group's member, a roll", () => {
    const rows = speciesTalentRows(settled, context);
    expect(rows.map((x) => [x.kind, x.talent])).toEqual([
      ["talent", "doomed"],
      ["talent", "suave"],
      ["group", "sightB"],
      ["random", "luck"],
    ]);
    expect(guidedTalentsValid(settled, context)).toBe(true);
  });

  test("Random Talents are rolled once the other entries are settled, re-rolling talents already taken", () => {
    const open = { ...settled, options: {}, randomRolls: [] };
    expect(canRollRandomTalents(speciesTalentRows(open, context))).toBe(false);
    const ready = { ...settled, options: { 1: "savvy" }, randomRolls: [] };
    expect(canRollRandomTalents(speciesTalentRows(ready, context))).toBe(true);
    // The character already has Savvy, so the roll is on the rest of the table: Luck.
    expect(rollGuidedRandomTalent(ready, context, 0, getRollDiceTest(30)).randomRolls).toEqual(["luck"]);
  });

  test("a roll that clashes with a later choice shows as not rolled", () => {
    const clash = { ...settled, options: { 1: "savvy" }, randomRolls: ["savvy"] };
    const rows = speciesTalentRows(clash, context);
    expect(rows[3].talent).toBeNull();
    expect(guidedTalentsValid(clash, context)).toBe(false);
  });

  test("a roll on a group row leaves the specialisation to the player, and the group can't be rolled again", () => {
    const withArtistic: TalentsContext = {
      ...context,
      speciesTalents: ["doomed", "random", "random"],
      randomTalents: [
        { id: "artistic", minRoll: 1, maxRoll: 51 },
        { id: "luck", minRoll: 51, maxRoll: 101 },
      ],
      talentGroupMap: { ...context.talentGroupMap, artistic: ["painting", "writing"] },
    };
    const start: GuidedTalents = { options: {}, members: {}, randomRolls: [], career: "t1a" };
    const first = rollGuidedRandomTalent(start, withArtistic, 0, getRollDiceTest(10));
    expect(first.randomRolls).toEqual(["artistic"]);
    const rows = speciesTalentRows(first, withArtistic);
    expect([rows[1].group, rows[1].talent]).toEqual(["artistic", null]);
    expect(speciesGroupMembers(rows[1], rows, withArtistic)).toEqual(["painting", "writing"]);
    // Even before the member is picked, the second roll can't land on Artistic: only Luck is left.
    const second = rollGuidedRandomTalent(first, withArtistic, 1, getRollDiceTest(10));
    expect(second.randomRolls).toEqual(["artistic", "luck"]);
    const picked = { ...second, members: { 1: "writing" } };
    expect(guidedSpeciesTalents(speciesTalentRows(picked, withArtistic))).toEqual(["doomed", "writing", "luck"]);
    expect(fitGuidedTalents(picked, withArtistic).members).toEqual({ 1: "writing" });
  });

  test("the career talent is one still under its maximum rank", () => {
    expect(careerTalentChoices(settled, context)).toEqual(["t1a", "t1b"]);
    expect(guidedTalentsValid({ ...settled, career: "doomed" }, context)).toBe(false);
  });

  test("fitting drops what no longer fits and keeps the rolls", () => {
    const other = { ...context, speciesTalents: ["doomed", "random"], level1Talents: ["t1b"] };
    expect(fitGuidedTalents(settled, other)).toEqual({
      options: {},
      members: {},
      randomRolls: ["luck"],
      career: null,
    });
  });
});
