// 4e career talents and characteristic advances by career level.
import { Talent } from "@/services/wh/content/talent.ts";
import {
  Career,
  GenerationLevel,
  getCareerAttributesByLevel,
  getCareerTalentsByLevel,
} from "@/services/wh/content/career.ts";
import { Attributes, copyAttributes } from "@/services/wh/core/attributes.ts";
import { selectRandom, SelectRandomFn } from "@/utils/random.ts";
import { fillUpAdv, generateAdv } from "./characteristics4e.ts";
import { EntityGroupMap } from "@/services/wh/character/generation/shared/groups.ts";
import {
  calculateMaxTalentRanks,
  careerTalentOptions,
  resolveAvailableTalents,
} from "@/services/wh/character/generation/shared/talents.ts";

// Required advance threshold per completed career tier: (level - 1) * 5
// Level 2 requires 5 advances in prior attributes; Level 3 requires 10; Level 4 requires 15
const ADVANCES_PER_LEVEL = 5;

// Number of attribute advances distributed among accumulated career attributes at each higher level
const LEVEL_ATTRIBUTE_ADVANCES = 5;

// Additional talent from Level 1 required to advance beyond Tier 1
const ADVANCEMENT_PREREQUISITE_TALENTS = 1;

// Number of career talents acquired at each higher career level (Levels 2 to 4)
const HIGHER_LEVEL_CAREER_TALENTS = 2;

// In WFRP 4e, talent advances cost 100 XP per new rank (rank 1 = 100, rank 2 = 200, etc.)
const TALENT_XP_COST_PER_RANK = 100;

const HIGHER_LEVELS = [2, 3, 4] as const;

// What the higher career levels build on: the level 1 character's talents and characteristic Advances.
export interface AdvanceTalentsContext4e {
  career: Career;
  baseAtts: Attributes;
  talents: Talent[];
  talentGroupMap: EntityGroupMap;
  level: GenerationLevel;
  startingTalents: Record<string, number>;
  startingAdvances: Attributes;
}

/**
 * Advances a talent's rank by 1 and returns the XP cost.
 * In WFRP 4e, talent advances cost 100 XP per new rank.
 */
function purchaseSingleTalentAdvance(talents: Record<string, number>, talentId: string): number {
  const nextRank = (talents[talentId] ?? 0) + 1;
  talents[talentId] = nextRank;
  return nextRank * TALENT_XP_COST_PER_RANK;
}

/**
 * Randomly selects and advances talents from the available pool up to their maximum rank,
 * accumulating and returning the total XP spent.
 */
function allocateCareerTalents(
  talents: Record<string, number>,
  availableTalents: string[],
  maxRanks: Record<string, number>,
  advancesToAllocate: number,
  selectRandomFn: SelectRandomFn,
): number {
  let eligibleTalents = availableTalents.filter((id) => {
    if (!(id in maxRanks)) {
      return false;
    }
    const currentRank = talents[id] ?? 0;
    return currentRank < maxRanks[id];
  });

  let totalXpSpent = 0;

  for (let i = 0; i < advancesToAllocate; ++i) {
    if (eligibleTalents.length === 0) {
      break;
    }

    const chosenTalent = selectRandomFn(eligibleTalents);
    totalXpSpent += purchaseSingleTalentAdvance(talents, chosenTalent);

    if (talents[chosenTalent] >= maxRanks[chosenTalent]) {
      eligibleTalents = eligibleTalents.filter((id) => id !== chosenTalent);
    }
  }

  return totalXpSpent;
}

// randomCareerTalent4e picks the level 1 career talent at random among those below their maximum rank (a group means
// any of its members); null when there is none.
export function randomCareerTalent4e(
  level1Talents: string[],
  talentGroupMap: EntityGroupMap,
  talents: Record<string, number>,
  maxRanks: Record<string, number>,
  selectRandomFn: SelectRandomFn,
): string | null {
  const options = careerTalentOptions(level1Talents, talentGroupMap, talents, maxRanks);
  return options.length === 0 ? null : selectRandomFn(options);
}

