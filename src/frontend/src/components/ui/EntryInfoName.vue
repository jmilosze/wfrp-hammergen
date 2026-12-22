<script setup lang="ts">
import type { EntryRoute } from "@/composables/entryInfo.ts";
import { useOpenEntry } from "@/composables/entryInfo.ts";

// The name of a content entry in plain text; clicking it opens the quick info popup. The dotted underline shows it
// without hovering and differs from links that leave the page.
const props = defineProps<{ routeName: EntryRoute; id?: string }>();

const openEntry = useOpenEntry();
</script>

<template>
  <button
    v-if="id"
    type="button"
    class="cursor-help text-left underline decoration-dotted decoration-1 underline-offset-4 hover:decoration-solid print:no-underline"
    @click="openEntry(props.routeName, id)"
  >
    <slot />
  </button>
  <slot v-else />
</template>
