// @vitest-environment happy-dom
import { afterEach, describe, expect, test, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import GuidedSkills4e from "./GuidedSkills4e.vue";
import { componentStubs, findButton } from "@/testing.ts";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { GuidedState4e, newGuidedState4e } from "@/services/wh/character/generation/4e/guided4e.ts";
import { testCareer } from "@/services/wh/character/generation/fixtures.ts";
import { testGuidedContext4e } from "@/services/wh/character/generation/4e/fixtures4e.ts";

vi.mock("@iconify/vue", () => ({ Icon: { render: () => null } }));

enableAutoUnmount(afterEach);

// Human species skills: sp1–sp8; testCareer's level 1 skills: s1–s10.
const career = testCareer();
const context = testGuidedContext4e({ careers: [career] });

function ready(): GuidedState4e {
  const state = newGuidedState4e();
  state.species = { chosen: SpeciesWithRegion.HumanReikland };
  state.career = { chosen: career.id };
  return state;
}

function mountStep(state: GuidedState4e) {
  const wrapper = mount(GuidedSkills4e, {
    props: { state, "onUpdate:state": (value: GuidedState4e) => wrapper.setProps({ state: value }), context },
    global: { stubs: componentStubs },
  });
  return wrapper;
}

describe("GuidedSkills4e", () => {
  test("three species skills take 5 Advances, then +5 is no longer offered", async () => {
    const state = ready();
    const wrapper = mountStep(state);
    const selects = wrapper.findAll("select");
    for (let i = 0; i < 3; ++i) {
      await selects[i].setValue("5");
    }
    await selects[3].setValue("3");
    expect(state.skills.species).toEqual({
      sp1: { skill: "sp1", advances: 5 },
      sp2: { skill: "sp2", advances: 5 },
      sp3: { skill: "sp3", advances: 5 },
      sp4: { skill: "sp4", advances: 3 },
    });
    expect(selects[4].find("option[value='5']").attributes("disabled")).toBeDefined();
    expect(wrapper.text()).toContain("Picked: 3 of 3 at +5, 1 of 3 at +3.");
  });

  test("career Advances stop at 10 per skill and at 40", async () => {
    const state = ready();
    const wrapper = mountStep(state);
    await wrapper.find("input[aria-label='s1 Advances']").setValue("12");
    expect(state.skills.advances.s1).toBe(10);
    for (const skill of ["s2", "s3", "s4"]) {
      await wrapper.find(`input[aria-label='${skill} Advances']`).setValue("10");
    }
    expect(findButton(wrapper, "Add an Advance to s5").attributes("disabled")).toBeDefined();
    expect(wrapper.text()).toContain("Advances left: 0 of 40");
  });
});
