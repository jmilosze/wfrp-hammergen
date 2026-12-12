<script setup lang="ts">
import { computed } from "vue";
import { characteristicList, getAttributeValue, printAttributeName } from "@/services/wh/core/attributes.ts";
import { printSpeciesWithRegion } from "@/services/wh/core/species.ts";
import {
  guidedBonusXp4e,
  guidedCareer4e,
  GuidedContext4e,
  guidedPreview4e,
  guidedSpecies4e,
  GuidedState4e,
  guidedTalentsContext4e,
} from "@/services/wh/character/generation/4e/guided4e.ts";
import { guidedSpeciesTalents, speciesTalentRows } from "@/services/wh/character/generation/shared/talents.ts";

// The character so far, beside the step: only what the player chose or rolled, with the bonus XP the rolls earned, and
// the characteristics once rolled.
const props = defineProps<{ state: GuidedState4e; context: GuidedContext4e }>();

const species = computed(() => guidedSpecies4e(props.state));
const career = computed(() => guidedCareer4e(props.state, props.context));
const bonusXp = computed(() => {
  const xp = guidedBonusXp4e(props.state);
  return xp.species + xp.career + xp.attributes + xp.starSign;
});
const skillName = (id: string) => props.context.skills.find((x) => x.id === id)?.name ?? id;
// The species skills picked (a group's pick is its specialisation; one not yet picked is left out).
const speciesSkills = computed(() =>
  Object.values(props.state.skills.species)
    .filter((x) => x.skill !== "")
    .map((x) => `${skillName(x.skill)} +${x.advances}`),
);
// The career skills that got Advances.
const careerSkills = computed(() =>
  Object.entries(props.state.skills.advances).map(([id, count]) => `${skillName(id)} +${count}`),
);
const talentName = (id: string) => props.context.talents.find((x) => x.id === id)?.name ?? id;
// The species talents settled so far (a choice, a group's member or a Random Talent not yet made is left out).
const speciesTalents = computed(() =>
  guidedSpeciesTalents(speciesTalentRows(props.state.talents, guidedTalentsContext4e(props.state, props.context))).map(
    talentName,
  ),
);
const careerTalent = computed(() =>
  props.state.talents.career === null ? null : talentName(props.state.talents.career),
);
const rolled = computed(() => props.state.attributes.method !== null);
const previewCharacter = computed(() => guidedPreview4e(props.state, props.context));
const attributes = computed(() => previewCharacter.value?.getTotalAttributes() ?? null);
</script>

<template>
  <div class="flex flex-col gap-2 rounded border border-neutral-300 bg-white p-3 text-sm">
    <div class="font-semibold">Your character so far</div>
    <p v-if="species === null" class="text-neutral-700">It takes shape here as you go.</p>
    <template v-else>
      <div>
        {{ printSpeciesWithRegion(species) }}<template v-if="career !== null"> · {{ career.name }}</template>
        <div v-if="bonusXp > 0" class="text-neutral-700">+{{ bonusXp }} XP</div>
        <div v-if="previewCharacter !== null">
          Fate {{ previewCharacter.fate }} · Resilience {{ previewCharacter.resilience }}
          <template v-if="rolled"> · Wounds {{ previewCharacter.getWounds() }}</template>
        </div>
      </div>
      <table v-if="rolled && attributes !== null" class="w-full text-center tabular-nums">
        <tbody>
          <tr>
            <th v-for="att in characteristicList.slice(0, 5)" :key="att" class="font-semibold">
              {{ printAttributeName(att) }}
            </th>
          </tr>
          <tr>
            <td v-for="att in characteristicList.slice(0, 5)" :key="att">{{ getAttributeValue(att, attributes) }}</td>
          </tr>
          <tr>
            <th v-for="att in characteristicList.slice(5)" :key="att" class="font-semibold">
              {{ printAttributeName(att) }}
            </th>
          </tr>
          <tr>
            <td v-for="att in characteristicList.slice(5)" :key="att">{{ getAttributeValue(att, attributes) }}</td>
          </tr>
        </tbody>
      </table>
      <div v-if="speciesSkills.length > 0">
        <span class="font-semibold">Species skills:</span> {{ speciesSkills.join(", ") }}
      </div>
      <div v-if="careerSkills.length > 0">
        <span class="font-semibold">Career skills:</span> {{ careerSkills.join(", ") }}
      </div>
      <div v-if="speciesTalents.length > 0">
        <span class="font-semibold">Species talents:</span> {{ speciesTalents.join(", ") }}
      </div>
      <div v-if="careerTalent !== null"><span class="font-semibold">Career talent:</span> {{ careerTalent }}</div>
    </template>
  </div>
</template>
