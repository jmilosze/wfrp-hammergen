// 4e details in guided creation (pp. 37–42): name, description, motivation, ambitions, the party's ambitions and the
// background. The character has no fields for them yet (HG-7), so all but the name and description go into the notes.
import { validLongDescFn, validShortDescFn } from "@/services/wh/core/validators.ts";

export interface GuidedDetails4e {
  name: string;
  description: string;
  motivation: string;
  shortTermAmbition: string;
  longTermAmbition: string;
  partyShortTermAmbition: string;
  partyLongTermAmbition: string;
  background: string;
}

export function newGuidedDetails4e(): GuidedDetails4e {
  return {
    name: "",
    description: "",
    motivation: "",
    shortTermAmbition: "",
    longTermAmbition: "",
    partyShortTermAmbition: "",
    partyLongTermAmbition: "",
    background: "",
  };
}

// detailsNotes4e writes the motivation, the ambitions and the background as the character's notes, leaving out what is
// empty.
export function detailsNotes4e(details: GuidedDetails4e): string {
  const lines = [
    ["Motivation", details.motivation],
    ["Short-term ambition", details.shortTermAmbition],
    ["Long-term ambition", details.longTermAmbition],
    ["Party short-term ambition", details.partyShortTermAmbition],
    ["Party long-term ambition", details.partyLongTermAmbition],
  ]
    .filter(([, text]) => text.trim() !== "")
    .map(([label, text]) => `${label}: ${text.trim()}`);
  return [lines.join("\n"), details.background.trim()].filter((x) => x !== "").join("\n\n");
}

// The step needs a name; every text must also fit the character's fields.
export function guidedDetailsValid4e(details: GuidedDetails4e): boolean {
  return (
    details.name.trim() !== "" &&
    validShortDescFn(details.name).valid &&
    validLongDescFn(details.description).valid &&
    validLongDescFn(detailsNotes4e(details)).valid
  );
}
