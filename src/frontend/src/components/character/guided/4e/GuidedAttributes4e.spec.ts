// @vitest-environment happy-dom
import { afterEach, describe, expect, test, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import GuidedAttributes4e from "./GuidedAttributes4e.vue";
import { componentStubs, findButton } from "@/testing.ts";
import { SpeciesWithRegion } from "@/services/wh/core/species.ts";
import { GuidedState4e, newGuidedState4e } from "@/services/wh/character/generation/4e/guided4e.ts";
import { testCareer } from "@/services/wh/character/generation/fixtures.ts";
import { testGuidedContext4e } from "@/services/wh/character/generation/4e/fixtures4e.ts";

vi.mock("@iconify/vue", () => ({ Icon: { render: () => null } }));

enableAutoUnmount(afterEach);

// testCareer's level 1 characteristics are WS, BS and S.
const career = testCareer();

function rolled(): GuidedState4e {
  const state = newGuidedState4e();
  state.species = { chosen: SpeciesWithRegion.HumanReikland };
  state.career = { chosen: career.id };
  state.attributes.firstRolls = { WS: 2, BS: 3, S: 4, T: 5, I: 6, Ag: 7, Dex: 8, Int: 9, WP: 10, Fel: 11 };
  state.attributes.method = "inOrder";
  return state;
}

function mountStep(state: GuidedState4e) {
  const wrapper = mount(GuidedAttributes4e, {
    props: {
      state,
      "onUpdate:state": (value: GuidedState4e) => wrapper.setProps({ state: value }),
      context: testGuidedContext4e({ careers: [career] }),
    },
    global: { stubs: componentStubs },
  });
  return wrapper;
}

describe("GuidedAttributes4e", () => {
  test("5 Advances go on career characteristics, whatever the method", async () => {
    const state = rolled();
    const wrapper = mountStep(state);
    for (let i = 0; i < 5; ++i) {
      await findButton(wrapper, "Add an Advance to WS").trigger("click");
    }
    expect(state.attributes.advances.WS).toBe(5);
    expect(findButton(wrapper, "Add an Advance to BS").attributes("disabled")).toBeDefined();
    expect(wrapper.text()).toContain("Career Advances left: 0 of 5");
    // Human WS 20 + roll 2 + 5 Advances.
    expect(wrapper.text()).toContain("27");
  });

  test("the Extra Points are spread between Fate and Resilience", async () => {
    const state = rolled();
    const wrapper = mountStep(state);
    expect(wrapper.text()).toContain("Fate 2 · Resilience 4");
    expect(wrapper.text()).toContain("Fate 5 · Resilience 1");
    await wrapper.findAll("input[name=extra-points]")[1].trigger("change");
    expect(state.attributes.extraFate).toBe(1);
  });
});
