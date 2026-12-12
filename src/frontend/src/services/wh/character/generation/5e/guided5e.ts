// 5e guided creation: its steps, a creation in progress, when each step is done, and the check after a
// change. The rules of each step are in its topic file (species5e.ts, career5e.ts…); a finished creation becomes a
// CreationChoices5e.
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
import { getFateFortune5e } from "./fate5e.ts";
import { isEqualEntity } from "@/utils/equal.ts";
import { GenerationProps5e } from "@/services/wh/character/generation/shared/generationProps.ts";
import { EntityGroupMap } from "@/services/wh/character/generation/shared/groups.ts";
import { getSpeciesAttributes5e } from "@/services/wh/character/rules/rules5e.ts";
import { CreationChoices5e } from "./creation5e.ts";
import { speciesFortuneBonus5e } from "./species5e.ts";
import { careerBonusTrappings5e } from "./career5e.ts";
import { pickedSpecies, SpeciesPick, SpeciesRoll } from "@/services/wh/character/generation/shared/species.ts";
import {
  canKeepCareerRoll,
  CareerPick,
  CareerRoll,
  pickedCareer,
} from "@/services/wh/character/generation/shared/career.ts";
import { characteristicRolls } from "@/services/wh/character/generation/shared/characteristics.ts";
import {
  characteristicsValid5e,
  GuidedCharacteristics5e,
  newGuidedCharacteristics5e,
  pointsFit5e,
} from "./characteristics5e.ts";
import {
  fitGuidedSkills5e,
  GuidedSkills5e,
  guidedSkillsValid5e,
  guidedSpeciesSkills5e,
  newGuidedSkills5e,
  SkillsContext5e,
} from "./skills5e.ts";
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
import { generateCoins5e } from "./wealth5e.ts";
import { detailsNotes5e, GuidedDetails5e, guidedDetailsValid5e, newGuidedDetails5e } from "./details5e.ts";
import {
  addStarSignTalent,
  GuidedStarSign,
  guidedStarSignChoice,
  newGuidedStarSign,
  NO_STAR_SIGN,
  StarSignChoice,
} from "@/services/wh/character/starSign.ts";

export type GuidedStep5e =
  "species" | "career" | "characteristics" | "starSign" | "skills" | "talents" | "trappings" | "details" | "summary";

// The book's steps (pp. 22–42), with its step 5 split into talents, trappings and details, and the species skills and
// talents next to the career ones. The star sign, a 4e option (Archives of the Empire II, p. 39), is a step only while
// the creation allows 4e content (guidedSteps5e).
export const GUIDED_STEPS_5E: { id: GuidedStep5e; title: string }[] = [
  { id: "species", title: "Species" },
  { id: "career", title: "Class and career" },
  { id: "characteristics", title: "Characteristics" },
  { id: "starSign", title: "Star sign" },
  { id: "skills", title: "Skills" },
  { id: "talents", title: "Talents" },
  { id: "trappings", title: "Trappings and wealth" },
  { id: "details", title: "Details" },
  { id: "summary", title: "Summary" },
];

// The content guided creation works with: 5e content plus, while the creation allows 4e content, Hammergen's 4e
// careers and the 4e skills, talents and items that have no 5e version (HG-76).
export interface GuidedContext5e {
  careers: Career[];
  skills: Skill[];
  talents: Talent[];
  items: Item[];
  // The 5e talents: the sheet applies only their modifiers, so the preview does too.
  modifierTalents: Talent[];
  fourECareerIds: Set<string>;
  // From 5e content only, so 5e careers and species never get 4e-only specialisations.
  skillGroupMap: EntityGroupMap;
  talentGroupMap: EntityGroupMap;
  generationProps: GenerationProps5e;
}

// A creation in progress. Rolls are kept until Start over, so going back never gives a new first roll.
export interface GuidedState5e {
  step: GuidedStep5e;
  allow4e: boolean;
  // Steps whose choice an earlier change cleared, until the player opens them.
  attention: GuidedStep5e[];
  speciesRolls: SpeciesRoll[];
  species: SpeciesPick | null;
  careerRolls: CareerRoll[];
  career: CareerPick | null;
  characteristics: GuidedCharacteristics5e;
  // Used only while the creation allows 4e content.
  starSign: GuidedStarSign;
  skills: GuidedSkills5e;
  talents: GuidedTalents;
  trappings: GuidedTrappings;
  details: GuidedDetails5e;
}

export function newGuidedState5e(): GuidedState5e {
  return {
    step: "species",
    allow4e: false,
    attention: [],
    speciesRolls: [],
    species: null,
    careerRolls: [],
    career: null,
    characteristics: newGuidedCharacteristics5e(),
    starSign: newGuidedStarSign(),
    skills: newGuidedSkills5e(),
    talents: newGuidedTalents(),
    trappings: newGuidedTrappings(),
    details: newGuidedDetails5e(),
  };
}

// The steps of the creation: the star sign only while it allows 4e content.
export function guidedSteps5e(state: GuidedState5e): { id: GuidedStep5e; title: string }[] {
  return GUIDED_STEPS_5E.filter((x) => x.id !== "starSign" || state.allow4e);
}

