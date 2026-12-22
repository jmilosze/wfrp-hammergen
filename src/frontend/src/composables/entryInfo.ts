import { computed, ComputedRef, inject, InjectionKey, provide, Ref, ref } from "vue";
import type { RouteName } from "@/router.ts";
import { useEdition } from "./edition.ts";
import type { Edition } from "@/services/wh/core/edition.ts";

// Routes of the content types that have a quick info popup.
const ENTRY_ROUTES = [
  "career",
  "item",
  "mutation",
  "prayer",
  "property",
  "rune",
  "skill",
  "spell",
  "talent",
  "trait",
] as const satisfies readonly RouteName[];

export type EntryRoute = (typeof ENTRY_ROUTES)[number];

export interface EntryRef {
  routeName: EntryRoute;
  id: string;
  edition: Edition;
}

export function asEntryRoute(routeName: RouteName | undefined): EntryRoute | undefined {
  return ENTRY_ROUTES.find((x: EntryRoute) => x === routeName);
}

// The entry shown in the popup, null while it is closed. One popup serves the whole app.
const openEntry: Ref<EntryRef | null> = ref<EntryRef | null>(null);

export function useEntryInfo() {
  return { openEntry };
}

const ENTRY_EDITION: InjectionKey<Ref<Edition | undefined>> = Symbol("entryEdition");

// A character page shows entries in its character's edition, not the one selected for content lists.
export function provideEntryEdition(edition: Ref<Edition | undefined>): void {
  provide(ENTRY_EDITION, edition);
}

export function useEntryEdition(): ComputedRef<Edition> {
  const { edition } = useEdition();
  const provided: Ref<Edition | undefined> | null = inject(ENTRY_EDITION, null);
  return computed((): Edition => provided?.value ?? edition.value);
}

export function useOpenEntry(): (routeName: EntryRoute, id: string) => void {
  const edition: ComputedRef<Edition> = useEntryEdition();
  return (routeName: EntryRoute, id: string): void => {
    openEntry.value = { routeName: routeName, id: id, edition: edition.value };
  };
}
