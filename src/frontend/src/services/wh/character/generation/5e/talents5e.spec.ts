import { describe, expect, test } from "vitest";
import { getSelectRandomTest } from "@/testing.ts";
import { randomCareerTalent5e } from "./talents5e.ts";

describe("talents5e", () => {
  const maxRanks = { t1: 1, t2: 2 };

  test("randomCareerTalent5e picks a talent below its maximum rank, or null", () => {
    expect(randomCareerTalent5e(["t1", "t2"], { t1: 1 }, maxRanks, getSelectRandomTest(0))).toBe("t2");
    expect(randomCareerTalent5e(["t1"], { t1: 1 }, maxRanks, getSelectRandomTest(0))).toBeNull();
  });
});
