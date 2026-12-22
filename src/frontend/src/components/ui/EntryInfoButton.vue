<script setup lang="ts">
import { computed, ComputedRef } from "vue";
import { Icon } from "@iconify/vue";
import type { RouteName } from "@/router.ts";
import { asEntryRoute, EntryRoute, useOpenEntry } from "@/composables/entryInfo.ts";

// A small question mark that opens a popup about a content entry, for names that already do something when clicked
// (see EntryInfoName). Renders nothing for other routes or without an id.
const props = defineProps<{ routeName?: RouteName; id?: string }>();

const route: ComputedRef<EntryRoute | undefined> = computed(() => asEntryRoute(props.routeName));
const openEntry = useOpenEntry();

function open(): void {
  if (route.value !== undefined && props.id) {
    openEntry(route.value, props.id);
  }
}
</script>

<template>
  <!-- Raised to the top like a superscript; the padding and negative margin give a larger tap target. -->
  <button
    v-if="route !== undefined && id"
    type="button"
    aria-label="Quick info"
    class="relative z-10 inline-flex align-super cursor-help rounded-full p-1 -my-1 text-neutral-500 hover:text-neutral-900 print:hidden"
    @click.stop.prevent="open"
  >
    <Icon icon="lucide:circle-help" class="size-4" />
  </button>
</template>
