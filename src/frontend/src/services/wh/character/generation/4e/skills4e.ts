// 4e skills: species skills (3 × +3, 3 × +5) and career skill advances by level, at random and in guided creation.
import { selectRandom, SelectRandomFn } from "@/utils/random.ts";
import { EntityGroupMap, GroupPicker, resolveEntityGroups } from "@/services/wh/character/generation/shared/groups.ts";
import { GenerationLevel, PerGenerationLevel } from "@/services/wh/content/career.ts";
import { skillCost4e } from "./experience4e.ts";
import { Character } from "@/services/wh/character/character.ts";
import { Skill } from "@/services/wh/content/skill.ts";
import { GenerationProps } from "@/services/wh/character/generation/shared/generationProps.ts";
import { fillUpIdNumberRecord } from "@/utils/idNumber.ts";
import { isEqualEntity } from "@/utils/equal.ts";
import {
  CareerSkillsContext,
  concreteCareerSkills,
  fitSpecialisations,
  specialisationsSettled,
} from "@/services/wh/character/generation/shared/skills.ts";

// Species skills (p. 35): 3 skills at 3 Advances and 3 at 5.
export const SPECIES_SKILL_PACKAGES_4E = [
  { count: 3, advances: 3 },
  { count: 3, advances: 5 },
] as const;

const SPECIES_SKILL_COUNT = SPECIES_SKILL_PACKAGES_4E.reduce((sum, pkg) => sum + pkg.count, 0);

/**
 * Turns a picked species skill into a concrete skill that the character does not have yet, or null if there is none.
 * A group (e.g. Language (Any)) never resolves to a skill the species lists by name or to one already generated,
 * so a named skill and a group can't land on the same skill.
 */
function resolveNewConcreteSkill(
  pickedSkill: string,
  groupPicker: GroupPicker,
  namedSkills: string[],
  generatedSkills: Record<string, number>,
): string | null {
  if (groupPicker.isGroup(pickedSkill)) {
    return groupPicker.pick(pickedSkill, [...namedSkills, ...Object.keys(generatedSkills)]);
  }
  return pickedSkill;
}

/**
 * Generates species skills by selecting 3 skills at +3 advances and 3 skills at +5 advances, all different.
 * Grouped skills (e.g. Language (Any)) are resolved to a concrete sub-skill.
 * Throws if the species skill list can't provide 6 different skills.
 */
export function generateSpeciesSkills4e(
  speciesSkills: string[] | undefined,
  skillGroupMap: EntityGroupMap,
  selectRandomFn: SelectRandomFn = selectRandom,
): Record<string, number> {
  if (speciesSkills === undefined) {
    return {};
  }

  const groupPicker = new GroupPicker(skillGroupMap, selectRandomFn);
  let candidatePool = [...new Set(speciesSkills)];
  const namedSkills = candidatePool.filter((skill) => !groupPicker.isGroup(skill));
  const generatedSkills: Record<string, number> = {};

  for (const pkg of SPECIES_SKILL_PACKAGES_4E) {
    for (let i = 0; i < pkg.count; ++i) {
      let concreteSkill: string | null = null;
      while (concreteSkill === null) {
        if (candidatePool.length === 0) {
          throw new Error(
            `species skills must provide ${SPECIES_SKILL_COUNT} different skills, got: ${speciesSkills.join(", ")}`,
          );
        }
        const pickedSkill = selectRandomFn(candidatePool);
        candidatePool = candidatePool.filter((skill) => skill !== pickedSkill);
        concreteSkill = resolveNewConcreteSkill(pickedSkill, groupPicker, namedSkills, generatedSkills);
      }
      generatedSkills[concreteSkill] = pkg.advances;
    }
  }

  return generatedSkills;
}

// Career skills (p. 35): 40 Advances over the level 1 career skills, at most 10 per skill.
export const CREATION_CAREER_SKILL_ADVANCES_4E = 40;

export const CREATION_MAX_SKILL_ADVANCES_4E = 10;

const REQUIRED_PREREQUISITE_SKILLS = 8;

const ADVANCES_PER_LEVEL = 5;

const HIGHER_LEVELS = [2, 3, 4] as const;

const LEVEL_ADVANCE_BUDGETS: Record<(typeof HIGHER_LEVELS)[number], number> = {
  2: 30,
  3: 20,
  4: 10,
};

// What the higher career levels build on: the level 1 character's skills and the career's skills by level, groups
// settled.
export interface AdvanceSkillsContext4e {
  startingSkills: Record<string, number>;
  careerSkillsByLevel: PerGenerationLevel<string[]>;
  level: GenerationLevel;
}