// The star sign taken, with its talent's specialisation (none without 4e content); null until it is settled.
export function guidedStarSign5e(state: GuidedState5e, context: GuidedContext5e): StarSignChoice | null {
  return state.allow4e
    ? guidedStarSignChoice(state.starSign, context.generationProps.starSigns, context.talentGroupMap)
    : NO_STAR_SIGN;
}

export function guidedSpecies5e(state: GuidedState5e): SpeciesWithRegion | null {
  return state.species === null ? null : pickedSpecies(state.speciesRolls, state.species);
}

// The career taken, from the careers the wizard offers; null when none is taken.
export function guidedCareer5e(state: GuidedState5e, context: GuidedContext5e): Career | null {
  if (state.career === null) {
    return null;
  }
  const id = pickedCareer(state.careerRolls, state.career);
  return context.careers.find((x) => x.id === id) ?? null;
}

// The characteristics so far (rolls, species and creation points); null until the species and the method are settled.
export function guidedAttributes5e(state: GuidedState5e): Attributes | null {
  const species = guidedSpecies5e(state);
  const rolls = characteristicRolls(state.characteristics);
  return species === null || rolls === null
    ? null
    : sumAttributes(getSpeciesAttributes5e(species), rolls, state.characteristics.points);
}

// The level 1 career characteristics; none before a career is taken.
function level1Attributes(state: GuidedState5e, context: GuidedContext5e) {
  const career = guidedCareer5e(state, context);
  return career === null ? [] : getCareerAttributesByLevel(career)[0];
}

// What the skills step works with; the lists are empty while the species or the career is missing.
export function guidedSkillsContext5e(state: GuidedState5e, context: GuidedContext5e): SkillsContext5e {
  const species = guidedSpecies5e(state);
  const career = guidedCareer5e(state, context);
  return {
    speciesSkills: species === null ? [] : (context.generationProps.speciesSkills[species] ?? []),
    speciesLanguages: species === null ? [] : (context.generationProps.speciesLanguages[species] ?? []),
    level1Skills: career === null ? [] : getCareerSkillsByLevel(career)[0],
    skillGroupMap: context.skillGroupMap,
  };
}

// What the talents step works with; the lists are empty while the species or the career is missing.
export function guidedTalentsContext5e(state: GuidedState5e, context: GuidedContext5e): TalentsContext {
  const species = guidedSpecies5e(state);
  const career = guidedCareer5e(state, context);
  return {
    speciesTalents: species === null ? [] : (context.generationProps.speciesTalents[species] ?? []),
    randomTalents: context.generationProps.randomTalents,
    level1Talents: career === null ? [] : getCareerTalentsByLevel(career)[0],
    talentGroupMap: context.talentGroupMap,
    talentList: context.talents,
    attributes: guidedAttributes5e(state),
  };
}

// What the trappings step works with.
export function guidedTrappingsContext5e(state: GuidedState5e, context: GuidedContext5e): TrappingsContext {
  const career = guidedCareer5e(state, context);
  return {
    career: career,
    classEntries: career === null ? [] : classTrappingEntries(career, context.generationProps),
    items: context.items,
    // The career roll's level 2 trappings, as many as level 2 has.
    bonusTrappings:
      state.career === null || career === null
        ? 0
        : Math.min(
            careerBonusTrappings5e(state.careerRolls, state.career),
            career.level2.trappings.length + career.level2.money.length,
          ),
    rollWealth: generateCoins5e,
  };
}

// Oh Fickle Fate (p. 40): +1 Fate for keeping the first roll of the species, the career and the characteristics (A).
export function fickleFateBonus5e(state: GuidedState5e): number {
  const firstSpecies = state.species !== null && speciesFortuneBonus5e(state.speciesRolls, state.species) === 1;
  const firstCareer = state.career !== null && careerBonusTrappings5e(state.careerRolls, state.career) === 2;
  return firstSpecies && firstCareer && state.characteristics.method === "inOrder" ? 1 : 0;
}

// completeChoices5e gives the choices once every one is made, null before.
export function completeChoices5e(state: GuidedState5e, context: GuidedContext5e): CreationChoices5e | null {
  const species = guidedSpecies5e(state);
  const career = guidedCareer5e(state, context);
  const attributeRolls = characteristicRolls(state.characteristics);
  const trappingsContext = guidedTrappingsContext5e(state, context);
  const trappings = guidedTrappings(state.trappings, trappingsContext);
  const starSign = guidedStarSign5e(state, context);
  if (
    starSign === null ||
    state.species === null ||
    species === null ||
    career === null ||
    attributeRolls === null ||
    !guidedStepDone5e("characteristics", state, context) ||
    !guidedStepDone5e("skills", state, context) ||
    !guidedStepDone5e("talents", state, context) ||
    trappings === null ||
    !guidedDetailsValid5e(state.details)
  ) {
    return null;
  }
  return {
    species,
    career,
    name: state.details.name.trim(),
    description: state.details.description,
    notes: detailsNotes5e(state.details),
    attributeRolls,
    attributePoints: state.characteristics.points,
    speciesSkills: guidedSpeciesSkills5e(state.skills, guidedSkillsContext5e(state, context)),
    careerSkillAdvances: state.skills.advances,
    speciesTalents: guidedSpeciesTalents(speciesTalentRows(state.talents, guidedTalentsContext5e(state, context))),
    careerTalent: state.talents.career,
    starSign,
    ...trappings,
    // One tick for each level 2 trapping taken (p. 36).
    bonusTicks: trappingsContext.bonusTrappings,
    bonusFortune: speciesFortuneBonus5e(state.speciesRolls, state.species),
    bonusFate: fickleFateBonus5e(state),
    allow4e: state.allow4e,
  };
}