/**
 * Buys the career talents and characteristic advances of levels 2 to the context's level on top of the level 1
 * character, and gives the talents, the advances and the XP spent.
 *
 * In WFRP 4e, attributes and talents are mutually dependent:
 * - Talents often scale their max rank with attribute bonuses.
 * - Certain talents grant bonuses to attributes.
 * - Career tier progression requires meeting attribute advance thresholds and acquiring tier talents.
 */
export function advanceCareerTalents4e(
  context: AdvanceTalentsContext4e,
  selectRandomFn: SelectRandomFn = selectRandom,
): [Record<string, number>, Attributes, number] {
  const careerTalentsByLevel = getCareerTalentsByLevel(context.career);
  const careerAttributesByLevel = getCareerAttributesByLevel(context.career);
  const { talentGroupMap } = context;

  const talents: Record<string, number> = { ...context.startingTalents };
  let advances: Attributes = copyAttributes(context.startingAdvances);
  let totalXpSpent = 0;
  const level1Attributes = careerAttributesByLevel[0];

  if (context.level === 1) {
    return [talents, advances, 0];
  }

  // Prerequisite Tier 1 Talent Investment:
  // To qualify for advancement beyond Career Tier 1, the character must acquire an additional
  // talent from Tier 1 (bringing Tier 1 talents to 2). This advance costs XP.
  let maxRanks = calculateMaxTalentRanks(talents, context.talents, context.baseAtts, advances);
  const advancementTalents = resolveAvailableTalents(careerTalentsByLevel[0], talentGroupMap, selectRandomFn);
  totalXpSpent += allocateCareerTalents(
    talents,
    advancementTalents,
    maxRanks,
    ADVANCEMENT_PREREQUISITE_TALENTS,
    selectRandomFn,
  );

  let accumulatedCareerAttributes = [...level1Attributes];

  // Advance through each higher career level:
  for (const level of HIGHER_LEVELS.filter((l) => l <= context.level)) {
    const levelIndex = level - 1;

    // Prerequisite Attribute Threshold:
    // To advance to Tier N, all career attributes from previous tiers must have reached at least
    // (level - 1) * 5 advances (e.g. 5 for Level 2, 10 for Level 3, 15 for Level 4).
    const prerequisiteThreshold = (level - 1) * ADVANCES_PER_LEVEL;
    [advances, totalXpSpent] = fillUpAdv(accumulatedCareerAttributes, prerequisiteThreshold, advances, totalXpSpent);

    // Unlock New Level Attributes:
    const newLevelAttributes = careerAttributesByLevel[levelIndex];
    accumulatedCareerAttributes = accumulatedCareerAttributes.concat(newLevelAttributes);

    // Allocate Level Attribute Advances:
    // Distribute 5 advances randomly across all unlocked career attributes, spending XP.
    if (accumulatedCareerAttributes.length > 0) {
      [advances, totalXpSpent] = generateAdv(
        accumulatedCareerAttributes,
        LEVEL_ATTRIBUTE_ADVANCES,
        advances,
        totalXpSpent,
        selectRandomFn,
      );
    }

    // Allocate Level Talents:
    // Recalculate max ranks (attribute advances may have raised caps) and pick 2 talents
    // from this level's career talents, spending XP.
    maxRanks = calculateMaxTalentRanks(talents, context.talents, context.baseAtts, advances);
    const currentLevelTalents = resolveAvailableTalents(
      careerTalentsByLevel[levelIndex],
      talentGroupMap,
      selectRandomFn,
    );
    totalXpSpent += allocateCareerTalents(
      talents,
      currentLevelTalents,
      maxRanks,
      HIGHER_LEVEL_CAREER_TALENTS,
      selectRandomFn,
    );
  }

  return [talents, advances, totalXpSpent];
}