/**
 * Purchases a single advance in a skill, incrementing its rank by 1
 * and calculating the XP cost based on the pre-advance rank.
 */
export function purchaseSingleAdvance(skills: Record<string, number>, skillId: string): number {
  const currentRank = skills[skillId] ?? 0;
  const cost = skillCost4e(currentRank);
  skills[skillId] = currentRank + 1;
  return cost;
}

// randomCareerSkillAdvances4e spreads the 40 creation Advances over the level 1 career skills at random (number of
// Advances per skill).
export function randomCareerSkillAdvances4e(
  level1Skills: string[],
  selectRandomFn: SelectRandomFn = selectRandom,
): Record<string, number> {
  let availableSkills = [...new Set(level1Skills)];
  const advances: Record<string, number> = {};

  for (let adv = 0; adv < CREATION_CAREER_SKILL_ADVANCES_4E; ++adv) {
    if (availableSkills.length === 0) {
      break;
    }
    const skill = selectRandomFn(availableSkills);
    advances[skill] = (advances[skill] ?? 0) + 1;
    if (advances[skill] === CREATION_MAX_SKILL_ADVANCES_4E) {
      availableSkills = availableSkills.filter((s) => s !== skill);
    }
  }
  return advances;
}

/**
 * Ensures at least 8 career skills from previous levels have reached
 * the prerequisite threshold of (level - 1) * 5 advances, spending XP for each advance.
 *
 * The 8 skills are chosen at random rather than cheapest-first. This is deliberate: the generator
 * produces varied NPCs, so XP spent to reach a level differs between characters instead of always
 * being the minimum.
 */
function satisfyLevelPrerequisites(
  skills: Record<string, number>,
  eligibleCareerSkills: string[],
  targetAdvanceThreshold: number,
  selectRandomFn: SelectRandomFn,
): number {
  let availableSkills = [...new Set(eligibleCareerSkills)];
  let xpSpent = 0;

  for (let skillNo = 0; skillNo < REQUIRED_PREREQUISITE_SKILLS; ++skillNo) {
    if (availableSkills.length === 0) {
      break;
    }

    const skill = selectRandomFn(availableSkills);
    availableSkills = availableSkills.filter((s) => s !== skill);

    while ((skills[skill] ?? 0) < targetAdvanceThreshold) {
      xpSpent += purchaseSingleAdvance(skills, skill);
    }
  }

  return xpSpent;
}

/**
 * Distributes the level advance budget randomly among the newly unlocked skills of that level, spending XP.
 */
function allocateLevelAdvances(
  skills: Record<string, number>,
  levelSkills: string[],
  advanceBudget: number,
  selectRandomFn: SelectRandomFn,
): number {
  const availableSkills = [...new Set(levelSkills)];
  let xpSpent = 0;

  for (let adv = 0; adv < advanceBudget; ++adv) {
    if (availableSkills.length === 0) {
      break;
    }

    const skill = selectRandomFn(availableSkills);
    xpSpent += purchaseSingleAdvance(skills, skill);
  }

  return xpSpent;
}

// advanceCareerSkills4e buys the career skill Advances of levels 2 to the context's level on top of the level 1
// character's skills, and gives the skills and the XP spent.
export function advanceCareerSkills4e(
  context: AdvanceSkillsContext4e,
  selectRandomFn: SelectRandomFn = selectRandom,
): [Record<string, number>, number] {
  const skills: Record<string, number> = { ...context.startingSkills };
  let totalXpSpent = 0;
  let accumulatedCareerSkills = [...context.careerSkillsByLevel[0]];

  for (const level of HIGHER_LEVELS.filter((l) => l <= context.level)) {
    // To enter a level, 8 career skills of the levels below need (level - 1) * 5 Advances.
    const prerequisiteThreshold = (level - 1) * ADVANCES_PER_LEVEL;
    totalXpSpent += satisfyLevelPrerequisites(skills, accumulatedCareerSkills, prerequisiteThreshold, selectRandomFn);

    // The level's Advance budget (30, 20, 10) goes to its new skills.
    const newLevelSkills = context.careerSkillsByLevel[level - 1];
    accumulatedCareerSkills = accumulatedCareerSkills.concat(newLevelSkills);
    totalXpSpent += allocateLevelAdvances(skills, newLevelSkills, LEVEL_ADVANCE_BUDGETS[level], selectRandomFn);
  }

  return [skills, totalXpSpent];
}

