// Talents shared by both editions: species and Random Talents, career talent picks and maximum ranks, at random and in
// guided creation.
import { randomOptions, rollDice, RollDiceFn, selectRandom, SelectRandomFn, selectWeighted } from "@/utils/random.ts";
import { availableMembers, EntityGroupMap, expandGroups, GroupPicker, resolveEntityGroups } from "./groups.ts";
import { Talent } from "@/services/wh/content/talent.ts";
import { GenerationProps } from "./generationProps.ts";
import { RollTable, rollTableValid } from "./rollTables.ts";
import {
  Attributes,
  copyAttributes,
  multiplyAttributes,
  sumAttributes,
  zeroAttributes,
} from "@/services/wh/core/attributes.ts";
import { fillUpIdNumberRecord } from "@/utils/idNumber.ts";
import { Character } from "@/services/wh/character/character.ts";

export type RandomTalents = RollTable;

export type SpeciesTalents = string[];

// The option of a species talent entry that means a roll on the Random Talents table.
export const RANDOM_TALENT = "random";

// speciesTalentEntries splits the species talents into entries: one option, or several the player chooses from
// ("A,B"). An option is a talent, a group (one of its members) or RANDOM_TALENT.
export function speciesTalentEntries(speciesTalents: SpeciesTalents): { options: string[] }[] {
  return speciesTalents.map((entry) => ({ options: entry.split(",").map((s) => s.trim()) }));
}

export function generateSpeciesTalents(
  speciesTalents: SpeciesTalents | undefined,
  groupTalents: EntityGroupMap,
  randomTalents: RandomTalents,
  selectRandomFn: SelectRandomFn = selectRandom,
  rollDiceFn: RollDiceFn = rollDice,
): Record<string, number> {
  if (speciesTalents === undefined) {
    return {};
  }

  if (!rollTableValid(randomTalents)) {
    throw new Error("invalid random talents table");
  }

  if (!speciesTalentsValid(speciesTalents, groupTalents)) {
    throw new Error("invalid species talents object");
  }

  const groupPicker = new GroupPicker(groupTalents, selectRandomFn);

  // Settle every "A,B" choice first, then add named talents before group and random picks.
  // Group and random picks skip talents already taken, so they can never take a talent
  // the species gets by name, whatever order the species talents are listed in.
  const entries = speciesTalentEntries(speciesTalents);
  const chosenTalents = randomOptions(entries, selectRandomFn).map((option, index) => entries[index].options[option]);
  const talents = chosenTalents.filter((talent) => talent !== RANDOM_TALENT && !groupPicker.isGroup(talent));

  for (const group of chosenTalents.filter((talent) => groupPicker.isGroup(talent))) {
    const pickedTalent = groupPicker.pick(group, talents);
    if (pickedTalent !== null) {
      talents.push(pickedTalent);
    }
  }

  const randomTalentCount = chosenTalents.filter((talent) => talent === RANDOM_TALENT).length;
  const rolledTalents: string[] = [];
  for (let i = 0; i < randomTalentCount; ++i) {
    const pickedTalent = rollRandomTalent(
      randomTalents,
      talents,
      rolledTalents,
      groupTalents,
      rollDiceFn,
      selectRandomFn,
    );
    if (pickedTalent !== null) {
      talents.push(pickedTalent);
      rolledTalents.push(pickedTalent);
    }
  }

  const generatedTalents: Record<string, number> = {};
  for (const talent of talents) {
    generatedTalents[talent] = 1;
  }
  return generatedTalents;
}

// rollRandomTalentRow rolls once on the Random Talents table and gives the row it lands on: a talent, or a group (e.g.
// Artistic) of which the character takes a member. It is given the talents the character has (taken) and those its
// earlier Random Talent rolls gave, groups included (rolled). A talent already taken is rolled again, so only the rest
// of the table is rolled on; a group row needs a member not taken yet and is rolled at most once (no second Artistic).
// Null when nothing is left.
export function rollRandomTalentRow(
  randomTalents: RandomTalents,
  taken: string[],
  rolled: string[],
  groupTalents: EntityGroupMap,
  rollDiceFn: RollDiceFn = rollDice,
): string | null {
  const remaining = randomTalents.filter((x) =>
    x.id in groupTalents
      ? !rolled.includes(x.id) &&
        !groupTalents[x.id].some((member) => rolled.includes(member)) &&
        availableMembers(groupTalents, x.id, taken).length > 0
      : !taken.includes(x.id),
  );
  if (remaining.length === 0) {
    return null;
  }
  return selectWeighted(remaining, (x) => x.maxRoll - x.minRoll, rollDiceFn).id;
}