// guidedStepDone5e tells whether a step has all its choices; the summary is done once every choice is made.
export function guidedStepDone5e(step: GuidedStep5e, state: GuidedState5e, context: GuidedContext5e): boolean {
  switch (step) {
    case "species":
      return state.species !== null;
    case "career":
      return guidedCareer5e(state, context) !== null;
    case "characteristics":
      return characteristicsValid5e(state.characteristics, level1Attributes(state, context));
    case "starSign":
      return guidedStarSign5e(state, context) !== null;
    case "skills":
      return (
        guidedCareer5e(state, context) !== null &&
        guidedSkillsValid5e(state.skills, guidedSkillsContext5e(state, context))
      );
    case "talents":
      return (
        guidedCareer5e(state, context) !== null &&
        guidedTalentsValid(state.talents, guidedTalentsContext5e(state, context))
      );
    case "trappings":
      return guidedTrappings(state.trappings, guidedTrappingsContext5e(state, context)) !== null;
    case "details":
      return guidedDetailsValid5e(state.details);
    case "summary":
      return completeChoices5e(state, context) !== null;
  }
}

// revalidate5e is the check after a change: every later choice that no longer fits the earlier ones is cleared,
// and its step marked for attention until the player opens it. Rolls are never cleared.
export function revalidate5e(state: GuidedState5e, context: GuidedContext5e): void {
  const species = guidedSpecies5e(state);
  const cleared: GuidedStep5e[] = [];

  // A career rolled for another species, or one not open to the species, no longer fits.
  const career = guidedCareer5e(state, context);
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

  // Creation points on characteristics the career no longer has.
  const c = state.characteristics;
  if (c.method !== null && !pointsFit5e(c.points, c.method, level1Attributes(state, context))) {
    c.points = newGuidedCharacteristics5e().points;
    cleared.push("characteristics");
  }

  // Skill picks that no longer fit the species or the career.
  const skills = fitGuidedSkills5e(state.skills, guidedSkillsContext5e(state, context));
  if (!isEqualEntity(skills, state.skills)) {
    state.skills = skills;
    cleared.push("skills");
  }

  // Talent picks that no longer fit the species, the career or the characteristics.
  const talents = fitGuidedTalents(state.talents, guidedTalentsContext5e(state, context));
  if (!isEqualEntity(talents, state.talents)) {
    state.talents = talents;
    cleared.push("talents");
  }

  // Level 2 bonus trappings beyond what the career roll now gives.
  const trappings = fitGuidedTrappings(state.trappings, guidedTrappingsContext5e(state, context));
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
export function guidedStarted5e(state: GuidedState5e): boolean {
  return state.speciesRolls.length > 0 || state.species !== null;
}

// The character so far, for the preview: species, characteristics and star sign, talents (their modifiers count, e.g.
// Hardy for Wounds) and Fate and Fortune with the bonuses earned so far; null until the species is settled.
export function guidedPreview5e(state: GuidedState5e, context: GuidedContext5e): Character | null {
  const species = guidedSpecies5e(state);
  if (state.species === null || species === null) {
    return null;
  }
  const talents: Record<string, number> = {};
  for (const id of guidedSpeciesTalents(speciesTalentRows(state.talents, guidedTalentsContext5e(state, context)))) {
    talents[id] = 1;
  }
  if (state.talents.career !== null) {
    talents[state.talents.career] = (talents[state.talents.career] ?? 0) + 1;
  }
  const starSign = guidedStarSign5e(state, context);
  if (starSign !== null) {
    addStarSignTalent(talents, starSign);
  }
  const rolls = characteristicRolls(state.characteristics);
  const { fate, fortune } = getFateFortune5e(species);
  const character = new Character({
    edition: "5e",
    species: species,
    attributeRolls: rolls === null ? zeroAttributes() : sumAttributes(rolls, state.characteristics.points),
    talents: talents,
    starSign: starSign?.starSign ?? "",
    fate: fate + fickleFateBonus5e(state),
    fortune: fortune + speciesFortuneBonus5e(state.speciesRolls, state.species),
  });
  character.hydrateTalentModifiers(context.modifierTalents);
  character.hydrateStarSignModifiers(context.generationProps.starSigns);
  return character;
}
