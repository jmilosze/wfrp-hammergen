// 4e guided creation: its steps, a creation in progress, when each step is done, and the check after a change. The
// rules of each step are in its topic file (skills4e.ts, characteristics4e.ts…) or shared with 5e; a finished creation
// becomes a CreationChoices4e.
import {
  Career,
  getCareerAttributesByLevel,
  getCareerSkillsByLevel,
  getCareerTalentsByLevel,
} from "@/services/wh/content/career.ts";
import { Skill } from "@/services/wh/content/skill.ts";
import { Talent } from "@/services/wh/content/talent.ts";
import { Item } from "@/services/wh/content/item.ts";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { Attributes, sumAttributes, zeroAttributes } from "@/services/wh/core/attributes.ts";
import { Character } from "@/services/wh/character/character.ts";
import { isEqualEntity } from "@/utils/equal.ts";
import { GenerationProps } from "@/services/wh/character/generation/shared/generationProps.ts";
import { resolveEntityGroups } from "@/services/wh/character/generation/shared/groups.ts";
import { getSpeciesAttributes4e } from "@/services/wh/character/rules/rules4e.ts";
import { pickedSpecies, SpeciesPick, SpeciesRoll } from "@/services/wh/character/generation/shared/species.ts";
import {
  canKeepCareerRoll,
  CareerPick,
  CareerRoll,
  pickedCareer,
} from "@/services/wh/character/generation/shared/career.ts";
import { characteristicRolls } from "@/services/wh/character/generation/shared/characteristics.ts";
import {
  fitGuidedTalents,
  GuidedTalents,
  guidedTalentsValid,
  guidedSpeciesTalents,
  newGuidedTalents,
  speciesTalentRows,
  TalentsContext,
} from "@/services/wh/character/generation/shared/talents.ts";
import {
  classTrappingEntries,
  fitGuidedTrappings,
  GuidedTrappings,
  guidedTrappings,
  newGuidedTrappings,
  TrappingsContext,
} from "@/services/wh/character/generation/shared/trappings.ts";
import { CreationChoices4e } from "./creation4e.ts";
import {
  advancesFit4e,
  GuidedAttributes4e,
  guidedAttributesValid4e,
  newGuidedAttributes4e,
} from "./characteristics4e.ts";
import {
  fitGuidedSkills4e,
  GuidedSkills4e,
  guidedSkillsValid4e,
  guidedSpeciesSkills4e,
  newGuidedSkills4e,
  SkillsContext4e,
} from "./skills4e.ts";
import { detailsNotes4e, GuidedDetails4e, guidedDetailsValid4e, newGuidedDetails4e } from "./details4e.ts";
import { fateResilience4e, speciesFateResilience4e } from "./fate4e.ts";
import { careerBonusXp4e, CHARACTERISTICS_BONUS_XP_4E, speciesBonusXp4e } from "./experience4e.ts";
import { generateCoins4e } from "./wealth4e.ts";
import {
  addStarSignTalent,
  GuidedStarSign,
  guidedStarSignChoice,
  guidedStarSignKept,
  newGuidedStarSign,
  STAR_SIGN_BONUS_XP_4E,
  StarSignChoice,
} from "@/services/wh/character/starSign.ts";

export type GuidedStep4e =
  "species" | "career" | "attributes" | "starSign" | "skills" | "talents" | "trappings" | "details" | "summary";

// The book's steps (pp. 24–42), with the optional star sign after the characteristics (Archives of the Empire II,
// p. 39), its step 4 split into skills and talents, and its steps 6–8 (detail, party, bringing the character to life)
// in one.
export const GUIDED_STEPS_4E: { id: GuidedStep4e; title: string }[] = [
  { id: "species", title: "Species" },
  { id: "career", title: "Class and career" },
  { id: "attributes", title: "Attributes" },
  { id: "starSign", title: "Star sign" },
  { id: "skills", title: "Skills" },
  { id: "talents", title: "Talents" },
  { id: "trappings", title: "Trappings and wealth" },
  { id: "details", title: "Details" },
  { id: "summary", title: "Summary" },
];

