// Star signs (Archives of the Empire II, pp. 38–46): the Star Sign Table of the 4e generation data, which the 5e
// generation data serves too (5e characters may have a sign with Allow 4e content), and the roll at creation. A sign
// changes characteristics (a modifier of the character, like a talent's) and may give a rank of a talent.
import { Attributes } from "@/services/wh/core/attributes.ts";
import { rollDice, RollDiceFn, selectRandom, SelectRandomFn } from "@/utils/random.ts";
import { EntityGroupMap } from "@/services/wh/character/generation/shared/groups.ts";

// An outcome is what a character stores (its id). Outcomes are rolled on a d10: only the Witchling Star has more
// than one. Rolls from minRoll up to, not including, maxRoll.
export interface StarSignOutcome {
  id: string;
  // Tells the outcomes of one sign apart; empty when the sign has one.
  name: string;
  minRoll: number;
  maxRoll: number;
  attributes: Attributes;
  // A talent id, or a group when the talent needs a specialisation (Craftsman); empty for none.
  talent: string;
}

// A row of the d100 Star Sign Table.
export interface StarSign {
  name: string;
  minRoll: number;
  maxRoll: number;
  outcomes: StarSignOutcome[];
}

// The XP for keeping the rolled sign (4e only: 5e creation has no XP rewards).
export const STAR_SIGN_BONUS_XP_4E = 25;

export function starSignName(name: string, outcomeName: string): string {
  return outcomeName === "" ? name : `${name} (${outcomeName})`;
}

export function findStarSign(
  starSigns: StarSign[],
  id: string,
): { sign: StarSign; outcome: StarSignOutcome } | undefined {
  for (const sign of starSigns) {
    const outcome = sign.outcomes.find((x) => x.id === id);
    if (outcome !== undefined) {
      return { sign, outcome };
    }
  }
  return undefined;
}

// The name of a sign by its outcome id; empty when the table has no such outcome.
export function printStarSign(starSigns: StarSign[], id: string): string {
  const found = findStarSign(starSigns, id);
  return found === undefined ? "" : starSignName(found.sign.name, found.outcome.name);
}

// One option per outcome, in table order.
export function starSignOptions(starSigns: StarSign[]): { text: string; value: string }[] {
  return starSigns.flatMap((sign) =>
    sign.outcomes.map((outcome) => ({ text: starSignName(sign.name, outcome.name), value: outcome.id })),
  );
}

// A roll on the table: d100 for the sign and, for a sign with several outcomes, d10 for the outcome (else null).
export interface StarSignRoll {
  roll: number;
  outcomeRoll: number | null;
  id: string;
}

export function rollStarSign(starSigns: StarSign[], rollDiceFn: RollDiceFn = rollDice): StarSignRoll {
  const roll = rollDiceFn(100, 1);
  const sign = starSigns.find((x) => roll >= x.minRoll && roll < x.maxRoll);
  if (sign === undefined) {
    throw new Error(`no star sign for roll ${roll}`);
  }
  if (sign.outcomes.length === 1) {
    return { roll, outcomeRoll: null, id: sign.outcomes[0].id };
  }
  const outcomeRoll = rollDiceFn(10, 1);
  const outcome = sign.outcomes.find((x) => outcomeRoll >= x.minRoll && outcomeRoll < x.maxRoll);
  if (outcome === undefined) {
    throw new Error(`no ${sign.name} outcome for roll ${outcomeRoll}`);
  }
  return { roll, outcomeRoll, id: outcome.id };
}

// The talents a sign can give: the members of its group, its talent, or none.
export function starSignTalentOptions(starSigns: StarSign[], id: string, talentGroupMap: EntityGroupMap): string[] {
  const talent = findStarSign(starSigns, id)?.outcome.talent ?? "";
  if (talent === "") {
    return [];
  }
  return talentGroupMap[talent] ?? [talent];
}

// A star sign taken at creation: the outcome id (empty for none) and the rank of a talent it gives, with its
// specialisation settled (null for none).
export interface StarSignChoice {
  starSign: string;
  talent: string | null;
}

export const NO_STAR_SIGN: StarSignChoice = { starSign: "", talent: null };

// randomStarSign is the generator's sign: a roll on the table, and one of the talents it can give at random.
export function randomStarSign(
  starSigns: StarSign[],
  talentGroupMap: EntityGroupMap,
  rollDiceFn: RollDiceFn = rollDice,
  selectRandomFn: SelectRandomFn = selectRandom,
): StarSignChoice {
  const { id } = rollStarSign(starSigns, rollDiceFn);
  const talents = starSignTalentOptions(starSigns, id, talentGroupMap);
  return { starSign: id, talent: talents.length === 0 ? null : selectRandomFn(talents) };
}

// addStarSignTalent adds the rank the sign gives to the talents (Gain one level of the talent).
export function addStarSignTalent(talents: Record<string, number>, choice: StarSignChoice): void {
  if (choice.talent !== null) {
    talents[choice.talent] = (talents[choice.talent] ?? 0) + 1;
  }
}

// Guided creation's star sign (both editions): the roll, kept until Start over; the sign taken (null while undecided,
// empty for none, else an outcome id: the roll is kept when it is the rolled one); and the talent picked when the
// sign's talent is a group.
export interface GuidedStarSign {
  roll: StarSignRoll | null;
  starSign: string | null;
  talent: string | null;
}

export function newGuidedStarSign(): GuidedStarSign {
  return { roll: null, starSign: null, talent: null };
}

export function guidedStarSignKept(guided: GuidedStarSign): boolean {
  return guided.roll !== null && guided.starSign === guided.roll.id;
}

// guidedStarSignChoice gives the choice once it is made (a sign or none, and its talent's specialisation), null before.
export function guidedStarSignChoice(
  guided: GuidedStarSign,
  starSigns: StarSign[],
  talentGroupMap: EntityGroupMap,
): StarSignChoice | null {
  if (guided.starSign === null) {
    return null;
  }
  const talents = starSignTalentOptions(starSigns, guided.starSign, talentGroupMap);
  if (talents.length === 0) {
    return { starSign: guided.starSign, talent: null };
  }
  if (talents.length === 1) {
    return { starSign: guided.starSign, talent: talents[0] };
  }
  return guided.talent !== null && talents.includes(guided.talent)
    ? { starSign: guided.starSign, talent: guided.talent }
    : null;
}
