<script setup lang="ts">
import { computed } from "vue";
import GuidedCharacteristics from "@/components/character/guided/GuidedCharacteristics.vue";
import { getCareerAttributesByLevel } from "@/services/wh/content/career.ts";
import { getSpeciesAttributes5e } from "@/services/wh/character/rules/rules5e.ts";
import { CharacteristicsMethod } from "@/services/wh/character/generation/shared/characteristics.ts";
import {
  CREATION_CHARACTERISTIC_POINTS_5E,
  POINT_SPREAD_MAX_5E,
} from "@/services/wh/character/generation/5e/characteristics5e.ts";
import {
  GuidedContext5e,
  guidedCareer5e,
  GuidedState5e,
  guidedSpecies5e,
} from "@/services/wh/character/generation/5e/guided5e.ts";

// Step 3 (p. 38): A: the rolls kept in order plus up to 6 points over the three level 1 career characteristics; B:
// rearranged plus up to 3 points; C: ten new rolls assigned freely, or D: 100 points spread (4–16 each), with no
// points.
const props = defineProps<{ context: GuidedContext5e }>();
const state = defineModel<GuidedState5e>("state", { required: true });

const species = computed(() => guidedSpecies5e(state.value));
const level1 = computed(() => {
  const career = guidedCareer5e(state.value, props.context);
  return career === null ? [] : getCareerAttributesByLevel(career)[0];
});
const speciesValues = computed(() => (species.value === null ? null : getSpeciesAttributes5e(species.value)));
// No points when the career has no level 1 characteristics to put them on.
const pointLimit = computed(() => {
  const method = state.value.characteristics.method;
  return method === null || level1.value.length === 0 ? 0 : CREATION_CHARACTERISTIC_POINTS_5E[method];
});

const METHODS: { method: CharacteristicsMethod; label: string }[] = [
  { method: "inOrder", label: "A. Keep the rolls in order and add up to 6 points to your career characteristics" },
  { method: "rearranged", label: "B. Rearrange the rolls and add up to 3 points to your career characteristics" },
  { method: "rolledAgain", label: "C. Roll ten new values and arrange them as you like" },
  { method: "pointSpread", label: "D. Spread 100 points instead (4 to 16 each)" },
];
</script>

<template>
  <GuidedCharacteristics
    v-model:rolls="state.characteristics"
    v-model:points="state.characteristics.points"
    :speciesValues="speciesValues"
    :level1="level1"
    :methods="METHODS"
    :pointLimit="pointLimit"
    :pointNames="{ one: 'a point', many: 'points' }"
    :spreadMax="POINT_SPREAD_MAX_5E"
  >
    <p>
      Roll 2d10 for every characteristic, then retain the rolls in order (A) or rearrange them (B). You can roll again
      and rearrange as you like (C), but this will <b class="font-semibold">permanently disable choices A and B</b>.
      Alternatively, manually distribute 100 points (D). Keeping first rolls of Species, Career, and Characteristics,
      increase your Fate by 1.
    </p>
  </GuidedCharacteristics>
</template>
