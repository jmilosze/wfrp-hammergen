// The species at creation (4e p. 24, 5e p. 23): the Random Species Table, the same in both editions, and rolling or
// choosing the species in guided creation.
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { rollOnTable, RollTable } from "./rollTables.ts";
import { rollDice, RollDiceFn } from "@/utils/random.ts";

// 01–90 Human, 91–94 Halfling, 95–98 Dwarf, 99 High Elf, 00 Wood Elf.
export const SPECIES_TABLE: RollTable<SpeciesWithRegion> = [
  { id: SpeciesWithRegion.HumanReikland, minRoll: 1, maxRoll: 91 },
  { id: SpeciesWithRegion.HalflingDefault, minRoll: 91, maxRoll: 95 },
  { id: SpeciesWithRegion.DwarfDefault, minRoll: 95, maxRoll: 99 },
  { id: SpeciesWithRegion.HighElfDefault, minRoll: 99, maxRoll: 100 },
  { id: SpeciesWithRegion.WoodElfDefault, minRoll: 100, maxRoll: 101 },
];

export interface SpeciesRoll {
  roll: number;
  species: SpeciesWithRegion;
}

// How the species was settled: one of the rolls kept (its index), or chosen.
export type SpeciesPick = { fromRoll: number } | { chosen: SpeciesWithRegion };

export function rollSpecies(rollDiceFn: RollDiceFn = rollDice): SpeciesRoll {
  const { roll, id } = rollOnTable(SPECIES_TABLE, rollDiceFn);
  return { roll: roll, species: id };
}

export function pickedSpecies(rolls: SpeciesRoll[], pick: SpeciesPick): SpeciesWithRegion {
  return "chosen" in pick ? pick.chosen : rolls[pick.fromRoll].species;
}

// Each edition rewards keeping the first roll: the first roll is kept and no other roll was made.
export function keptFirstSpeciesRoll(rolls: SpeciesRoll[], pick: SpeciesPick): boolean {
  return "fromRoll" in pick && pick.fromRoll === 0 && rolls.length === 1;
}
