<script setup lang="ts">
import HelpButton from "@/components/ui/HelpButton.vue";
import { GuidedStep4e } from "@/services/wh/character/generation/4e/guided4e.ts";

// The rules behind each step of 4e guided creation, in a popup beside the step's title. Steps without an explanation
// yet show nothing.
defineProps<{ step: GuidedStep4e }>();
</script>

<template>
  <HelpButton v-if="step === 'species'" modalHeader="Species">
    <p class="my-3">
      Rolling uses the Random Species Table of the rulebook (p. 24): 01–90 is Human (Reikland), 91–94 Halfling, 95–98
      Dwarf, 99 High Elf and 00 Wood Elf. A roll can only give one of these five. Regions from other books (such as
      Human (Middenheim) or a Dwarf clan), Gnomes and Ogres can only be chosen, so they give no XP.
    </p>
  </HelpButton>
  <HelpButton v-else-if="step === 'career'" modalHeader="Class and career">
    <p class="my-3">
      Rolling uses your species' column of the Random Class and Career Table of the rulebook (pp. 30–31), so a roll can
      only give one of the rulebook's careers. Only the five species of the Species Table have a column; any other
      species or region can only choose. The picker is wider: it offers every career open to your species that has at
      least its first level defined, including careers from other books and your custom careers.
    </p>
    <p class="my-3">
      A custom career may lack some of its first level characteristics, skills, talents or trappings. You can still go
      on, but you can't pick or advance what the career doesn't have. If it has no characteristics, there are no
      Advances to put on them.
    </p>
  </HelpButton>
  <HelpButton v-else-if="step === 'attributes'" modalHeader="Attributes">
    <p class="my-3">
      The XP for the characteristics depends on how you settle them: 50 XP for keeping the rolls in order, 25 XP for
      rearranging them, none for rolling again or spreading points. The 5 Advances on your career characteristics are
      Advances, not part of the rolls: they show in the Advances column of the sheet.
    </p>
  </HelpButton>
  <HelpButton v-else-if="step === 'starSign'" modalHeader="Star sign">
    <p class="my-3">
      Star signs are an optional rule of Archives of the Empire II (pp. 38–46). Keeping the rolled sign gives 25 XP;
      choosing one gives none. The sign's characteristic changes show as a row of their own on the sheet, and its talent
      is added as a talent rank. The Witchling Star rolls a d10 for its talent.
    </p>
  </HelpButton>
</template>
