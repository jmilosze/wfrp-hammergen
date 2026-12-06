import { describe, expect, test } from "vitest";
import {
  characteristicRolls,
  characteristicRollsValid,
  newCharacteristicRolls,
  pointSpreadValid,
} from "./characteristics.ts";

describe("characteristics", () => {
  const rolls = { WS: 2, BS: 3, S: 4, T: 5, I: 6, Ag: 7, Dex: 8, Int: 9, WP: 10, Fel: 11 };
  const start = { ...newCharacteristicRolls(), firstRolls: rolls };

  test("A keeps the first rolls in order, B rearranges the same values", () => {
    expect(characteristicRolls({ ...start, method: "inOrder" })).toEqual(rolls);
    expect(characteristicRollsValid({ ...start, method: "inOrder" }, 18)).toBe(true);
    const b = { ...start, method: "rearranged" as const, assigned: { ...rolls, WS: 11, Fel: 2 } };
    expect(characteristicRolls(b)?.WS).toBe(11);
    expect(characteristicRollsValid(b, 18)).toBe(true);
    expect(characteristicRollsValid({ ...b, assigned: { ...rolls, WS: 20 } }, 18)).toBe(false);
  });

  test("once new rolls are made, A and B are gone; C rearranges the new rolls", () => {
    const newRolls = { ...rolls, WS: 20 };
    expect(characteristicRollsValid({ ...start, method: "inOrder", newRolls }, 18)).toBe(false);
    const c = { ...start, method: "rolledAgain" as const, newRolls, assigned: { ...newRolls, WS: 11, Fel: 20 } };
    expect(characteristicRollsValid(c, 18)).toBe(true);
  });

  test("the point spread is 100 points, from 4 to the edition's maximum", () => {
    const spread = { WS: 16, BS: 4, S: 10, T: 10, I: 10, Ag: 10, Dex: 10, Int: 10, WP: 10, Fel: 10 };
    expect(pointSpreadValid(spread, 16)).toBe(true);
    expect(pointSpreadValid({ ...spread, WS: 18, BS: 2 }, 18)).toBe(false);
    expect(pointSpreadValid({ ...spread, WS: 18, S: 8 }, 16)).toBe(false);
    expect(pointSpreadValid({ ...spread, WS: 18, S: 8 }, 18)).toBe(true);
    expect(pointSpreadValid({ ...spread, WS: 15 }, 16)).toBe(false);
  });

  test("nothing is settled before a method is picked", () => {
    expect(characteristicRolls(start)).toBeNull();
    expect(characteristicRollsValid(start, 18)).toBe(false);
  });
});
