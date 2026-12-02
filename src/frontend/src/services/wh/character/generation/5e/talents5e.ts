// 5e career talents picked at random by the generator.
import { SelectRandomFn } from "@/utils/random.ts";
import { talentsBelowMaxRank } from "@/services/wh/character/generation/shared/talents.ts";

// randomCareerTalent5e picks a random talent that is below its maximum rank; null when there is none.
export function randomCareerTalent5e(
  availableTalents: string[],
  talents: Record<string, number>,
  maxRanks: Record<string, number>,
  selectRandomFn: SelectRandomFn,
): string | null {
  const eligible = talentsBelowMaxRank(availableTalents, talents, maxRanks);
  return eligible.length === 0 ? null : selectRandomFn(eligible);
}

// Takes one rank of a random talent that is below its maximum rank; returns false when there is none.
export function takeCareerTalent5e(
  talents: Record<string, number>,
  availableTalents: string[],
  maxRanks: Record<string, number>,
  selectRandomFn: SelectRandomFn,
): boolean {
  const talent = randomCareerTalent5e(availableTalents, talents, maxRanks, selectRandomFn);
  if (talent === null) {
    return false;
  }
  talents[talent] = (talents[talent] ?? 0) + 1;
  return true;
}
