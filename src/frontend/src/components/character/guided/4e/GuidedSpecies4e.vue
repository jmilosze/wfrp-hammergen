<script setup lang="ts">
import { computed, ref } from "vue";
import EntryInfoName from "@/components/ui/EntryInfoName.vue";
import AppButton from "@/components/ui/AppButton.vue";
import SheetTable from "@/components/sheet/SheetTable.vue";
import SheetSelect from "@/components/sheet/SheetSelect.vue";
import SheetCell from "@/components/sheet/SheetCell.vue";
import {
  getDefaultSpeciesWithRegion,
  getSpeciesFromSpeciesWithRegion,
  getSpeciesWithRegionList,
  printSpeciesName,
  printSpeciesRegion,
  printSpeciesWithRegion,
  Species,
  speciesList,
  SpeciesWithRegion,
} from "@/services/wh/core/species.ts";
import { getMovement4e } from "@/services/wh/character/rules/rules4e.ts";
import { speciesFateResilience4e } from "@/services/wh/character/generation/4e/fate4e.ts";
import { speciesBonusXp4e } from "@/services/wh/character/generation/4e/experience4e.ts";
import { rollSpecies } from "@/services/wh/character/generation/shared/species.ts";
import { GuidedContext4e, GuidedState4e, guidedSpecies4e } from "@/services/wh/character/generation/4e/guided4e.ts";
import { RANDOM_TALENT, speciesTalentEntries } from "@/services/wh/character/generation/shared/talents.ts";

// Step 1 (p. 24): roll on the Species Table once, or choose a species and its region. Keeping the roll gives +20 XP;
// a region or a species the table doesn't have can only be chosen.
const props = defineProps<{ context: GuidedContext4e }>();
const state = defineModel<GuidedState4e>("state", { required: true });

const species = computed(() => guidedSpecies4e(state.value));
const chosen = computed(() =>
  state.value.species !== null && "chosen" in state.value.species ? state.value.species.chosen : null,
);

// Choosing: a species, then one of its regions. The species only narrows the region list until a region is chosen.
const browsedSpecies = ref<Species | null>(null);
const chosenSpecies = computed({
  get: (): Species | null =>
    browsedSpecies.value ?? (chosen.value === null ? null : getSpeciesFromSpeciesWithRegion(chosen.value)),
  set: (value: Species | null) => {
    browsedSpecies.value = value;
    state.value.species = value === null ? null : { chosen: getDefaultSpeciesWithRegion(value) };
  },
});
const speciesOpts = [{ text: "—", value: null }, ...speciesList.map((x) => ({ text: printSpeciesName(x), value: x }))];
const regionOpts = computed(() =>
  chosenSpecies.value === null
    ? []
    : getSpeciesWithRegionList(chosenSpecies.value).map((x) => ({ text: printSpeciesRegion(x), value: x })),
);
const chosenRegion = computed({
  get: () => chosen.value,
  set: (value: SpeciesWithRegion | null) => {
    if (value !== null) {
      state.value.species = { chosen: value };
    }
  },
});

// The roll, once made (one roll only), and its score as the book writes it (01–00).
const rolled = computed(() => state.value.speciesRolls.at(0));
const rollText = computed(() =>
  rolled.value === undefined ? "" : rolled.value.roll === 100 ? "00" : String(rolled.value.roll).padStart(2, "0"),
);

function roll() {
  state.value.speciesRolls = [...state.value.speciesRolls, rollSpecies()];
}

function keep() {
  browsedSpecies.value = null;
  state.value.species = { fromRoll: 0 };
}

const kept = computed(() => state.value.species !== null && "fromRoll" in state.value.species);
const bonusXp = computed(() =>
  state.value.species === null ? 0 : speciesBonusXp4e(state.value.speciesRolls, state.value.species),
);
const fateResilience = computed(() => (species.value === null ? null : speciesFateResilience4e(species.value)));
const skillName = (id: string) => props.context.skills.find((x) => x.id === id)?.name ?? id;
const talentName = (id: string) => props.context.talents.find((x) => x.id === id)?.name ?? id;

