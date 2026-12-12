<script setup lang="ts">
import { computed, Ref, ref, watch } from "vue";
import { useRoute } from "vue-router";
import ModalWindow from "./ModalWindow.vue";
import SpinnerAnimation from "./SpinnerAnimation.vue";
import { EntryRef, EntryRoute, useEntryInfo } from "@/composables/entryInfo.ts";
import { authRequest } from "@/services/auth.ts";
import type { Variants } from "@/services/wh/core/edition.ts";
import { careerApi } from "@/services/wh/content/career.ts";
import { itemApi } from "@/services/wh/content/item.ts";
import { itemPropertyApi } from "@/services/wh/content/itemproperty.ts";
import { mutationApi } from "@/services/wh/content/mutation.ts";
import { prayerApi } from "@/services/wh/content/prayer.ts";
import { runeApi } from "@/services/wh/content/rune.ts";
import { skillApi } from "@/services/wh/content/skill.ts";
import { spellApi } from "@/services/wh/content/spell.ts";
import { talentApi } from "@/services/wh/content/talent.ts";
import { traitApi } from "@/services/wh/content/trait.ts";

interface EntryText {
  name: string;
  description: string;
}

const LOADERS: Record<EntryRoute, (id: string) => Promise<Variants<EntryText>>> = {
  career: (id: string) => careerApi(authRequest).getDocument(id),
  item: (id: string) => itemApi(authRequest).getDocument(id),
  mutation: (id: string) => mutationApi(authRequest).getDocument(id),
  prayer: (id: string) => prayerApi(authRequest).getDocument(id),
  property: (id: string) => itemPropertyApi(authRequest).getDocument(id),
  rune: (id: string) => runeApi(authRequest).getDocument(id),
  skill: (id: string) => skillApi(authRequest).getDocument(id),
  spell: (id: string) => spellApi(authRequest).getDocument(id),
  talent: (id: string) => talentApi(authRequest).getDocument(id),
  trait: (id: string) => traitApi(authRequest).getDocument(id),
};

const { openEntry } = useEntryInfo();
const pageRoute = useRoute();

const entry: Ref<EntryText | null> = ref<EntryText | null>(null);
const failed: Ref<boolean> = ref(false);

const open = computed({
  get: (): boolean => openEntry.value !== null,
  set: (value: boolean) => {
    if (!value) {
      openEntry.value = null;
    }
  },
});

watch(openEntry, async (target: EntryRef | null) => {
  if (target === null) {
    return;
  }
  entry.value = null;
  failed.value = false;
  try {
    const variants: Variants<EntryText> = await LOADERS[target.routeName](target.id);
    // A 5e character can have 4e content, which has no 5e variant.
    const found: EntryText | undefined = variants[target.edition] ?? variants["4e"];
    // Another entry may have been opened while this one loaded.
    if (openEntry.value !== target) {
      return;
    }
    if (found === undefined) {
      failed.value = true;
    } else {
      entry.value = found;
    }
  } catch {
    if (openEntry.value === target) {
      failed.value = true;
    }
  }
});

watch(
  () => pageRoute.path,
  () => {
    openEntry.value = null;
  },
);
</script>

<template>
  <ModalWindow v-model:open="open" size="xs">
    <template #header>{{ entry?.name }}</template>
    <p v-if="failed">Could not load this entry.</p>
    <p v-else-if="entry !== null" class="whitespace-pre-line wrap-anywhere">
      {{ entry.description || "No description." }}
    </p>
    <div v-else class="flex justify-center">
      <SpinnerAnimation class="w-14" />
    </div>
    <template #buttons>
      <div v-if="openEntry !== null" class="flex justify-end">
        <RouterLink
          :to="{ name: openEntry.routeName, params: { id: openEntry.id } }"
          target="_blank"
          class="font-semibold text-link hover:underline"
        >
          Open full page
        </RouterLink>
      </div>
    </template>
  </ModalWindow>
</template>
