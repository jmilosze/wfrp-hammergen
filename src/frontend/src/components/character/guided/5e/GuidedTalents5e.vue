<script setup lang="ts">
import { computed } from "vue";
import GuidedTalents from "@/components/character/guided/GuidedTalents.vue";
import {
  GuidedContext5e,
  GuidedState5e,
  guidedTalentsContext5e,
} from "@/services/wh/character/generation/5e/guided5e.ts";
import GuidedMagicNote5e from "./GuidedMagicNote5e.vue";

// Step 5 (pp. 23, 39): the species talents and one level 1 career talent.
const props = defineProps<{ context: GuidedContext5e }>();
const state = defineModel<GuidedState5e>("state", { required: true });

const tctx = computed(() => guidedTalentsContext5e(state.value, props.context));
</script>

<template>
  <GuidedTalents v-model:talents="state.talents" :context="tctx" />
  <GuidedMagicNote5e />
</template>
