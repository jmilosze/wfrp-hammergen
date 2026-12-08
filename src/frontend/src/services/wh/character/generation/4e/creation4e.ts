// 4e level 1 character creation (pp. 24–42): every choice and kept roll in one place, and the character built from
// them. Guided creation fills the choices step by step; the generator fills them at random.
import { NEW_ID } from "@/services/wh/core/entity.ts";
import { Character } from "@/services/wh/character/character.ts";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { Career } from "@/services/wh/content/career.ts";
import { defaultSource } from "@/services/wh/core/source.ts";
import { Attributes } from "@/services/wh/core/attributes.ts";
import { IdNumberValue, mergeEntries } from "@/utils/idNumberValue.ts";
import { generateStatusAndStanding } from "@/services/wh/character/generation/shared/status.ts";
import { fateResilience4e } from "./fate4e.ts";
import { addStarSignTalent, StarSignChoice } from "@/services/wh/character/starSign.ts";

// The choices and kept rolls of 4e level 1 creation.
export interface CreationChoices4e {
  species: SpeciesWithRegion;
  career: Career;
  name: string;
  description: string;
  notes: string;
  // The 2d10 results as assigned to the characteristics (or the point spread).
  attributeRolls: Attributes;
  // The 5 Advances over the level 1 career characteristics.
  attributeAdvances: Attributes;
  // The species' Extra Points put on Fate; the rest go to Resilience.
  extraFate: number;
  // The species skills with their Advances (3 at 5, 3 at 3).
  speciesSkills: Record<string, number>;
  // The 40 career skill Advances: number of Advances per level 1 career skill.
  careerSkillAdvances: Record<string, number>;
  // The species talents with "A or B" choices, groups and Random Talents settled.
  speciesTalents: string[];
  // A rank of a level 1 career talent; null only when the career has none left to take.
  careerTalent: string | null;
  // The optional star sign (Archives of the Empire II, p. 39), after the characteristics.
  starSign: StarSignChoice;
  // Rolled: the class trappings and the career trappings.
  classTrappings: IdNumberValue[];
  careerTrappings: { carried: IdNumberValue[]; stored: IdNumberValue[] };
  // Rolled: starting wealth plus the career money, [brass, silver, gold].
  coins: [number, number, number];
  // The bonus XP for keeping random results, unspent.
  bonusXp: number;
}

export function buildCharacter4e(choices: CreationChoices4e): Character {
  const { fate, resilience } = fateResilience4e(choices.species, choices.extraFate);
  const { status, standing } = generateStatusAndStanding(choices.career, 1);
  const talents: Record<string, number> = {};
  for (const talent of choices.speciesTalents) {
    talents[talent] = 1;
  }
  if (choices.careerTalent !== null) {
    talents[choices.careerTalent] = (talents[choices.careerTalent] ?? 0) + 1;
  }
  addStarSignTalent(talents, choices.starSign);
  const skills = { ...choices.speciesSkills };
  for (const [skill, count] of Object.entries(choices.careerSkillAdvances)) {
    skills[skill] = (skills[skill] ?? 0) + count;
  }

  return new Character({
    id: NEW_ID,
    edition: "4e",
    source: defaultSource(),
    name: choices.name,
    species: choices.species,
    career: { id: choices.career.id, number: 1 },
    description: choices.description,
    notes: choices.notes,
    fate: fate,
    fortune: fate,
    resilience: resilience,
    resolve: resilience,
    status: status,
    standing: standing,
    brass: choices.coins[0],
    silver: choices.coins[1],
    gold: choices.coins[2],
    attributeRolls: choices.attributeRolls,
    attributeAdvances: choices.attributeAdvances,
    starSign: choices.starSign.starSign,
    carriedItems: mergeEntries([...choices.classTrappings, ...choices.careerTrappings.carried]),
    storedItems: choices.careerTrappings.stored,
    skills: skills,
    talents: talents,
    currentExp: choices.bonusXp,
  });
}