// The 4e content guided creation works with.
export interface GuidedContext4e {
  careers: Career[];
  skills: Skill[];
  talents: Talent[];
  items: Item[];
  generationProps: GenerationProps;
}

// A creation in progress. Rolls are kept until Start over, so going back never gives a new first roll.
export interface GuidedState4e {
  step: GuidedStep4e;
  // Steps whose choice an earlier change cleared, until the player opens them.
  attention: GuidedStep4e[];
  speciesRolls: SpeciesRoll[];
  species: SpeciesPick | null;
  careerRolls: CareerRoll[];
  career: CareerPick | null;
  attributes: GuidedAttributes4e;
  starSign: GuidedStarSign;
  skills: GuidedSkills4e;
  talents: GuidedTalents;
  trappings: GuidedTrappings;
  details: GuidedDetails4e;
}

export function newGuidedState4e(): GuidedState4e {
  return {
    step: "species",
    attention: [],
    speciesRolls: [],
    species: null,
    careerRolls: [],
    career: null,
    attributes: newGuidedAttributes4e(),
    starSign: newGuidedStarSign(),
    skills: newGuidedSkills4e(),
    talents: newGuidedTalents(),
    trappings: newGuidedTrappings(),
    details: newGuidedDetails4e(),
  };
}

export function guidedSpecies4e(state: GuidedState4e): SpeciesWithRegion | null {
  return state.species === null ? null : pickedSpecies(state.speciesRolls, state.species);
}

// The career taken, from the careers the wizard offers; null when none is taken.
export function guidedCareer4e(state: GuidedState4e, context: GuidedContext4e): Career | null {
  if (state.career === null) {
    return null;
  }
  const id = pickedCareer(state.careerRolls, state.career);
  return context.careers.find((x) => x.id === id) ?? null;
}

// The level 1 career characteristics; none before a career is taken.
export function guidedLevel1Attributes4e(state: GuidedState4e, context: GuidedContext4e) {
  const career = guidedCareer4e(state, context);
  return career === null ? [] : getCareerAttributesByLevel(career)[0];
}

// The characteristics so far (rolls, species and Advances); null until the species and the method are settled.
export function guidedAttributes4e(state: GuidedState4e): Attributes | null {
  const species = guidedSpecies4e(state);
  const rolls = characteristicRolls(state.attributes);
  return species === null || rolls === null
    ? null
    : sumAttributes(getSpeciesAttributes4e(species), rolls, state.attributes.advances);
}

// The species' Extra Points; none before the species is settled.
export function guidedExtraPoints4e(state: GuidedState4e): number {
  const species = guidedSpecies4e(state);
  return species === null ? 0 : speciesFateResilience4e(species).extra;
}

// What the skills step works with; the lists are empty while the species or the career is missing.
export function guidedSkillsContext4e(state: GuidedState4e, context: GuidedContext4e): SkillsContext4e {
  const species = guidedSpecies4e(state);
  const career = guidedCareer4e(state, context);
  return {
    speciesSkills: species === null ? [] : (context.generationProps.speciesSkills[species] ?? []),
    level1Skills: career === null ? [] : getCareerSkillsByLevel(career)[0],
    skillGroupMap: resolveEntityGroups(context.skills),
  };
}

// What the talents step works with; the lists are empty while the species or the career is missing.
export function guidedTalentsContext4e(state: GuidedState4e, context: GuidedContext4e): TalentsContext {
  const species = guidedSpecies4e(state);
  const career = guidedCareer4e(state, context);
  return {
    speciesTalents: species === null ? [] : (context.generationProps.speciesTalents[species] ?? []),
    randomTalents: context.generationProps.randomTalents,
    level1Talents: career === null ? [] : getCareerTalentsByLevel(career)[0],
    talentGroupMap: resolveEntityGroups(context.talents),
    talentList: context.talents,
    attributes: guidedAttributes4e(state),
  };
}

