// The 5e reward for the species roll (p. 23).
import { keptFirstSpeciesRoll, SpeciesPick, SpeciesRoll } from "@/services/wh/character/generation/shared/species.ts";

// Keeping the first roll gives +1 Fortune.
export function speciesFortuneBonus5e(rolls: SpeciesRoll[], pick: SpeciesPick): number {
  return keptFirstSpeciesRoll(rolls, pick) ? 1 : 0;
}
