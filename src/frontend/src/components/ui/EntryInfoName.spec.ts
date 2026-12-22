// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import EntryInfoName from "./EntryInfoName.vue";
import { useEntryInfo } from "@/composables/entryInfo.ts";

enableAutoUnmount(afterEach);

const { openEntry } = useEntryInfo();

beforeEach(() => {
  openEntry.value = null;
});

describe("EntryInfoName", () => {
  test("clicking the name opens the entry", async () => {
    const wrapper = mount(EntryInfoName, { props: { routeName: "talent", id: "t1" }, slots: { default: "Doomed" } });

    await wrapper.find("button").trigger("click");

    expect(openEntry.value).toMatchObject({ routeName: "talent", id: "t1" });
  });

  test("without an id the name is plain text", () => {
    const wrapper = mount(EntryInfoName, { props: { routeName: "talent" }, slots: { default: "Doomed" } });

    expect(wrapper.find("button").exists()).toBe(false);
    expect(wrapper.text()).toBe("Doomed");
  });
});
