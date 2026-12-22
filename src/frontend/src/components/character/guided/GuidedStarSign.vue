<script setup lang="ts">
import { computed } from "vue";
import AppButton from "@/components/ui/AppButton.vue";
import SheetTable from "@/components/sheet/SheetTable.vue";
import SheetSelect from "@/components/sheet/SheetSelect.vue";
import SheetCell from "@/components/sheet/SheetCell.vue";
import {
  findStarSign,
  GuidedStarSign,
  guidedStarSignKept,
  printStarSign,
  rollStarSign,
  StarSign,
  starSignOptions,
  starSignTalentOptions,
} from "@/services/wh/character/starSign.ts";
import { EntityGroupMap } from "@/services/wh/character/generation/shared/groups.ts";
import { Talent } from "@/services/wh/content/talent.ts";

// The optional star sign step (Archives of the Empire II, p. 39), after the characteristics: roll on the Star Sign
// Table once and keep it (bonusXp, 4e only), choose a sign, or none. A sign whose talent needs a specialisation
// (Craftsman) asks for it.
const props = defineProps<{
  starSigns: StarSign[];
  talents: Talent[];
  talentGroupMap: EntityGroupMap;
  bonusXp: number;
}>();
const starSign = defineModel<GuidedStarSign>({ required: true });

const NOT_CHOSEN = "-";
const chosen = computed({
  get: () =>
    starSign.value.starSign === null || guidedStarSignKept(starSign.value) ? NOT_CHOSEN : starSign.value.starSign,
  set: (value: string) => {
    starSign.value = { ...starSign.value, starSign: value === NOT_CHOSEN ? null : value, talent: null };
  },
});
const options = computed(() => [
  { text: "—", value: NOT_CHOSEN },
  { text: "None", value: "" },
  ...starSignOptions(props.starSigns),
]);

// The scores as the book writes them (01–00), with the Witchling Star's d10.
const rollText = computed(() => {
  const roll = starSign.value.roll;
  if (roll === null) {
    return "";
  }
  const d100 = roll.roll === 100 ? "00" : String(roll.roll).padStart(2, "0");
  return roll.outcomeRoll === null ? d100 : `${d100} · ${roll.outcomeRoll}`;
});

function roll() {
  starSign.value = { ...starSign.value, roll: rollStarSign(props.starSigns) };
}

function keep() {
  if (starSign.value.roll !== null) {
    starSign.value = { ...starSign.value, starSign: starSign.value.roll.id, talent: null };
  }
}

const kept = computed(() => guidedStarSignKept(starSign.value));
const talentName = (id: string) => props.talents.find((x) => x.id === id)?.name ?? id;

const taken = computed(() =>
  starSign.value.starSign === null ? undefined : findStarSign(props.starSigns, starSign.value.starSign),
);
const effects = computed(() => {
  if (taken.value === undefined) {
    return "";
  }
  const { attributes, talent } = taken.value.outcome;
  return [
    ...Object.entries(attributes)
      .filter(([, value]) => value !== 0)
      .map(([name, value]) => `${value > 0 ? "+" : "−"}${Math.abs(value)} ${name}`),
    ...(talent === "" ? [] : [`a rank of ${talentName(talent)}`]),
  ].join(", ");
});

const talentOptions = computed(() =>
  starSign.value.starSign === null
    ? []
    : starSignTalentOptions(props.starSigns, starSign.value.starSign, props.talentGroupMap),
);
const talent = computed({
  get: () => starSign.value.talent ?? NOT_CHOSEN,
  set: (value: string) => {
    starSign.value = { ...starSign.value, talent: value === NOT_CHOSEN ? null : value };
  },
});
const talentSelectOptions = computed(() => [
  { text: "—", value: NOT_CHOSEN },
  ...talentOptions.value
    .map((id) => ({ text: talentName(id), value: id }))
    .sort((a, b) => a.text.localeCompare(b.text)),
]);
</script>

<template>
  <p>
    The star sign is optional (Archives of the Empire II, p. 39). Roll on the Star Sign Table, choose a sign, or choose
    None.<template v-if="bonusXp > 0"> If you keep your roll, you get {{ bonusXp }} XP.</template>
  </p>
  <SheetTable class="!font-sans [&_[data-sheet-label]]:min-w-24">
    <SheetCell title="Roll">
      <template #label>
        <AppButton
          v-if="starSign.roll === null"
          class="w-full"
          icon="lucide:dices"
          :disabled="starSigns.length === 0"
          @click="roll"
        >
          Roll
        </AppButton>
        <AppButton v-else class="w-full" icon="lucide:dices" disabled :aria-label="`Rolled ${rollText}`">
          {{ rollText }}
        </AppButton>
      </template>
      <div v-if="starSign.roll !== null" class="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span class="whitespace-nowrap">{{ printStarSign(starSigns, starSign.roll.id) }}</span>
        <span v-if="kept" class="ml-auto font-semibold">Kept</span>
        <AppButton v-else class="ml-auto" icon="lucide:check" @click="keep">Keep</AppButton>
      </div>
    </SheetCell>
    <SheetSelect v-model="chosen" title="Or choose" :options="options" />
    <SheetSelect v-if="talentOptions.length > 1" v-model="talent" title="Talent" :options="talentSelectOptions" />
  </SheetTable>
  <div v-if="taken !== undefined" class="p-4 border-l-4 border-brand bg-parchment-light rounded">
    <p class="font-semibold">{{ printStarSign(starSigns, starSign.starSign ?? "") }}</p>
    <p class="mt-1">
      {{ effects }}
      <span v-if="kept && bonusXp > 0">· +{{ bonusXp }} XP for keeping the roll</span>
    </p>
  </div>
  <p v-else-if="starSign.starSign === ''">No star sign.</p>
</template>
