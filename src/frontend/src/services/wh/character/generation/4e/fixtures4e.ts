import { ids } from "@/services/wh/character/generation/fixtures.ts";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { Skill } from "@/services/wh/content/skill.ts";
import { Talent } from "@/services/wh/content/talent.ts";
import { GenerationProps } from "@/services/wh/character/generation/shared/generationProps.ts";
import { GuidedContext4e } from "./guided4e.ts";
import { testStarSigns } from "@/services/wh/character/fixturesStarSigns.ts";

export const testSkills4e = [...ids("s", 1, 22), ...ids("sp", 1, 8)].map((id) => new Skill({ id, name: id }));

export const testTalents4e = ["t1a", "t1b", "t2a", "t2b", "t3a", "t3b", "t4a", "t4b", "doomed", "rand1", "rand2"].map(
  (id) => new Talent({ id, name: id, maxRank: 1 }),
);

export const genProps4e: GenerationProps = {
  careerTable: {},
  classItems: { 0: { equipped: { clothing: "1", "hood,mask": "1" }, carried: { match: "1d10" } } },
  randomTalents: [
    { id: "rand1", minRoll: 1, maxRoll: 50 },
    { id: "rand2", minRoll: 50, maxRoll: 101 },
  ],
  speciesTalents: { [SpeciesWithRegion.HumanReikland]: ["doomed", "random", "random"] },
  speciesSkills: { [SpeciesWithRegion.HumanReikland]: ids("sp", 1, 8) },
  starSigns: testStarSigns,
};

// A guided creation context with the test skills, talents and generation data; careers and items as given.
export function testGuidedContext4e(context: Partial<GuidedContext4e> = {}): GuidedContext4e {
  return {
    careers: [],
    skills: testSkills4e,
    talents: testTalents4e,
    items: [],
    generationProps: genProps4e,
    ...context,
  };
}
