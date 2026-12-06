import { describe, expect, test } from "vitest";
import { getSelectRandomTest } from "@/testing.ts";
import { AttributeName, zeroAttributes } from "@/services/wh/core/attributes.ts";
import { advancesFit4e, randomCreationAdvances4e } from "./characteristics4e.ts";

describe("characteristics4e", () => {
  const level1 = [AttributeName.S, AttributeName.WS, AttributeName.Dex];

  test("the 5 creation Advances go on the level 1 career characteristics", () => {
    expect(randomCreationAdvances4e(level1, getSelectRandomTest(0))).toEqual({ ...zeroAttributes(), S: 5 });
    expect(randomCreationAdvances4e([], getSelectRandomTest(0))).toEqual(zeroAttributes());
  });

  test("guided Advances stay within 5 and on the level 1 career characteristics", () => {
    expect(advancesFit4e({ ...zeroAttributes(), S: 3, Dex: 2 }, level1)).toBe(true);
    expect(advancesFit4e({ ...zeroAttributes(), S: 6 }, level1)).toBe(false);
    expect(advancesFit4e({ ...zeroAttributes(), T: 1 }, level1)).toBe(false);
  });
});