// rollRandomTalent rolls once on the Random Talents table (rollRandomTalentRow); a group row gives one of its members
// not taken yet, at random.
export function rollRandomTalent(
  randomTalents: RandomTalents,
  taken: string[],
  rolled: string[],
  groupTalents: EntityGroupMap,
  rollDiceFn: RollDiceFn = rollDice,
  selectRandomFn: SelectRandomFn = selectRandom,
): string | null {
  const row = rollRandomTalentRow(randomTalents, taken, rolled, groupTalents, rollDiceFn);
  if (row === null || !(row in groupTalents)) {
    return row;
  }
  const members = availableMembers(groupTalents, row, taken);
  return members.length === 1 ? members[0] : selectRandomFn(members);
}

function speciesTalentsValid(speciesTalents: string[], talentGroups: EntityGroupMap): boolean {
  let allTalents: string[] = [];
  for (const talents of speciesTalents) {
    for (const talent of talents.split(",").map((s) => s.trim())) {
      allTalents.push(talent);
    }
  }

  allTalents = allTalents.filter((x) => x !== RANDOM_TALENT && !(x in talentGroups));

  return new Set(allTalents).size === allTalents.length;
}

/**
 * Sums all attribute modifiers granted by the character's currently acquired talents.
 * Certain talents (e.g. Savvy, Suave, Very Resilient) grant flat attribute bonuses.
 */
function calculateTalentAttributeModifiers(acquiredTalents: Record<string, number>, allTalents: Talent[]): Attributes {
  let totalModifiers = zeroAttributes();

  for (const talent of allTalents) {
    if (talent.id in acquiredTalents) {
      totalModifiers = sumAttributes(
        totalModifiers,
        multiplyAttributes(acquiredTalents[talent.id], copyAttributes(talent.modifiers.attributes)),
      );
    }
  }

  return totalModifiers;
}

/**
 * Calculates the maximum allowed rank for each talent based on effective attributes.
 * Effective attributes = base attributes + attribute advances + talent attribute modifiers.
 */
export function calculateMaxTalentRanks(
  acquiredTalents: Record<string, number>,
  allTalents: Talent[],
  baseAttributes: Attributes,
  advances: Attributes,
): Record<string, number> {
  const talentModifiers = calculateTalentAttributeModifiers(acquiredTalents, allTalents);
  const effectiveAttributes = sumAttributes(baseAttributes, advances, talentModifiers);

  const maxRanks: Record<string, number> = {};
  for (const talent of allTalents) {
    maxRanks[talent.id] = talent.getMaxRank(effectiveAttributes);
  }
  return maxRanks;
}

/**
 * Resolves group talent placeholders (e.g. 'Etiquette (Any)') in a career level's talent list
 * to concrete specialization talents, ensuring no duplicate talents are selected.
 */
export function resolveAvailableTalents(
  careerTalents: string[],
  talentGroupMap: EntityGroupMap,
  selectRandomFn: SelectRandomFn,
): string[] {
  const groupPicker = new GroupPicker(talentGroupMap, selectRandomFn);
  const resolvedTalents: string[] = [];

  for (const talent of careerTalents) {
    if (groupPicker.isGroup(talent)) {
      const chosenTalent = groupPicker.pick(talent, []);
      if (chosenTalent !== null) {
        resolvedTalents.push(chosenTalent);
      }
    } else {
      resolvedTalents.push(talent);
    }
  }

  return [...new Set(resolvedTalents)];
}

export function populateSpeciesTalents(
  character: Character,
  listOfTalents: Talent[],
  generationProps: GenerationProps,
  selectRandomFn: SelectRandomFn = selectRandom,
  rollDiceFn: RollDiceFn = rollDice,
): void {
  if (listOfTalents.length === 0) {
    return;
  }
  const talentGroupMap = resolveEntityGroups(listOfTalents);
  const generatedTalents = generateSpeciesTalents(
    generationProps.speciesTalents[character.species],
    talentGroupMap,
    generationProps.randomTalents,
    selectRandomFn,
    rollDiceFn,
  );
  const newTalents = { ...character.talents };
  fillUpIdNumberRecord(newTalents, generatedTalents);
  character.talents = newTalents;
  character.hydrateTalentModifiers(listOfTalents);
}

