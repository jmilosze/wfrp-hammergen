// Career skills shared by both editions: concrete picks for group skills in a career, at random or in guided creation.
import { PerGenerationLevel } from "@/services/wh/content/career.ts";
import { SelectRandomFn } from "@/utils/random.ts";
import { availableMembers, EntityGroupMap, GroupPicker } from "./groups.ts";

function chooseSkillsForLevel(careerSkills: string[], groupPicker: GroupPicker, allSelectedSkills: string[]): string[] {
  const levelSkills = new Set<string>();
  for (const skill of careerSkills) {
    if (groupPicker.isGroup(skill)) {
      const pickedSkill = groupPicker.pick(skill, allSelectedSkills);
      if (pickedSkill !== null) {
        levelSkills.add(pickedSkill);
        allSelectedSkills.push(pickedSkill);
      }
    } else {
      levelSkills.add(skill);
      allSelectedSkills.push(skill);
    }
  }
  return [...levelSkills];
}

/**
 * Career skill lists often contain generic group placeholders like 'Melee (Any)' or 'Trade (Any)'.
 * This function picks a concrete specialization (e.g. 'Melee (Basic)') for each placeholder,
 * never choosing a skill that is already a career skill, whether it was listed explicitly or picked
 * for an earlier placeholder, in the same or an earlier career level.
 * Species skills are deliberately not excluded: they can't be advanced after character creation unless
 * they are also career skills, so a placeholder may pick a skill the character only has from its species.
 */
export function chooseConcreteCareerSkills(
  careerSkillsByLevel: PerGenerationLevel<string[]>,
  skillGroupMap: EntityGroupMap,
  selectRandomFn: SelectRandomFn,
): PerGenerationLevel<string[]> {
  const groupPicker = new GroupPicker(skillGroupMap, selectRandomFn);
  const allSelectedSkills: string[] = [];

  return [
    chooseSkillsForLevel(careerSkillsByLevel[0], groupPicker, allSelectedSkills),
    chooseSkillsForLevel(careerSkillsByLevel[1], groupPicker, allSelectedSkills),
    chooseSkillsForLevel(careerSkillsByLevel[2], groupPicker, allSelectedSkills),
    chooseSkillsForLevel(careerSkillsByLevel[3], groupPicker, allSelectedSkills),
  ];
}

// The level 1 career skills of guided creation and the skill groups.
export interface CareerSkillsContext {
  level1Skills: string[];
  skillGroupMap: EntityGroupMap;
}

// The level 1 career skills with their groups settled (specialisations: the pick of each group skill); a group without
// a specialisation yet is left out.
export function concreteCareerSkills(specialisations: Record<string, string>, context: CareerSkillsContext): string[] {
  return [
    ...new Set(
      context.level1Skills
        .map((id) => (id in context.skillGroupMap ? (specialisations[id] ?? "") : id))
        .filter((id) => id !== ""),
    ),
  ];
}

// The specialisations a career group skill can take: not a skill the career lists itself, nor one another group took
// (as the generator settles them).
export function careerGroupMembers(
  specialisations: Record<string, string>,
  context: CareerSkillsContext,
  group: string,
): string[] {
  const listed = context.level1Skills.filter((id) => !(id in context.skillGroupMap));
  const taken = Object.entries(specialisations)
    .filter(([other]) => other !== group)
    .map(([, pick]) => pick);
  return availableMembers(context.skillGroupMap, group, [...listed, ...taken]);
}

// The specialisations that still fit: each of a level 1 career group skill, and open to it.
export function fitSpecialisations(
  specialisations: Record<string, string>,
  context: CareerSkillsContext,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(specialisations).filter(
      ([group, pick]) =>
        context.level1Skills.includes(group) &&
        group in context.skillGroupMap &&
        careerGroupMembers(specialisations, context, group).includes(pick),
    ),
  );
}

// Whether every level 1 career group skill has a specialisation.
export function specialisationsSettled(specialisations: Record<string, string>, context: CareerSkillsContext): boolean {
  return context.level1Skills.every((id) => !(id in context.skillGroupMap) || id in specialisations);
}
