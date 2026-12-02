import { describe, expect, test } from "vitest";
import { detailsNotes4e, guidedDetailsValid4e, newGuidedDetails4e } from "./details4e.ts";

describe("details4e", () => {
  test("the motivation, the ambitions and the background become the notes, leaving out what is empty", () => {
    const details = {
      ...newGuidedDetails4e(),
      motivation: " Greed ",
      shortTermAmbition: "Pay off a debt",
      partyLongTermAmbition: "Clear the old mill",
      background: "Grew up in Ubersreik.",
    };
    expect(detailsNotes4e(details)).toBe(
      "Motivation: Greed\nShort-term ambition: Pay off a debt\nParty long-term ambition: Clear the old mill\n\n" +
        "Grew up in Ubersreik.",
    );
    expect(detailsNotes4e({ ...newGuidedDetails4e(), background: "Grew up in Ubersreik." })).toBe(
      "Grew up in Ubersreik.",
    );
    expect(detailsNotes4e(newGuidedDetails4e())).toBe("");
  });

  test("needs a name that fits the field", () => {
    expect(guidedDetailsValid4e(newGuidedDetails4e())).toBe(false);
    expect(guidedDetailsValid4e({ ...newGuidedDetails4e(), name: "Anna" })).toBe(true);
    expect(guidedDetailsValid4e({ ...newGuidedDetails4e(), name: "<Anna>" })).toBe(false);
  });
});
