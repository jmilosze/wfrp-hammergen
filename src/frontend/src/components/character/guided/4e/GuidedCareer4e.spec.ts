// @vitest-environment happy-dom
import { afterEach, describe, expect, test, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import GuidedCareer4e from "./GuidedCareer4e.vue";
import { buttonNames, componentStubs, findButton } from "@/testing.ts";
import { Species, SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { GuidedState4e, newGuidedState4e } from "@/services/wh/character/generation/4e/guided4e.ts";
import { genProps4e, testGuidedContext4e } from "@/services/wh/character/generation/4e/fixtures4e.ts";
import { testCareer } from "@/services/wh/character/generation/fixtures.ts";

vi.mock("@iconify/vue", () => ({ Icon: { render: () => null } }));

enableAutoUnmount(afterEach);

const soldier = testCareer();
soldier.name = "Soldier";
soldier.species = [Species.Human];
const generationProps = {
  ...genProps4e,
  careerTable: { [SpeciesWithRegion.HumanReikland]: [{ id: soldier.id, minRoll: 1, maxRoll: 101 }] },
};

function mountStep(state: GuidedState4e) {
  const wrapper = mount(GuidedCareer4e, {
    props: {
      state,
      "onUpdate:state": (value: GuidedState4e) => wrapper.setProps({ state: value }),
      context: testGuidedContext4e({ careers: [soldier], generationProps }),
    },
    global: { stubs: componentStubs },
  });
  return wrapper;
}

function withSpecies(species: SpeciesWithRegion): GuidedState4e {
  const state = newGuidedState4e();
  state.species = { chosen: species };
  return state;
}

describe("GuidedCareer4e", () => {
  test("the first roll can be kept for 50 XP, one of three for 25 XP", async () => {
    const state = withSpecies(SpeciesWithRegion.HumanReikland);
    const wrapper = mountStep(state);
    await findButton(wrapper, "Roll").trigger("click");
    await findButton(wrapper, "Keep").trigger("click");
    expect(state.career).toEqual({ fromRoll: 0 });
    expect(wrapper.text()).toContain("+50 XP for keeping the roll");
    await findButton(wrapper, "Roll two more").trigger("click");
    expect(state.career).toBeNull();
    await wrapper
      .findAll("button")
      .filter((x) => x.text() === "Keep")[2]
      .trigger("click");
    expect(wrapper.text()).toContain("+25 XP for keeping the roll");
  });

  test("a species without a column on the table can only choose", async () => {
    const state = withSpecies(SpeciesWithRegion.HumanMiddenheim);
    const wrapper = mountStep(state);
    expect(buttonNames(wrapper)).not.toContain("Roll");
    expect(wrapper.text()).toContain("Human (Middenheim) has no column on the table");
    await wrapper.findAll("select")[1].setValue(soldier.id);
    expect(state.career).toEqual({ chosen: soldier.id });
    expect(wrapper.text()).not.toContain("XP for keeping");
  });
});
