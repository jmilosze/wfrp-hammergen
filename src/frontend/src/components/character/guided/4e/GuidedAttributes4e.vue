<script setup lang="ts">
import { computed } from "vue";
import FormRadio from "@/components/form/FormRadio.vue";
import GuidedCharacteristics from "@/components/character/guided/GuidedCharacteristics.vue";
import { getSpeciesAttributes4e } from "@/services/wh/character/rules/rules4e.ts";
import { CharacteristicsMethod } from "@/services/wh/character/generation/shared/characteristics.ts";
import {
  CREATION_CHARACTERISTIC_ADVANCES_4E,
  POINT_SPREAD_MAX_4E,
} from "@/services/wh/character/generation/4e/characteristics4e.ts";
import { fateResilience4e, speciesFateResilience4e } from "@/services/wh/character/generation/4e/fate4e.ts";
import {
  GuidedContext4e,
  guidedLevel1Attributes4e,
  GuidedState4e,
  guidedSpecies4e,
} from "@/services/wh/character/generation/4e/guided4e.ts";

// Step 3 (p. 33): the characteristics (A: the rolls in order, +50 XP; B: rearranged, +25 XP; C: ten new rolls
// assigned freely, or D: 100 points spread, 4–18 each), 5 Advances over the three level 1 career characteristics, and
// the species' Extra Points spread between Fate and Resilience.
const props = defineProps<{ context: GuidedContext4e }>();
const state = defineModel<GuidedState4e>("state", { required: true });

const species = computed(() => guidedSpecies4e(state.value));
const level1 = computed(() => guidedLevel1Attributes4e(state.value, props.context));
const speciesValues = computed(() => (species.value === null ? null : getSpeciesAttributes4e(species.value)));
// No Advances when the career has no level 1 characteristics to put them on.
const advanceLimit = computed(() =>
  state.value.attributes.method === null || level1.value.length === 0 ? 0 : CREATION_CHARACTERISTIC_ADVANCES_4E,
);

const METHODS: { method: CharacteristicsMethod; label: string }[] = [
  { method: "inOrder", label: "A. Keep the rolls in order (+50 XP)" },
  { method: "rearranged", label: "B. Rearrange the rolls (+25 XP)" },
  { method: "rolledAgain", label: "C. Roll ten new values and arrange them as you like" },
  { method: "pointSpread", label: "D. Spread 100 points instead (4 to 18 each)" },
];

// Each way to spread the Extra Points: how many go on Fate, and the Fate and Resilience it gives.
const extraOptions = computed(() => {
  if (species.value === null) {
    return [];
  }
  const speciesValue = species.value;
  return Array.from({ length: speciesFateResilience4e(speciesValue).extra + 1 }, (_, extraFate) => ({
    extraFate,
    ...fateResilience4e(speciesValue, extraFate),
  }));
});
</script>

<template>
  <GuidedCharacteristics
    v-model:rolls="state.attributes"
    v-model:points="state.attributes.advances"
    :speciesValues="speciesValues"
    :level1="level1"
    :methods="METHODS"
    :pointLimit="advanceLimit"
    :pointNames="{ one: 'an Advance', many: 'Advances' }"
    :spreadMax="POINT_SPREAD_MAX_4E"
  >
    <p>
      Roll 2d10 for every characteristic, then keep the rolls in order (A) or rearrange them (B). You can roll again and
      rearrange as you like (C), but this will <b class="font-semibold">permanently disable choices A and B</b>.
      Alternatively, manually distribute 100 points (D). Then put 5 Advances on your career characteristics.
    </p>
  </GuidedCharacteristics>
  <section v-if="extraOptions.length > 0" class="flex flex-col gap-2 border-t border-neutral-300 pt-4 mt-2">
    <h4 class="text-lg font-semibold">Fate and Resilience</h4>
    <p>
      Spread your species' {{ extraOptions.length - 1 }} Extra
      {{ extraOptions.length === 2 ? "Point" : "Points" }} between Fate and Resilience. Fortune starts equal to Fate,
      Resolve to Resilience.
    </p>
    <fieldset class="flex flex-col gap-1">
      <legend class="sr-only">Extra Points</legend>
      <label v-for="x in extraOptions" :key="x.extraFate" class="flex items-center gap-2">
        <FormRadio
          name="extra-points"
          :checked="state.attributes.extraFate === x.extraFate"
          @change="state.attributes.extraFate = x.extraFate"
        />
        Fate {{ x.fate }} · Resilience {{ x.resilience }}
      </label>
    </fieldset>
  </section>
</template>
