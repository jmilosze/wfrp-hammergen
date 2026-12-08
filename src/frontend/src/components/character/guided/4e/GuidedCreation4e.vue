<script setup lang="ts">
import { computed, watch } from "vue";
import WizardFrame, { WizardStep } from "@/components/wizard/WizardFrame.vue";
import GuidedTalents from "@/components/character/guided/GuidedTalents.vue";
import GuidedTrappings from "@/components/character/guided/GuidedTrappings.vue";
import GuidedStarSign from "@/components/character/guided/GuidedStarSign.vue";
import { resolveEntityGroups } from "@/services/wh/character/generation/shared/groups.ts";
import { STAR_SIGN_BONUS_XP_4E } from "@/services/wh/character/starSign.ts";
import { CreationChoices4e } from "@/services/wh/character/generation/4e/creation4e.ts";
import {
  completeChoices4e,
  GUIDED_STEPS_4E,
  GuidedContext4e,
  GuidedState4e,
  GuidedStep4e,
  guidedStepDone4e,
  guidedTalentsContext4e,
  guidedTrappingsContext4e,
  newGuidedState4e,
  revalidate4e,
} from "@/services/wh/character/generation/4e/guided4e.ts";
import GuidedSpecies4e from "./GuidedSpecies4e.vue";
import GuidedCareer4e from "./GuidedCareer4e.vue";
import GuidedAttributes4e from "./GuidedAttributes4e.vue";
import GuidedSkills4e from "./GuidedSkills4e.vue";
import GuidedDetails4e from "./GuidedDetails4e.vue";
import GuidedSummary4e from "./GuidedSummary4e.vue";
import GuidedPreview4e from "./GuidedPreview4e.vue";
import GuidedHelp4e from "./GuidedHelp4e.vue";

// 4e guided creation in the wizard frame. The state is the page's (v-model), so closing the wizard and coming back
// resumes it. After every change the later choices are checked against the earlier ones. Finish hands the choices to
// the page, which builds the character.
const props = defineProps<{ context: GuidedContext4e }>();
const state = defineModel<GuidedState4e>("state", { required: true });

const emit = defineEmits<{
  (e: "finish", choices: CreationChoices4e): void;
  (e: "close"): void;
}>();

const revalidate = () => revalidate4e(state.value, props.context);
watch(state, revalidate, { deep: true, immediate: true });
watch(() => props.context, revalidate);

const steps = computed<WizardStep<GuidedStep4e>[]>(() =>
  GUIDED_STEPS_4E.map((x) => ({
    id: x.id,
    title: x.title,
    done: guidedStepDone4e(x.id, state.value, props.context),
    attention: state.value.attention.includes(x.id),
  })),
);

const talentsContext = computed(() => guidedTalentsContext4e(state.value, props.context));
const trappingsContext = computed(() => guidedTrappingsContext4e(state.value, props.context));
const talentGroupMap = computed(() => resolveEntityGroups(props.context.talents));

function finish() {
  const choices = completeChoices4e(state.value, props.context);
  if (choices !== null) {
    emit("finish", choices);
  }
}

function stepIs(step: GuidedStep4e): boolean {
  return state.value.step === step;
}
</script>

<template>
  <WizardFrame
    v-model:current="state.step"
    title="Guided creation"
    :steps="steps"
    @finish="finish"
    @close="emit('close')"
    @startOver="state = newGuidedState4e()"
  >
    <GuidedSpecies4e v-if="stepIs('species')" v-model:state="state" :context="context" />
    <GuidedCareer4e v-else-if="stepIs('career')" v-model:state="state" :context="context" />
    <GuidedAttributes4e v-else-if="stepIs('attributes')" v-model:state="state" :context="context" />
    <GuidedStarSign
      v-else-if="stepIs('starSign')"
      v-model="state.starSign"
      :starSigns="context.generationProps.starSigns"
      :talents="context.talents"
      :talentGroupMap="talentGroupMap"
      :bonusXp="STAR_SIGN_BONUS_XP_4E"
    />
    <GuidedSkills4e v-else-if="stepIs('skills')" v-model:state="state" :context="context" />
    <GuidedTalents v-else-if="stepIs('talents')" v-model:talents="state.talents" :context="talentsContext" />
    <GuidedTrappings v-else-if="stepIs('trappings')" v-model:trappings="state.trappings" :context="trappingsContext" />
    <GuidedDetails4e v-else-if="stepIs('details')" v-model:state="state" />
    <GuidedSummary4e v-else :state="state" :context="context" />
    <template #help>
      <GuidedHelp4e :step="state.step" />
    </template>
    <template v-if="!stepIs('summary')" #preview>
      <GuidedPreview4e :state="state" :context="context" />
    </template>
  </WizardFrame>
</template>
