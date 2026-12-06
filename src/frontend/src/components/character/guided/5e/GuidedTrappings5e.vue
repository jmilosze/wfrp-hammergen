<script setup lang="ts">
import { computed } from "vue";
import GuidedTrappings from "@/components/character/guided/GuidedTrappings.vue";
import {
  GuidedContext5e,
  GuidedState5e,
  guidedTrappingsContext5e,
} from "@/services/wh/character/generation/5e/guided5e.ts";

// Step 6 (pp. 36, 39): the class and career trappings, the level 2 bonus trappings of the career roll and the wealth.
const props = defineProps<{ context: GuidedContext5e }>();
const state = defineModel<GuidedState5e>("state", { required: true });

const tctx = computed(() => guidedTrappingsContext5e(state.value, props.context));
</script>

<template>
  <GuidedTrappings v-model:trappings="state.trappings" :context="tctx" />
</template>