// The talents of a list that the character can take a rank of: those below their maximum rank.
export function talentsBelowMaxRank(
  availableTalents: string[],
  talents: Record<string, number>,
  maxRanks: Record<string, number>,
): string[] {
  return availableTalents.filter((id) => id in maxRanks && (talents[id] ?? 0) < maxRanks[id]);
}

// careerTalentOptions lists the talents the player can take from a career level's talents: a group means any of its
// members.
export function careerTalentOptions(
  careerTalents: string[],
  talentGroupMap: EntityGroupMap,
  talents: Record<string, number>,
  maxRanks: Record<string, number>,
): string[] {
  return talentsBelowMaxRank(expandGroups(careerTalents, talentGroupMap), talents, maxRanks);
}

// The talents step of guided creation (both editions).
export interface GuidedTalents {
  // The option taken of each species talent entry with a choice ("A or B"), by entry index.
  options: Record<number, string>;
  // The member picked for each entry settled to a group, by entry index: a group option, or a Random Talents roll that
  // landed on a group row (e.g. Artistic).
  members: Record<number, string>;
  // The rows the Random Talents rolls landed on (a talent or a group), one per random entry in the species' order. Kept
  // until Start over; a roll that clashes with a talent the character has from elsewhere is rolled again (p. 23).
  randomRolls: string[];
  // The level 1 career talent; null until picked.
  career: string | null;
}

export function newGuidedTalents(): GuidedTalents {
  return { options: {}, members: {}, randomRolls: [], career: null };
}

// What the talents step works with: the species' talent entries, the Random Talents table, the career's level 1
// talents, the talent groups and list, and the characteristics (for maximum ranks; null until settled).
export interface TalentsContext {
  speciesTalents: string[];
  randomTalents: RandomTalents;
  level1Talents: string[];
  talentGroupMap: EntityGroupMap;
  talentList: Talent[];
  attributes: Attributes | null;
}

// A species talent entry as settled so far. kind: what its option is (null while a choice is not made); group: the group
// the player picks a member of (a group option, or a roll that landed on a group row); talent: the talent it gives, null
// while unsettled (a member not picked, a random entry not rolled or whose roll clashes).
export interface SpeciesTalentRow {
  index: number;
  options: string[];
  option: string | null;
  kind: "talent" | "group" | "random" | null;
  group: string | null;
  talent: string | null;
  // For a random entry, its place among the species' random entries (the index into randomRolls).
  randomIndex: number | null;
}

export function speciesTalentRows(g: GuidedTalents, context: TalentsContext): SpeciesTalentRow[] {
  const entries = speciesTalentEntries(context.speciesTalents);
  let randomCount = 0;
  const rows: SpeciesTalentRow[] = entries.map((entry, index) => {
    const option = entry.options.length === 1 ? entry.options[0] : (g.options[index] ?? null);
    if (option === null) {
      return { index, options: entry.options, option, kind: null, group: null, talent: null, randomIndex: null };
    } else if (option === RANDOM_TALENT) {
      const randomIndex = randomCount++;
      return { index, options: entry.options, option, kind: "random", group: null, talent: null, randomIndex };
    } else if (option in context.talentGroupMap) {
      const talent = g.members[index] ?? null;
      return { index, options: entry.options, option, kind: "group", group: option, talent, randomIndex: null };
    }
    return { index, options: entry.options, option, kind: "talent", group: null, talent: option, randomIndex: null };
  });
  // Random entries take their rolls once the rest is known, so a roll that clashes shows as not rolled. A roll on a group
  // row gives the member the player picked, if it is not taken.
  const taken = rows.flatMap((x) => (x.talent === null ? [] : [x.talent]));
  for (const row of rows) {
    const rolled = row.randomIndex === null ? undefined : g.randomRolls[row.randomIndex];
    if (rolled !== undefined && rolled in context.talentGroupMap) {
      row.group = rolled;
      const member = g.members[row.index];
      if (member !== undefined && context.talentGroupMap[rolled].includes(member) && !taken.includes(member)) {
        row.talent = member;
        taken.push(member);
      }
    } else if (rolled !== undefined && !taken.includes(rolled)) {
      row.talent = rolled;
      taken.push(rolled);
    }
  }
  return rows;
}