// What the trappings step works with; 4e has no level 2 trappings for the career roll.
export function guidedTrappingsContext4e(state: GuidedState4e, context: GuidedContext4e): TrappingsContext {
  const career = guidedCareer4e(state, context);
  return {
    career: career,
    classEntries: career === null ? [] : classTrappingEntries(career, context.generationProps),
    items: context.items,
    bonusTrappings: 0,
    rollWealth: generateCoins4e,
  };
}

// The bonus XP earned so far for keeping random results: the species, the career, the characteristics and the star
// sign.
export function guidedBonusXp4e(state: GuidedState4e): {
  species: number;
  career: number;
  attributes: number;
  starSign: number;
} {
  return {
    species: state.species === null ? 0 : speciesBonusXp4e(state.speciesRolls, state.species),
    career: state.career === null ? 0 : careerBonusXp4e(state.careerRolls, state.career),
    attributes: state.attributes.method === null ? 0 : CHARACTERISTICS_BONUS_XP_4E[state.attributes.method],
    starSign: guidedStarSignKept(state.starSign) ? STAR_SIGN_BONUS_XP_4E : 0,
  };
}

function totalBonusXp(state: GuidedState4e): number {
  const xp = guidedBonusXp4e(state);
  return xp.species + xp.career + xp.attributes + xp.starSign;
}

// The star sign taken, with its talent's specialisation; null until it is settled.
export function guidedStarSign4e(state: GuidedState4e, context: GuidedContext4e): StarSignChoice | null {
  return guidedStarSignChoice(state.starSign, context.generationProps.starSigns, resolveEntityGroups(context.talents));
}

// completeChoices4e gives the choices once every one is made, null before.
export function completeChoices4e(state: GuidedState4e, context: GuidedContext4e): CreationChoices4e | null {
  const species = guidedSpecies4e(state);
  const career = guidedCareer4e(state, context);
  const attributeRolls = characteristicRolls(state.attributes);
  const trappings = guidedTrappings(state.trappings, guidedTrappingsContext4e(state, context));
  const starSign = guidedStarSign4e(state, context);
  if (
    species === null ||
    career === null ||
    attributeRolls === null ||
    starSign === null ||
    state.attributes.extraFate === null ||
    !guidedStepDone4e("attributes", state, context) ||
    !guidedStepDone4e("skills", state, context) ||
    !guidedStepDone4e("talents", state, context) ||
    trappings === null ||
    !guidedDetailsValid4e(state.details)
  ) {
    return null;
  }
  return {
    species,
    career,
    name: state.details.name.trim(),
    description: state.details.description,
    notes: detailsNotes4e(state.details),
    attributeRolls,
    attributeAdvances: state.attributes.advances,
    extraFate: state.attributes.extraFate,
    speciesSkills: guidedSpeciesSkills4e(state.skills),
    careerSkillAdvances: state.skills.advances,
    speciesTalents: guidedSpeciesTalents(speciesTalentRows(state.talents, guidedTalentsContext4e(state, context))),
    careerTalent: state.talents.career,
    starSign,
    ...trappings,
    bonusXp: totalBonusXp(state),
  };
}

// guidedStepDone4e tells whether a step has all its choices; the summary is done once every choice is made.
export function guidedStepDone4e(step: GuidedStep4e, state: GuidedState4e, context: GuidedContext4e): boolean {
  switch (step) {
    case "species":
      return state.species !== null;
    case "career":
      return guidedCareer4e(state, context) !== null;
    case "attributes":
      return (
        guidedSpecies4e(state) !== null &&
        guidedAttributesValid4e(state.attributes, guidedLevel1Attributes4e(state, context), guidedExtraPoints4e(state))
      );
    case "starSign":
      return guidedStarSign4e(state, context) !== null;
    case "skills":
      return (
        guidedCareer4e(state, context) !== null &&
        guidedSkillsValid4e(state.skills, guidedSkillsContext4e(state, context))
      );
    case "talents":
      return (
        guidedCareer4e(state, context) !== null &&
        guidedTalentsValid(state.talents, guidedTalentsContext4e(state, context))
      );
    case "trappings":
      return guidedTrappings(state.trappings, guidedTrappingsContext4e(state, context)) !== null;
    case "details":
      return guidedDetailsValid4e(state.details);
    case "summary":
      return completeChoices4e(state, context) !== null;
  }
}

