// 4e Fate and Resilience: species values plus Extra Points.
import {
  DWARF_LIST,
  GNOME_LIST,
  HALFLING_LIST,
  HIGH_ELF_LIST,
  HUMAN_LIST,
  OGRE_LIST,
  SpeciesWithRegion,
  WOOD_ELF_LIST,
} from "@/services/wh/core/species.ts";
import { rollDice, RollDiceFn } from "@/utils/random.ts";
import { Character } from "@/services/wh/character/character.ts";

// The species' Fate and Resilience and the Extra Points the player spreads between them (p. 33).
export interface SpeciesFateResilience {
  fate: number;
  resilience: number;
  extra: number;
}

const SPECIES_FATE_RESILIENCE: Record<string, SpeciesFateResilience> = {
  human: { fate: 2, resilience: 1, extra: 3 },
  halfling: { fate: 0, resilience: 2, extra: 3 },
  dwarf: { fate: 0, resilience: 2, extra: 2 },
  gnome: { fate: 2, resilience: 0, extra: 2 },
  ogre: { fate: 0, resilience: 3, extra: 1 },
  elf: { fate: 0, resilience: 0, extra: 2 },
  none: { fate: 0, resilience: 0, extra: 0 },
};

export function speciesFateResilience4e(species: SpeciesWithRegion): SpeciesFateResilience {
  if (HUMAN_LIST.includes(species)) {
    return SPECIES_FATE_RESILIENCE.human;
  } else if (HALFLING_LIST.includes(species)) {
    return SPECIES_FATE_RESILIENCE.halfling;
  } else if (DWARF_LIST.includes(species)) {
    return SPECIES_FATE_RESILIENCE.dwarf;
  } else if (GNOME_LIST.includes(species)) {
    return SPECIES_FATE_RESILIENCE.gnome;
  } else if (OGRE_LIST.includes(species)) {
    return SPECIES_FATE_RESILIENCE.ogre;
  } else if (HIGH_ELF_LIST.includes(species) || WOOD_ELF_LIST.includes(species)) {
    return SPECIES_FATE_RESILIENCE.elf;
  }
  return SPECIES_FATE_RESILIENCE.none;
}

// fateResilience4e gives the species' values with extraFate of the Extra Points on Fate and the rest on Resilience.
export function fateResilience4e(species: SpeciesWithRegion, extraFate: number): { fate: number; resilience: number } {
  const base = speciesFateResilience4e(species);
  return { fate: base.fate + extraFate, resilience: base.resilience + base.extra - extraFate };
}

// randomExtraFate4e puts each Extra Point on Fate or Resilience at random and gives how many went to Fate.
export function randomExtraFate4e(species: SpeciesWithRegion, rollDiceFn: RollDiceFn): number {
  let extraFate = 0;
  for (let pt = 0; pt < speciesFateResilience4e(species).extra; pt++) {
    extraFate += rollDiceFn(2, 1) % 2;
  }
  return extraFate;
}

export function populateFateAndResilience(character: Character, rollDiceFn: RollDiceFn = rollDice): void {
  const { fate, resilience } = fateResilience4e(character.species, randomExtraFate4e(character.species, rollDiceFn));
  character.fate = fate;
  character.resilience = resilience;
  character.fortune = fate;
  character.resolve = resilience;
}
