<script setup lang="ts">
import { computed } from "vue";
import { printSpeciesWithRegion } from "@/services/wh/core/species.ts";
import { printCareerCoin } from "@/services/wh/content/careerTrapping.ts";
import { printItemWithValue } from "@/utils/idNumberValue.ts";
import { printStarSign } from "@/services/wh/character/starSign.ts";
import { buildCharacter4e } from "@/services/wh/character/generation/4e/creation4e.ts";
import {
  completeChoices4e,
  guidedBonusXp4e,
  GuidedContext4e,
  GuidedState4e,
} from "@/services/wh/character/generation/4e/guided4e.ts";

// The last step: the character as Finish will create it, and the bonus XP earned. Finish puts it on the sheet, where it can
// still be changed before saving, and the bonus XP can be spent (p. 42).
const props = defineProps<{ state: GuidedState4e; context: GuidedContext4e }>();

const choices = computed(() => completeChoices4e(props.state, props.context));
const character = computed(() => {
  if (choices.value === null) {
    return null;
  }
  // The talents' modifiers (Hardy, size) count towards Movement and Wounds.
  const built = buildCharacter4e(choices.value);
  built.hydrateTalentModifiers(props.context.talents);
  built.hydrateStarSignModifiers(props.context.generationProps.starSigns);
  return built;
});

const nameOf = (list: { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name ?? id;
const skills = computed(() =>
  Object.entries(character.value?.skills ?? {})
    .map(([id, advances]) => `${nameOf(props.context.skills, id)} +${advances}`)
    .sort(),
);
const talents = computed(() =>
  Object.entries(character.value?.talents ?? {})
    .map(([id, rank]) => `${nameOf(props.context.talents, id)}${rank > 1 ? ` ×${rank}` : ""}`)
    .sort(),
);
const trappings = computed(() =>
  [...(character.value?.carriedItems ?? []), ...(character.value?.storedItems ?? [])].map(
    (x) => `${x.number === 1 ? "" : `${x.number} × `}${printItemWithValue(nameOf(props.context.items, x.id), x.value)}`,
  ),
);
const coins = computed(() =>
  character.value === null
    ? ""
    : [
        [character.value.gold, printCareerCoin("gold")],
        [character.value.silver, printCareerCoin("silver")],
        [character.value.brass, printCareerCoin("brass")],
      ]
        .filter(([n]) => n !== 0)
        .map(([n, coin]) => `${n} ${coin}`)
        .join(", "),
);
const bonuses = computed(() => {
  const xp = guidedBonusXp4e(props.state);
  return [
    xp.species > 0 ? `+${xp.species} XP for keeping your species roll` : "",
    xp.career > 0 ? `+${xp.career} XP for keeping a career roll` : "",
    xp.attributes > 0 ? `+${xp.attributes} XP for your characteristic rolls` : "",
    xp.starSign > 0 ? `+${xp.starSign} XP for keeping your star sign roll` : "",
  ].filter((x) => x !== "");
});
</script>

<template>
  <p v-if="character === null">Finish the steps above to see your character here.</p>
  <div v-else class="flex flex-col gap-2">
    <p>This is the character Finish puts on the sheet. You can still change anything there before you save.</p>
    <div class="font-semibold">{{ character.name }}</div>
    <div>{{ printSpeciesWithRegion(character.species) }}, {{ choices?.career.name }}</div>
    <div v-if="character.starSign !== ''">
      <span class="font-semibold">Star sign:</span>
      {{ printStarSign(context.generationProps.starSigns, character.starSign) }}
    </div>
    <div>
      Fate {{ character.fate }} · Resilience {{ character.resilience }} · Movement {{ character.getMovement() }} ·
      Wounds {{ character.getWounds() }}
    </div>
    <div><span class="font-semibold">Skills:</span> {{ skills.join(", ") }}</div>
    <div><span class="font-semibold">Talents:</span> {{ talents.join(", ") }}</div>
    <div><span class="font-semibold">Trappings:</span> {{ trappings.join(", ") }}</div>
    <div><span class="font-semibold">Coins:</span> {{ coins || "none" }}</div>
    <div v-if="bonuses.length > 0">
      <span class="font-semibold">Bonus XP:</span>
      <ul class="list-disc pl-6">
        <li v-for="bonus in bonuses" :key="bonus">{{ bonus }}</li>
      </ul>
      <p class="mt-1">
        The character starts with {{ character.currentExp }} unspent XP. You can spend it right away, but only on the
        characteristics, skills and talents of your career's first level: raise them on the sheet and move the XP you
        spend from Unspent to Spent.
      </p>
    </div>
  </div>
</template>
