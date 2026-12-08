import { StarSign } from "./starSign.ts";
import { zeroAttributes } from "@/services/wh/core/attributes.ts";

// A Star Sign Table of two signs: one without a talent (01–50) and one with two outcomes on the d10 (51–00).
export const testStarSigns: StarSign[] = [
  {
    name: "The Big Cross",
    minRoll: 1,
    maxRoll: 51,
    outcomes: [
      {
        id: "big-cross",
        name: "",
        minRoll: 1,
        maxRoll: 11,
        attributes: { ...zeroAttributes(), S: 2, WP: 2, I: -3 },
        talent: "",
      },
    ],
  },
  {
    name: "The Witchling Star",
    minRoll: 51,
    maxRoll: 101,
    outcomes: [
      {
        id: "witchling-a",
        name: "A",
        minRoll: 1,
        maxRoll: 6,
        attributes: { ...zeroAttributes(), S: -3 },
        talent: "t4b",
      },
      {
        id: "witchling-b",
        name: "B",
        minRoll: 6,
        maxRoll: 11,
        attributes: { ...zeroAttributes(), S: -5 },
        talent: "t4a",
      },
    ],
  },
];
