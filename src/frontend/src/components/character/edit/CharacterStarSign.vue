<script setup lang="ts">
import { computed, ref } from "vue";
import SheetTable from "@/components/sheet/SheetTable.vue";
import SheetSelect from "@/components/sheet/SheetSelect.vue";
import AppButton from "@/components/ui/AppButton.vue";
import AlertBlock from "@/components/ui/AlertBlock.vue";
import { findStarSign, rollStarSign, StarSign, starSignOptions } from "@/services/wh/character/starSign.ts";
import { Talent } from "@/services/wh/content/talent.ts";

// The star sign of the character editor (HG-81). Changing it changes the characteristics, not the talents: the warning
// says which talent ranks to change by hand (a talent with a specialisation can't be swapped automatically).
const props = defineProps<{
  starSigns: StarSign[];
  // For the talent names in the warning.
  talents: Talent[];
  disabled?: boolean;
}>();

const starSign = defineModel<string>({ required: true });

const options = computed(() => [{ text: "None", value: "" }, ...starSignOptions(props.starSigns)]);
const warning = ref("");

const selected = computed({
  get: () => starSign.value,
  set: (id: string) => change(id),
});

function talentOf(id: string): string {
  return findStarSign(props.starSigns, id)?.outcome.talent ?? "";
}

function talentName(id: string): string {
  return props.talents.find((x) => x.id === id)?.name ?? "";
}

function change(id: string) {
  const before = talentOf(starSign.value);
  const after = talentOf(id);
  starSign.value = id;
  const steps = [
    ...(before === "" ? [] : [`remove the rank of ${talentName(before)} the old sign gave`]),
    ...(after === "" ? [] : [`add a rank of ${talentName(after)}`]),
  ];
  warning.value =
    before === after ? "" : `The talents don't change with the star sign: in Talents, ${steps.join(" and ")}.`;
}

function roll() {
  change(rollStarSign(props.starSigns).id);
}
</script>

<template>
  <div>
    <SheetTable>
      <SheetSelect v-model="selected" title="Star sign" :options="options" :disabled="disabled" />
      <template v-if="!disabled" #actions>
        <AppButton icon="lucide:dices" iconOnlyWhenNarrow :disabled="starSigns.length === 0" @click="roll">
          Generate
        </AppButton>
      </template>
    </SheetTable>
    <AlertBlock v-if="warning" alertType="red" class="mt-2" @close="warning = ''">{{ warning }}</AlertBlock>
  </div>
</template>
