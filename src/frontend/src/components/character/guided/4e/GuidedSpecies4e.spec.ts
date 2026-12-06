// @vitest-environment happy-dom
import { afterEach, describe, expect, test, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import GuidedSpecies4e from "./GuidedSpecies4e.vue";
import { componentStubs, findButton } from "@/testing.ts";
import { Species, SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { GuidedState4e, newGuidedState4e } from "@/services/wh/character/generation/4e/guided4e.ts";
import { testGuidedContext4e } from "@/services/wh/character/generation/4e/fixtures4e.ts";

vi.mock("@iconify/vue", () => ({ Icon: { render: () => null } }));

enableAutoUnmount(afterEach);

function mountStep(state: GuidedState4e) {
  const wrapper = mount(GuidedSpecies4e, {
    props: {
      state,
      "onUpdate:state": (value: GuidedState4e) => wrapper.setProps({ state: value }),
      context: testGuidedContext4e(),
    },
    global: { stubs: componentStubs },
  });
  return wrapper;
}

describe("GuidedSpecies4e", () => {
  test("a kept first roll is the species and gives 20 XP", async () => {
    const state = newGuidedState4e();
    state.speciesRolls = [{ roll: 12, species: SpeciesWithRegion.HumanReikland }];
    const wrapper = mountStep(state);
    await findButton(wrapper, "Keep").trigger("click");
    expect(state.species).toEqual({ fromRoll: 0 });
    expect(wrapper.text()).toContain("Fate 2 · Resilience 1 · Extra Points 3");
    expect(wrapper.text()).toContain("+20 XP for keeping the roll");
  });

  test("choosing a species takes its default region, and a region can be picked, without XP", async () => {
    const state = newGuidedState4e();
    const wrapper = mountStep(state);
    await wrapper.find("select").setValue(String(Species.Human));
    expect(state.species).toEqual({ chosen: SpeciesWithRegion.HumanReikland });
    await wrapper.findAll("select")[1].setValue(SpeciesWithRegion.HumanMiddenheim);
    expect(state.species).toEqual({ chosen: SpeciesWithRegion.HumanMiddenheim });
    expect(wrapper.text()).toContain("Human (Middenheim)");
    expect(wrapper.text()).not.toContain("XP for keeping");
  });
});
