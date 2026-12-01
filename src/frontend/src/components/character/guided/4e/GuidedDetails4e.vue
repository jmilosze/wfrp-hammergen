<script setup lang="ts">
import { computed } from "vue";
import AppButton from "@/components/ui/AppButton.vue";
import FormInput from "@/components/form/FormInput.vue";
import FormTextarea from "@/components/form/FormTextarea.vue";
import { validLongDescFn, validShortDescFn } from "@/services/wh/core/validators.ts";
import { generateName } from "@/services/wh/character/generation/shared/name.ts";
import { generateDescription } from "@/services/wh/character/generation/shared/description.ts";
import { GuidedState4e, guidedSpecies4e } from "@/services/wh/character/generation/4e/guided4e.ts";

// Steps 6–8 (pp. 37–42): name and description (both can be generated), motivation, ambitions, the party's ambitions
// and the background. All but the name and the description go into the notes; only the name is needed.
const state = defineModel<GuidedState4e>("state", { required: true });

const species = computed(() => guidedSpecies4e(state.value));
const d = computed(() => state.value.details);

function generate(field: "name" | "description") {
  if (species.value !== null) {
    d.value[field] = field === "name" ? generateName(species.value) : generateDescription(species.value);
  }
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex items-end gap-2">
      <FormInput
        v-model="d.name"
        title="Name"
        class="flex-1"
        :validationStatus="validShortDescFn(d.name)"
        :maxlength="200"
      />
      <AppButton class="h-10" icon="lucide:dices" @click="generate('name')">Generate</AppButton>
    </div>
    <FormTextarea
      v-model="d.description"
      title="Description"
      placeholder="Age, height, hair and eyes, looks, manner"
      :validationStatus="validLongDescFn(d.description)"
    >
      <AppButton icon="lucide:dices" class="mb-1" @click="generate('description')">Generate</AppButton>
    </FormTextarea>
    <FormInput v-model="d.motivation" title="Motivation" placeholder="What drives you" />
    <FormInput v-model="d.shortTermAmbition" title="Short-term ambition" placeholder="A goal for the next adventures" />
    <FormInput v-model="d.longTermAmbition" title="Long-term ambition" placeholder="A goal for your whole life" />
    <FormInput
      v-model="d.partyShortTermAmbition"
      title="Party short-term ambition"
      placeholder="A near goal the whole group shares"
    />
    <FormInput
      v-model="d.partyLongTermAmbition"
      title="Party long-term ambition"
      placeholder="A distant goal the whole group shares"
    />
    <FormTextarea
      v-model="d.background"
      title="Background"
      placeholder="Where you are from, your family, your best and worst memories, your faith and loyalties, and why you adventure"
      :validationStatus="validLongDescFn(d.background)"
    />
    <p class="text-sm text-neutral-700">
      The motivation, the ambitions and the background go into the character's notes.
    </p>
  </div>
</template>
