// Class trappings from the generation data (choices like "A,B" and quantities like "1d10") and career trappings and
// money from the career levels (HG-40), at random and in guided creation.
import {
  Career,
  CareerClass,
  CareerLevel,
  GenerationLevel,
  StatusStanding,
  StatusTier,
} from "@/services/wh/content/career.ts";
import { Item } from "@/services/wh/content/item.ts";
import { CareerMoney, CareerTrappingEntry } from "@/services/wh/content/careerTrapping.ts";
import { GenerationProps } from "./generationProps.ts";
import { randomOptions, rollDice, RollDiceFn, selectRandom, SelectRandomFn } from "@/utils/random.ts";
import { fillUp, IdNumberValue, mergeEntries } from "@/utils/idNumberValue.ts";
import { Character } from "@/services/wh/character/character.ts";

// A class trapping from the generation data: one trapping, or a choice of trappings ("hood,mask"), with a quantity.
export interface ClassTrappingEntry {
  options: string[];
  number: string;
}

// classTrappingEntries lists the class trappings of the career's class. The generation data still names some as
// equipped; they all start carried, and players equip them themselves.
export function classTrappingEntries(career: Career, generationProps: GenerationProps): ClassTrappingEntry[] {
  const classItems = generationProps.classItems[career.careerClass];
  if (classItems === undefined) {
    return [];
  }
  return [...Object.entries(classItems.equipped), ...Object.entries(classItems.carried)].map(([ids, number]) => ({
    options: ids.split(","),
    number: number,
  }));
}

// rollClassTrappings gives the chosen option of each entry (chosen: option index per entry), quantities rolled, as one
// list without values; a trapping named twice gets the sum of the quantities.
export function rollClassTrappings(
  entries: ClassTrappingEntry[],
  chosen: number[],
  rollDiceFn: RollDiceFn = rollDice,
): IdNumberValue[] {
  return mergeEntries(
    entries.map((entry, index) => ({
      id: entry.options[chosen[index]],
      number: rollQuantity(entry.number, rollDiceFn),
      value: "",
    })),
  );
}

// generateClassItems gives the class trappings, with one option of each choice picked at random.
export function generateClassItems(
  career: Career,
  generationProps: GenerationProps,
  rollDiceFn: RollDiceFn = rollDice,
  selectRandomFn: SelectRandomFn = selectRandom,
): IdNumberValue[] {
  const entries = classTrappingEntries(career, generationProps);
  return rollClassTrappings(entries, randomOptions(entries, selectRandomFn), rollDiceFn);
}

// rollQuantity gives a quantity: a number ("10"), or dice with an optional modifier ("1d10", "2d6+3") rolled.
function rollQuantity(quantity: string, rollDiceFn: RollDiceFn): number {
  const match = /^(\d+)(?:d(\d+)([+-]\d+)?)?$/.exec(quantity);
  if (match === null) {
    throw new Error(`Invalid quantity "${quantity}"`);
  }
  const [, count, sides, modifier] = match;
  if (sides === undefined) {
    return parseInt(count, 10);
  }
  return rollDiceFn(parseInt(sides, 10), parseInt(count, 10)) + (modifier === undefined ? 0 : parseInt(modifier, 10));
}

function careerLevels(career: Career, level: GenerationLevel): CareerLevel[] {
  return [career.level1, career.level2, career.level3, career.level4].slice(0, level);
}

// rollCareerTrappings gives the chosen option of each entry (chosen: option index per entry); quantities are rolled
// and a trapping's note becomes its value. Trappings that can be carried start carried, the others (places,
// retainers…) stored. Trappings not in items, and those whose roll is below 1, are left out.
export function rollCareerTrappings(
  entries: CareerTrappingEntry[],
  chosen: number[],
  items: Item[],
  rollDiceFn: RollDiceFn = rollDice,
): { carried: IdNumberValue[]; stored: IdNumberValue[] } {
  const itemMap = new Map(items.map((x) => [x.id, x]));
  const carried: IdNumberValue[] = [];
  const stored: IdNumberValue[] = [];
  entries.forEach((entry, index) => {
    for (const trapping of entry.options[chosen[index]]) {
      const item = itemMap.get(trapping.id);
      const number = rollQuantity(trapping.number, rollDiceFn);
      if (item === undefined || number < 1) {
        continue;
      }
      (item.canBeCarried() ? carried : stored).push({ id: trapping.id, number: number, value: trapping.value });
    }
  });
  return { carried: mergeEntries(carried), stored: mergeEntries(stored) };
}

// generateCareerItems gives the trappings of career levels 1 to level, with one option of each choice picked at random.
export function generateCareerItems(
  career: Career,
  level: GenerationLevel,
  items: Item[],
  rollDiceFn: RollDiceFn = rollDice,
  selectRandomFn: SelectRandomFn = selectRandom,
): { carried: IdNumberValue[]; stored: IdNumberValue[] } {
  const entries = careerLevels(career, level).flatMap((x) => x.trappings);
  return rollCareerTrappings(entries, randomOptions(entries, selectRandomFn), items, rollDiceFn);
}

