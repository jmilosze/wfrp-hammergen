import { describe, expect, test } from "vitest";
import { getRollDiceTest } from "@/testing.ts";
import { testStarSigns } from "./fixturesStarSigns.ts";
import {
  guidedStarSignChoice,
  newGuidedStarSign,
  printStarSign,
  rollStarSign,
  starSignOptions,
  starSignTalentOptions,
} from "./starSign.ts";

const groups = { t4a: ["t4a1", "t4a2"] };

describe("star signs", () => {
  test("a sign with one outcome rolls d100 only; one with several rolls d10 for the outcome", () => {
    expect(rollStarSign(testStarSigns, getRollDiceTest(50))).toEqual({ roll: 50, outcomeRoll: null, id: "big-cross" });
    expect(rollStarSign(testStarSigns, getRollDiceTest(100, 5))).toEqual({
      roll: 100,
      outcomeRoll: 5,
      id: "witchling-a",
    });
    expect(rollStarSign(testStarSigns, getRollDiceTest(51, 10))).toEqual({
      roll: 51,
      outcomeRoll: 10,
      id: "witchling-b",
    });
  });

  test("names and options tell the outcomes of a sign apart", () => {
    expect(starSignOptions(testStarSigns).map((x) => x.text)).toEqual([
      "The Big Cross",
      "The Witchling Star (A)",
      "The Witchling Star (B)",
    ]);
    expect(printStarSign(testStarSigns, "witchling-b")).toBe("The Witchling Star (B)");
    expect(printStarSign(testStarSigns, "gone")).toBe("");
  });

  test("a sign gives its talent, every member of its group, or none", () => {
    expect(starSignTalentOptions(testStarSigns, "witchling-a", groups)).toEqual(["t4b"]);
    expect(starSignTalentOptions(testStarSigns, "witchling-b", groups)).toEqual(["t4a1", "t4a2"]);
    expect(starSignTalentOptions(testStarSigns, "big-cross", groups)).toEqual([]);
  });

  test("guided creation settles once a sign (or none) is taken and a group talent is picked", () => {
    const guided = newGuidedStarSign();
    expect(guidedStarSignChoice(guided, testStarSigns, groups)).toBeNull();
    guided.starSign = "";
    expect(guidedStarSignChoice(guided, testStarSigns, groups)).toEqual({ starSign: "", talent: null });
    guided.starSign = "witchling-a";
    expect(guidedStarSignChoice(guided, testStarSigns, groups)).toEqual({ starSign: "witchling-a", talent: "t4b" });
    guided.starSign = "witchling-b";
    expect(guidedStarSignChoice(guided, testStarSigns, groups)).toBeNull();
    guided.talent = "t4a2";
    expect(guidedStarSignChoice(guided, testStarSigns, groups)).toEqual({ starSign: "witchling-b", talent: "t4a2" });
  });
});
