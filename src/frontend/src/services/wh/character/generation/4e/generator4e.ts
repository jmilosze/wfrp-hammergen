// 4e character generator: species and career are chosen; level 1 creation follows the 4e rulebook with every choice
// made at random (no bonus XP but the characteristics' and the optional star sign's, as species and career are chosen),
// and higher levels buy the advances needed to move up each career level.
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import {
  Career,
  GenerationLevel,
  getCareerAttributesByLevel,
  getCareerSkillsByLevel,
  getCareerTalentsByLevel,
} from "@/services/wh/content/career.ts";
import { rollDice, RollDiceFn, selectRandom, SelectRandomFn } from "@/utils/random.ts";
import { Talent } from "@/services/wh/content/talent.ts";
import { Skill } from "@/services/wh/content/skill.ts";
import { Character } from "@/services/wh/character/character.ts";
import { generateName } from "@/services/wh/character/generation/shared/name.ts";
import { generateDescription } from "@/services/wh/character/generation/shared/description.ts";
import { generateRolls } from "@/services/wh/character/generation/shared/characteristics.ts";
import {
  generateCareerCoins,
  generateCareerItems,
  generateClassItems,
} from "@/services/wh/character/generation/shared/trappings.ts";
import { Item } from "@/services/wh/content/item.ts";
import { generateStatusAndStanding } from "@/services/wh/character/generation/shared/status.ts";
import { calculateMaxTalentRanks, generateSpeciesTalents } from "@/services/wh/character/generation/shared/talents.ts";
import { resolveEntityGroups } from "@/services/wh/character/generation/shared/groups.ts";
import { chooseConcreteCareerSkills } from "@/services/wh/character/generation/shared/skills.ts";
import { advanceCareerSkills4e, generateSpeciesSkills4e, randomCareerSkillAdvances4e } from "./skills4e.ts";
import { advanceCareerTalents4e, randomCareerTalent4e } from "./talents4e.ts";
import { randomCreationAdvances4e } from "./characteristics4e.ts";
import { sumAttributes } from "@/services/wh/core/attributes.ts";
import { getSpeciesAttributes4e } from "@/services/wh/character/rules/rules4e.ts";
import { GenerationProps } from "@/services/wh/character/generation/shared/generationProps.ts";
import { generateCoins4e } from "./wealth4e.ts";
import { randomExtraFate4e } from "./fate4e.ts";
import { CHARACTERISTICS_BONUS_XP_4E } from "./experience4e.ts";
import { buildCharacter4e } from "./creation4e.ts";
import { NO_STAR_SIGN, randomStarSign, STAR_SIGN_BONUS_XP_4E } from "@/services/wh/character/starSign.ts";

export interface CharacterGeneration4eContext {
  species: SpeciesWithRegion;
  career: Career;
  level: GenerationLevel;
  skills: Skill[];
  talents: Talent[];
  items: Item[];
  generationProps: GenerationProps;
  // Roll a star sign and keep it (Archives of the Empire II, p. 39).
  starSign: boolean;
}

export interface CharacterGeneration4eRandomFns {
  rollDiceFn?: RollDiceFn;
  selectRandomFn?: SelectRandomFn;
}

export function generateCharacter4e(
  context: CharacterGeneration4eContext,
  randomFns: CharacterGeneration4eRandomFns = {},
): Character {
  const rollDiceFn = randomFns.rollDiceFn ?? rollDice;
  const selectRandomFn = randomFns.selectRandomFn ?? selectRandom;
  const { species, career, level } = context;

  // The career's group skills are settled once for all levels, so higher levels keep level 1's specialisations.
  const skillGroupMap = resolveEntityGroups(context.skills);
  const careerSkillsByLevel = chooseConcreteCareerSkills(getCareerSkillsByLevel(career), skillGroupMap, selectRandomFn);

  const attributeRolls = generateRolls(rollDiceFn);
  const attributeAdvances = randomCreationAdvances4e(getCareerAttributesByLevel(career)[0], selectRandomFn);
  const baseAttributes = sumAttributes(getSpeciesAttributes4e(species), attributeRolls);

  const talentGroupMap = resolveEntityGroups(context.talents);
  const speciesTalents = generateSpeciesTalents(
    context.generationProps.speciesTalents[species],
    talentGroupMap,
    context.generationProps.randomTalents,
    selectRandomFn,
    rollDiceFn,
  );
  const maxRanks = calculateMaxTalentRanks(speciesTalents, context.talents, baseAttributes, attributeAdvances);
  const careerTalent = randomCareerTalent4e(
    getCareerTalentsByLevel(career)[0],
    talentGroupMap,
    speciesTalents,
    maxRanks,
    selectRandomFn,
  );

  // A character of level N starts with the trappings and money of career levels 1 to N, and the wealth of its status.
  const { status, standing } = generateStatusAndStanding(career, level);
  const startingCoins = generateCoins4e(status, standing, rollDiceFn);
  const careerCoins = generateCareerCoins(career, level, rollDiceFn);

  const character = buildCharacter4e({
    species: species,
    career: career,
    name: generateName(species),
    description: generateDescription(species),
    notes: "",
    attributeRolls: attributeRolls,
    attributeAdvances: attributeAdvances,
    extraFate: randomExtraFate4e(species, rollDiceFn),
    speciesSkills: generateSpeciesSkills4e(
      context.generationProps.speciesSkills[species],
      skillGroupMap,
      selectRandomFn,
    ),
    careerSkillAdvances: randomCareerSkillAdvances4e(careerSkillsByLevel[0], selectRandomFn),
    speciesTalents: Object.keys(speciesTalents),
    careerTalent: careerTalent,
    starSign: context.starSign
      ? randomStarSign(context.generationProps.starSigns, talentGroupMap, rollDiceFn, selectRandomFn)
      : NO_STAR_SIGN,
    classTrappings: generateClassItems(career, context.generationProps, rollDiceFn, selectRandomFn),
    careerTrappings: generateCareerItems(career, level, context.items, rollDiceFn, selectRandomFn),
    coins: [startingCoins[0] + careerCoins[0], startingCoins[1] + careerCoins[1], startingCoins[2] + careerCoins[2]],
    bonusXp: CHARACTERISTICS_BONUS_XP_4E.inOrder + (context.starSign ? STAR_SIGN_BONUS_XP_4E : 0),
  });

  if (level === 1) {
    return character;
  }

  character.career = { id: career.id, number: level };
  for (let i = 1; i < level; ++i) {
    character.careerPath.push({ id: career.id, number: i });
  }
  character.status = status;
  character.standing = standing;

  const [skills, skillExpSpent] = advanceCareerSkills4e(
    { startingSkills: character.skills, careerSkillsByLevel, level },
    selectRandomFn,
  );
  character.skills = skills;

  const [talents, advances, talentAndAttExpSpent] = advanceCareerTalents4e(
    {
      startingTalents: character.talents,
      startingAdvances: character.attributeAdvances,
      career,
      baseAtts: baseAttributes,
      talents: context.talents,
      talentGroupMap,
      level,
    },
    selectRandomFn,
  );
  character.talents = talents;
  character.attributeAdvances = advances;

  const totalExpSpent = skillExpSpent + talentAndAttExpSpent + 100 * (level - 1);
  character.currentExp = Math.max(character.currentExp - totalExpSpent, 0);
  character.spentExp = totalExpSpent;
  return character;
}