// rollCareerMoney rolls career money items into coins: [brass, silver, gold].
export function rollCareerMoney(money: CareerMoney[], rollDiceFn: RollDiceFn = rollDice): [number, number, number] {
  const coins = { brass: 0, silver: 0, gold: 0 };
  for (const item of money) {
    coins[item.coin] += Math.max(rollQuantity(item.number, rollDiceFn), 0);
  }
  return [coins.brass, coins.silver, coins.gold];
}

// generateCareerCoins gives the money of career levels 1 to level (D3), rolled: [brass, silver, gold].
export function generateCareerCoins(
  career: Career,
  level: GenerationLevel,
  rollDiceFn: RollDiceFn = rollDice,
): [number, number, number] {
  return rollCareerMoney(
    careerLevels(career, level).flatMap((x) => x.money),
    rollDiceFn,
  );
}

export function populateClassItems(
  character: Character,
  careerList: Career[],
  generationProps: GenerationProps,
  rollDiceFn: RollDiceFn = rollDice,
  selectRandomFn: SelectRandomFn = selectRandom,
): void {
  const current = character.career;
  const selectedCareer = current && careerList.find((x) => x.id === current.id);
  if (!selectedCareer) {
    return;
  }
  fillUp(character.carriedItems, generateClassItems(selectedCareer, generationProps, rollDiceFn, selectRandomFn));
}

type Coins = [number, number, number];
type CareerItems = { carried: IdNumberValue[]; stored: IdNumberValue[] };

// An edition's starting wealth by status.
export type WealthRollFn = (status: StatusTier, standing: StatusStanding, rollDiceFn: RollDiceFn) => Coins;

// The trappings step of guided creation (both editions): the class trappings, the career's level 1 trappings and
// money, the level 2 bonus trappings of a 5e career roll, and the starting wealth. Every roll is made once, when it
// first shows, and kept. Picks and rolls are kept by what they are for (the class, the career and its
// entry), so a change of career shows that career's own picks and never rolls anything twice.
export interface GuidedTrappings {
  // The option taken of each entry with a choice: "<class>:<entry>" for class trappings, "<career>:<level>:<entry>"
  // for career trappings.
  options: Record<string, number>;
  // The level 2 bonus trappings taken (p. 36): "<career>:entry:<index>" or "<career>:money:<index>".
  bonus: string[];
  // The rolls: class options ("<class>:<entry>:<option>"), career options ("<career>:<level>:<entry>:<option>"),
  // money ("<career>:1" for level 1, "<career>:money:<index>" for a level 2 item) and wealth ("<career>:wealth").
  rolledClass: Record<string, IdNumberValue[]>;
  rolledCareer: Record<string, CareerItems>;
  rolledCoins: Record<string, Coins>;
}

export function newGuidedTrappings(): GuidedTrappings {
  return { options: {}, bonus: [], rolledClass: {}, rolledCareer: {}, rolledCoins: {} };
}

// What the trappings step works with: the career, its class trappings, the items, how many level 2 trappings the
// career roll gives (5e) and the edition's starting wealth.
export interface TrappingsContext {
  career: Career | null;
  classEntries: ClassTrappingEntry[];
  items: Item[];
  bonusTrappings: number;
  rollWealth: WealthRollFn;
}

// The option of an entry: its only one, or the one taken; null while not taken.
function optionOf(entry: { options: unknown[] }, key: string, g: GuidedTrappings): number | null {
  return entry.options.length === 1 ? 0 : (g.options[key] ?? null);
}

export function classOptionKey(careerClass: CareerClass, index: number): string {
  return `${careerClass}:${index}`;
}

export function careerOptionKey(career: Career, level: 1 | 2, index: number): string {
  return `${career.id}:${level}:${index}`;
}

// The level 2 bonus trappings taken for the career.
export function bonusTrappingsOf(g: GuidedTrappings, career: Career): string[] {
  return g.bonus.filter((x) => x.startsWith(`${career.id}:`));
}

// The career entries the character gets, with the level they are from: level 1's, and the level 2 entries taken as a
// bonus.
interface CareerEntry {
  level: 1 | 2;
  index: number;
  entry: CareerTrappingEntry;
}

function careerEntries(g: GuidedTrappings, career: Career): CareerEntry[] {
  const bonusEntries = bonusTrappingsOf(g, career)
    .map((x) => x.split(":"))
    .filter(([, kind]) => kind === "entry")
    .map(([, , index]) => Number(index));
  return [
    ...career.level1.trappings.map((entry, index): CareerEntry => ({ level: 1, index, entry })),
    ...bonusEntries.map((index): CareerEntry => ({ level: 2, index, entry: career.level2.trappings[index] })),
  ];
}