// The species talents settled so far.
export function guidedSpeciesTalents(rows: SpeciesTalentRow[]): string[] {
  return rows.flatMap((x) => (x.talent === null ? [] : [x.talent]));
}

// Random Talents are rolled once every other entry is settled, so a roll never takes a talent still to be chosen.
export function canRollRandomTalents(rows: SpeciesTalentRow[]): boolean {
  return rows.every((x) => x.kind === "random" || x.talent !== null);
}

// rollGuidedRandomTalent rolls for a random entry, re-rolling talents the character already has; the result
// replaces any earlier roll of that entry that clashes. A roll on a group row leaves the member to the player.
export function rollGuidedRandomTalent(
  g: GuidedTalents,
  context: TalentsContext,
  randomIndex: number,
  rollDiceFn: RollDiceFn = rollDice,
): GuidedTalents {
  const rows = speciesTalentRows(g, context);
  const row = rows.find((x) => x.randomIndex === randomIndex);
  if (row === undefined) {
    return g;
  }
  const others = rows.filter((x) => x.index !== row.index);
  const rolled = rollRandomTalentRow(
    context.randomTalents,
    guidedSpeciesTalents(others),
    [
      ...guidedSpeciesTalents(others.filter((x) => x.kind === "random")),
      ...others.flatMap((x) => (x.kind === "random" && x.group !== null ? [x.group] : [])),
    ],
    context.talentGroupMap,
    rollDiceFn,
  );
  if (rolled === null) {
    return g;
  }
  const randomRolls = [...g.randomRolls];
  randomRolls[randomIndex] = rolled;
  const members = { ...g.members };
  delete members[row.index];
  return { ...g, randomRolls: randomRolls, members: members };
}

// The members a group row can take: not a talent the character has from another entry.
export function speciesGroupMembers(row: SpeciesTalentRow, rows: SpeciesTalentRow[], context: TalentsContext) {
  const others = guidedSpeciesTalents(rows.filter((x) => x.index !== row.index));
  return row.group === null ? [] : availableMembers(context.talentGroupMap, row.group, others);
}

function speciesTalentRanks(rows: SpeciesTalentRow[]): Record<string, number> {
  return Object.fromEntries(guidedSpeciesTalents(rows).map((id) => [id, 1]));
}

// The level 1 career talents the player can take a rank of, given the species talents and the characteristics.
export function careerTalentChoices(g: GuidedTalents, context: TalentsContext): string[] {
  if (context.attributes === null) {
    return [];
  }
  const talents = speciesTalentRanks(speciesTalentRows(g, context));
  const maxRanks = calculateMaxTalentRanks(talents, context.talentList, context.attributes, zeroAttributes());
  return careerTalentOptions(context.level1Talents, context.talentGroupMap, talents, maxRanks);
}

// fitGuidedTalents keeps the picks that still fit: options of the species' entries, members of their groups not
// taken elsewhere, and a career talent still open. Random Talents rolls are kept.
export function fitGuidedTalents(g: GuidedTalents, context: TalentsContext): GuidedTalents {
  const entries = speciesTalentEntries(context.speciesTalents);
  const options = Object.fromEntries(
    Object.entries(g.options).filter(([i, option]) => entries[Number(i)]?.options.includes(option)),
  );
  const withOptions = { ...g, options: options, members: {} };
  const rows = speciesTalentRows(withOptions, context);
  const members = Object.fromEntries(
    Object.entries(g.members).filter(([i, member]) => {
      const row = rows[Number(i)];
      return row !== undefined && row.group !== null && speciesGroupMembers(row, rows, context).includes(member);
    }),
  );
  const fitted = { ...withOptions, members: members };
  const career = g.career !== null && careerTalentChoices(fitted, context).includes(g.career) ? g.career : null;
  return { ...fitted, career: career };
}

// guidedTalentsValid tells whether the step is settled: every species entry gives its talent, and a career talent is
// picked when there is one to take.
export function guidedTalentsValid(g: GuidedTalents, context: TalentsContext): boolean {
  const rows = speciesTalentRows(g, context);
  const choices = careerTalentChoices(g, context);
  return (
    context.attributes !== null &&
    rows.every((x) => x.talent !== null) &&
    (g.career === null ? choices.length === 0 : choices.includes(g.career))
  );
}
