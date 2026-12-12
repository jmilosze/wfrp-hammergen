// @vitest-environment happy-dom
import { afterEach, describe, expect, test, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import CharacterStarSign from "./CharacterStarSign.vue";
import { componentStubs } from "@/testing.ts";
import { testStarSigns } from "@/services/wh/character/fixturesStarSigns.ts";
import { Talent } from "@/services/wh/content/talent.ts";

vi.mock("@iconify/vue", () => ({ Icon: { render: () => null } }));

enableAutoUnmount(afterEach);

function mountStarSign(starSign: string) {
  return mount(CharacterStarSign, {
    props: {
      modelValue: starSign,
      starSigns: testStarSigns,
      talents: [new Talent({ id: "t4a", name: "Petty Magic" }), new Talent({ id: "t4b", name: "Second Sight" })],
    },
    global: { stubs: componentStubs },
  });
}

describe("CharacterStarSign", () => {
  test("changing the sign says which talent ranks to change by hand", async () => {
    const wrapper = mountStarSign("witchling-a");
    await wrapper.find("select").setValue("witchling-b");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["witchling-b"]);
    expect(wrapper.text()).toContain("remove the rank of Second Sight the old sign gave and add a rank of Petty Magic");
  });

  test("a sign without a talent after one without needs no warning", async () => {
    const wrapper = mountStarSign("");
    await wrapper.find("select").setValue("big-cross");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["big-cross"]);
    expect(wrapper.text()).not.toContain("talents don't change");
  });
});