// rollMissingTrappings makes the rolls the current picks need and haven't had yet; the same object when there are
// none, so it can run after every change.
export function rollMissingTrappings(
  g: GuidedTrappings,
  context: TrappingsContext,
  rollDiceFn: RollDiceFn = rollDice,
): GuidedTrappings {
  const career = context.career;
  if (career === null) {
    return g;
  }
  const rolledClass = { ...g.rolledClass };
  const rolledCareer = { ...g.rolledCareer };
  const rolledCoins = { ...g.rolledCoins };
  let rolled = false;

  context.classEntries.forEach((entry, index) => {
    const option = optionOf(entry, classOptionKey(career.careerClass, index), g);
    const key = `${classOptionKey(career.careerClass, index)}:${option}`;
    if (option !== null && !(key in rolledClass)) {
      rolledClass[key] = rollClassTrappings([entry], [option], rollDiceFn);
      rolled = true;
    }
  });
  for (const { level, index, entry } of careerEntries(g, career)) {
    const option = optionOf(entry, careerOptionKey(career, level, index), g);
    const key = `${careerOptionKey(career, level, index)}:${option}`;
    if (option !== null && !(key in rolledCareer)) {
      rolledCareer[key] = rollCareerTrappings([entry], [option], context.items, rollDiceFn);
      rolled = true;
    }
  }
  const coinRolls: [string, () => Coins][] = [
    [`${career.id}:wealth`, () => context.rollWealth(career.level1.status, career.level1.standing, rollDiceFn)],
    [`${career.id}:1`, () => rollCareerMoney(career.level1.money, rollDiceFn)],
    ...bonusTrappingsOf(g, career)
      .filter((x) => x.split(":")[1] === "money")
      .map((x): [string, () => Coins] => [
        x,
        () => rollCareerMoney([career.level2.money[Number(x.split(":")[2])]], rollDiceFn),
      ]),
  ];
  for (const [key, roll] of coinRolls) {
    if (!(key in rolledCoins)) {
      rolledCoins[key] = roll();
      rolled = true;
    }
  }
  return rolled ? { ...g, rolledClass, rolledCareer, rolledCoins } : g;
}

// The coins: starting wealth, level 1 money and level 2 money taken as a bonus; null until rolled.
export function guidedCoins(g: GuidedTrappings, career: Career): Coins | null {
  const keys = [
    `${career.id}:wealth`,
    `${career.id}:1`,
    ...bonusTrappingsOf(g, career).filter((x) => x.split(":")[1] === "money"),
  ];
  const coins: Coins = [0, 0, 0];
  for (const key of keys) {
    const rolled = g.rolledCoins[key];
    if (rolled === undefined) {
      return null;
    }
    rolled.forEach((x, i) => (coins[i] += x));
  }
  return coins;
}

export interface GuidedTrappingsResult {
  classTrappings: IdNumberValue[];
  careerTrappings: CareerItems;
  coins: Coins;
}

// guidedTrappings gives what the character starts with once every choice is made and rolled; null before.
export function guidedTrappings(g: GuidedTrappings, context: TrappingsContext): GuidedTrappingsResult | null {
  const career = context.career;
  if (career === null || bonusTrappingsOf(g, career).length !== context.bonusTrappings) {
    return null;
  }
  const classItems: IdNumberValue[] = [];
  for (const [index, entry] of context.classEntries.entries()) {
    const option = optionOf(entry, classOptionKey(career.careerClass, index), g);
    const rolled = g.rolledClass[`${classOptionKey(career.careerClass, index)}:${option}`];
    if (option === null || rolled === undefined) {
      return null;
    }
    classItems.push(...rolled);
  }
  const carried: IdNumberValue[] = [];
  const stored: IdNumberValue[] = [];
  for (const { level, index, entry } of careerEntries(g, career)) {
    const option = optionOf(entry, careerOptionKey(career, level, index), g);
    const rolled = g.rolledCareer[`${careerOptionKey(career, level, index)}:${option}`];
    if (option === null || rolled === undefined) {
      return null;
    }
    carried.push(...rolled.carried);
    stored.push(...rolled.stored);
  }
  const coins = guidedCoins(g, career);
  if (coins === null) {
    return null;
  }
  return {
    classTrappings: mergeEntries(classItems),
    careerTrappings: { carried: mergeEntries(carried), stored: mergeEntries(stored) },
    coins: coins,
  };
}

// fitGuidedTrappings drops level 2 bonus trappings beyond what the career roll now gives. Picks and rolls of
// other careers and classes are kept for when the player comes back to them.
export function fitGuidedTrappings(g: GuidedTrappings, context: TrappingsContext): GuidedTrappings {
  const career = context.career;
  if (career === null) {
    return g;
  }
  const mine = bonusTrappingsOf(g, career);
  if (mine.length <= context.bonusTrappings) {
    return g;
  }
  const dropped = mine.slice(context.bonusTrappings);
  return { ...g, bonus: g.bonus.filter((x) => !dropped.includes(x)) };
}