// The skills step of guided creation.
export interface GuidedSkills4e {
  // The species skills taken, by entry of the species' list: the skill (the entry itself, or for a group the
  // specialisation picked, "" until one is) and its Advances.
  species: Record<string, { skill: string; advances: 3 | 5 }>;
  // The level 1 career group skills (e.g. Lore (Any)) with the specialisation picked.
  specialisations: Record<string, string>;
  // The 40 career skill Advances: number of Advances per level 1 career skill.
  advances: Record<string, number>;
}

export function newGuidedSkills4e(): GuidedSkills4e {
  return { species: {}, specialisations: {}, advances: {} };
}

// What the skills step works with: the species' skill list, the career's level 1 skills and the skill groups.
export interface SkillsContext4e extends CareerSkillsContext {
  speciesSkills: string[];
}

// How many species skills take each number of Advances: 3 of each, fewer when the species' list is shorter.
export function speciesSkillTargets4e(context: SkillsContext4e): Record<3 | 5, number> {
  const fives = Math.min(3, context.speciesSkills.length);
  return { 5: fives, 3: Math.min(3, context.speciesSkills.length - fives) };
}

// The species skills with their Advances; an unpicked specialisation is left out.
export function guidedSpeciesSkills4e(g: GuidedSkills4e): Record<string, number> {
  return Object.fromEntries(
    Object.values(g.species)
      .filter((x) => x.skill !== "")
      .map((x) => [x.skill, x.advances]),
  );
}

function speciesPickFits(entry: string, skill: string, context: SkillsContext4e): boolean {
  if (!context.speciesSkills.includes(entry)) {
    return false;
  }
  return entry in context.skillGroupMap
    ? skill === "" || context.skillGroupMap[entry].includes(skill)
    : skill === entry;
}

// fitGuidedSkills4e keeps the picks that still fit the species and the career: species picks from the species' list,
// specialisations of the career's group skills, and Advances on its skills, at most 10 each.
export function fitGuidedSkills4e(g: GuidedSkills4e, context: SkillsContext4e): GuidedSkills4e {
  const species = Object.fromEntries(
    Object.entries(g.species).filter(([entry, pick]) => speciesPickFits(entry, pick.skill, context)),
  );
  const specialisations = fitSpecialisations(g.specialisations, context);
  const careerSkills = concreteCareerSkills(specialisations, context);
  const advances: Record<string, number> = {};
  for (const [skill, count] of Object.entries(g.advances)) {
    const kept = Math.min(count, CREATION_MAX_SKILL_ADVANCES_4E);
    if (careerSkills.includes(skill) && kept > 0) {
      advances[skill] = kept;
    }
  }
  return { species, specialisations, advances };
}

// guidedSkillsValid4e tells whether the step is settled: 3 species skills at 5 Advances and 3 at 3, all different,
// every career group skill specialised, and the 40 career Advances spent (fewer when the career has too few skills).
export function guidedSkillsValid4e(g: GuidedSkills4e, context: SkillsContext4e): boolean {
  const picks = Object.values(g.species);
  const targets = speciesSkillTargets4e(context);
  const skills = picks.map((x) => x.skill);
  const room = concreteCareerSkills(g.specialisations, context).length * CREATION_MAX_SKILL_ADVANCES_4E;
  const advances = Object.values(g.advances).reduce((sum, x) => sum + x, 0);
  return (
    isEqualEntity(fitGuidedSkills4e(g, context), g) &&
    picks.filter((x) => x.advances === 5).length === targets[5] &&
    picks.filter((x) => x.advances === 3).length === targets[3] &&
    skills.every((x) => x !== "") &&
    new Set(skills).size === skills.length &&
    specialisationsSettled(g.specialisations, context) &&
    advances === Math.min(CREATION_CAREER_SKILL_ADVANCES_4E, room)
  );
}

export function populateSpeciesSkills4e(
  character: Character,
  listOfSkills: Skill[],
  generationProps: GenerationProps,
  selectRandomFn: SelectRandomFn = selectRandom,
): void {
  if (listOfSkills.length === 0) {
    return;
  }
  const skillGroupMap = resolveEntityGroups(listOfSkills);
  const generatedSkills = generateSpeciesSkills4e(
    generationProps.speciesSkills[character.species],
    skillGroupMap,
    selectRandomFn,
  );
  const newSkills = { ...character.skills };
  fillUpIdNumberRecord(newSkills, generatedSkills);
  character.skills = newSkills;
}
