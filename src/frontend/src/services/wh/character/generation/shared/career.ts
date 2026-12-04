// The career at creation (4e p. 30, 5e pp. 36–37): rolling on the species' column of the Random Class and Career
// Table or choosing, in guided creation. The roll sequence is the same in both editions; only its reward differs.
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { rollOnTable, RollTable } from "./rollTables.ts";
import { rollDice, RollDiceFn } from "@/utils/random.ts";

// A roll on a species' column of the table. Rolls made before the species changed stay in the list (they count
// towards the roll sequence) but can't be kept.
export interface CareerRoll {
  roll: number;
  species: SpeciesWithRegion;
  career: string;
}

// How the career was settled: one of the rolls kept (its index), or chosen.
export type CareerPick = { fromRoll: number } | { chosen: string };

// Where the roll sequence is: no roll yet; the first roll, to keep or to follow with two more; three rolls, to take one
// of, and no more rolls.
export type CareerRollStage = "none" | "first" | "three";

export function careerRollStage(rolls: CareerRoll[]): CareerRollStage {
  if (rolls.length === 0) {
    return "none";
  } else if (rolls.length === 1) {
    return "first";
  }
  return "three";
}

// rollCareers makes the next rolls of the sequence: the first roll, then two more.
export function rollCareers(
  rolls: CareerRoll[],
  table: RollTable,
  species: SpeciesWithRegion,
  rollDiceFn: RollDiceFn = rollDice,
): CareerRoll[] {
  const count = rolls.length === 0 ? 1 : 2;
  const newRolls = Array.from({ length: count }, () => {
    const { roll, id } = rollOnTable(table, rollDiceFn);
    return { roll: roll, species: species, career: id };
  });
  return [...rolls, ...newRolls];
}

// canKeepCareerRoll tells whether a roll can be kept: it was rolled for the current species.
export function canKeepCareerRoll(rolls: CareerRoll[], index: number, species: SpeciesWithRegion): boolean {
  return rolls[index].species === species;
}

export function pickedCareer(rolls: CareerRoll[], pick: CareerPick): string {
  return "chosen" in pick ? pick.chosen : rolls[pick.fromRoll].career;
}

// A career's name in the generator's and guided creation's lists, marked when it is a 4e career offered to a 5e
// character (HG-76; 4e and 5e careers can share a name, e.g. Sailor).
export function creationCareerName(career: { id: string; name: string }, fourECareerIds: Set<string>): string {
  return fourECareerIds.has(career.id) ? `${career.name} (4e)` : career.name;
}