const skillIds = computed(() =>
  species.value === null ? [] : (props.context.generationProps.speciesSkills[species.value] ?? []),
);
// The Random Talents are counted ("2 Random Talents") rather than listed one by one.
const talentEntries = computed(() =>
  species.value === null ? [] : speciesTalentEntries(props.context.generationProps.speciesTalents[species.value] ?? []),
);
const namedTalents = computed(() =>
  talentEntries.value.filter((x) => !(x.options.length === 1 && x.options[0] === RANDOM_TALENT)),
);
const randomTalents = computed(() => {
  const count = talentEntries.value.length - namedTalents.value.length;
  return count === 0 ? "" : count === 1 ? "1 Random Talent" : `${count} Random Talents`;
});
</script>

<template>
  <p>
    Roll on the Species Table, or choose a species. If you keep your roll, you get 20 XP. A region (such as Human
    (Middenheim)), a Gnome or an Ogre can only be chosen.
  </p>
  <!-- Narrow labels, so the roll, the species and Keep fit beside Roll on a phone. -->
  <SheetTable class="!font-sans [&_[data-sheet-label]]:min-w-24">
    <SheetCell title="Roll">
      <!-- The Roll button is the label; once rolled it shows the score. -->
      <template #label>
        <AppButton v-if="rolled === undefined" class="w-full" icon="lucide:dices" @click="roll">Roll</AppButton>
        <AppButton v-else class="w-full" icon="lucide:dices" disabled :aria-label="`Rolled ${rollText}`">
          {{ rollText }}
        </AppButton>
      </template>
      <div v-if="rolled !== undefined" class="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span class="whitespace-nowrap">{{ printSpeciesWithRegion(rolled.species) }}</span>
        <span v-if="kept" class="ml-auto font-semibold">Kept</span>
        <AppButton v-else class="ml-auto" icon="lucide:check" @click="keep">Keep</AppButton>
      </div>
    </SheetCell>
    <SheetSelect v-model="chosenSpecies" title="Or choose" :options="speciesOpts" />
    <SheetSelect v-if="regionOpts.length > 1" v-model="chosenRegion" title="Region/Group" :options="regionOpts" />
  </SheetTable>
  <div
    v-if="species !== null && fateResilience !== null"
    class="p-4 border-l-4 border-brand bg-parchment-light rounded"
  >
    <p class="font-semibold">{{ printSpeciesWithRegion(species) }}</p>
    <p class="mt-1">
      Fate {{ fateResilience.fate }} · Resilience {{ fateResilience.resilience }} · Extra Points
      {{ fateResilience.extra }} · Movement {{ getMovement4e(species, 0) }}
      <span v-if="bonusXp > 0">· +{{ bonusXp }} XP for keeping the roll</span>
    </p>
    <dl class="mt-2 grid gap-x-3 gap-y-1 @md:grid-cols-[auto_1fr]">
      <dt class="font-semibold">Skills</dt>
      <dd class="flex flex-wrap gap-x-3">
        <span v-for="id in skillIds" :key="id">
          <EntryInfoName :id="id" routeName="skill">{{ skillName(id) }}</EntryInfoName>
        </span>
      </dd>
      <dt class="font-semibold">Talents</dt>
      <dd class="flex flex-wrap gap-x-3">
        <span v-for="(entry, index) in namedTalents" :key="index">
          <template v-for="(id, optionIndex) in entry.options" :key="optionIndex">
            {{ optionIndex > 0 ? " or " : "" }}
            <EntryInfoName :id="id" routeName="talent">{{ talentName(id) }}</EntryInfoName>
          </template>
        </span>
        <span v-if="randomTalents !== ''">{{ randomTalents }}</span>
      </dd>
    </dl>
  </div>
</template>