// revalidate4e is the check after a change: every later choice that no longer fits the earlier ones is cleared,
// and its step marked for attention until the player opens it. Rolls are never cleared.
export function revalidate4e(state: GuidedState4e, context: GuidedContext4e): void {
  const species = guidedSpecies4e(state);
  const cleared: GuidedStep4e[] = [];

  // A career rolled for another species, or one not open to the species, no longer fits.
  const career = guidedCareer4e(state, context);
  if (
    state.career !== null &&
    (species === null ||
      career === null ||
      ("fromRoll" in state.career && !canKeepCareerRoll(state.careerRolls, state.career.fromRoll, species)) ||
      !career.allowedForSpeciesWithRegion(species))
  ) {
    state.career = null;
    cleared.push("career");
  }

  // Advances on characteristics the career no longer has, and Extra Points the species no longer gives.
  const a = state.attributes;
  if (!advancesFit4e(a.advances, guidedLevel1Attributes4e(state, context))) {
    a.advances = newGuidedAttributes4e().advances;
    cleared.push("attributes");
  }
  if (a.extraFate !== null && a.extraFate > guidedExtraPoints4e(state)) {
    a.extraFate = null;
    cleared.push("attributes");
  }

  // Skill picks that no longer fit the species or the career.
  const skills = fitGuidedSkills4e(state.skills, guidedSkillsContext4e(state, context));
  if (!isEqualEntity(skills, state.skills)) {
    state.skills = skills;
    cleared.push("skills");
  }

  // Talent picks that no longer fit the species, the career or the characteristics.
  const talents = fitGuidedTalents(state.talents, guidedTalentsContext4e(state, context));
  if (!isEqualEntity(talents, state.talents)) {
    state.talents = talents;
    cleared.push("talents");
  }

  const trappings = fitGuidedTrappings(state.trappings, guidedTrappingsContext4e(state, context));
  if (trappings !== state.trappings) {
    state.trappings = trappings;
    cleared.push("trappings");
  }

  // Assigned only when it changes, as the wizard runs this check after every change.
  const attention = [...new Set([...state.attention, ...cleared])].filter((step) => step !== state.step);
  if (attention.join() !== state.attention.join()) {
    state.attention = attention;
  }
}

// Whether anything was rolled or chosen yet (the species step comes first).
export function guidedStarted4e(state: GuidedState4e): boolean {
  return state.speciesRolls.length > 0 || state.species !== null;
}

// The character so far, for the preview: species, characteristics with their Advances and star sign, talents (their
// modifiers count, e.g. Hardy for Wounds) and Fate and Resilience, with the Extra Points once they are placed; null
// until the species is settled.
export function guidedPreview4e(state: GuidedState4e, context: GuidedContext4e): Character | null {
  const species = guidedSpecies4e(state);
  if (species === null) {
    return null;
  }
  const talents: Record<string, number> = {};
  for (const id of guidedSpeciesTalents(speciesTalentRows(state.talents, guidedTalentsContext4e(state, context)))) {
    talents[id] = 1;
  }
  if (state.talents.career !== null) {
    talents[state.talents.career] = (talents[state.talents.career] ?? 0) + 1;
  }
  const starSign = guidedStarSign4e(state, context);
  if (starSign !== null) {
    addStarSignTalent(talents, starSign);
  }
  const rolls = characteristicRolls(state.attributes);
  const base = speciesFateResilience4e(species);
  const { fate, resilience } =
    state.attributes.extraFate === null ? base : fateResilience4e(species, state.attributes.extraFate);
  const character = new Character({
    edition: "4e",
    species: species,
    attributeRolls: rolls ?? zeroAttributes(),
    attributeAdvances: state.attributes.advances,
    talents: talents,
    starSign: starSign?.starSign ?? "",
    fate: fate,
    fortune: fate,
    resilience: resilience,
    resolve: resilience,
  });
  character.hydrateTalentModifiers(context.talents);
  character.hydrateStarSignModifiers(context.generationProps.starSigns);
  return character;
}
