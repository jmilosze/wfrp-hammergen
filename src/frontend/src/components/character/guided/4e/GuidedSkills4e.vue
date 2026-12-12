<script setup lang="ts">
import EntryInfoButton from "@/components/ui/EntryInfoButton.vue";
import { computed } from "vue";
import IconButton from "@/components/ui/IconButton.vue";
import { getAttributeValue } from "@/services/wh/core/attributes.ts";
import {
  CREATION_CAREER_SKILL_ADVANCES_4E,
  CREATION_MAX_SKILL_ADVANCES_4E,
  guidedSpeciesSkills4e,
  speciesSkillTargets4e,
} from "@/services/wh/character/generation/4e/skills4e.ts";
import { careerGroupMembers, concreteCareerSkills } from "@/services/wh/character/generation/shared/skills.ts";
import {
  guidedAttributes4e,
  GuidedContext4e,
  guidedSkillsContext4e,
  GuidedState4e,
} from "@/services/wh/character/generation/4e/guided4e.ts";

// Step 4 (p. 35): 3 species skills at 5 Advances and 3 at 3 (a group, e.g. Trade, needs a specialisation), and 40
// Advances over the level 1 career skills (each career group skill specialised first), at most 10 per skill.
const props = defineProps<{ context: GuidedContext4e }>();
const state = defineModel<GuidedState4e>("state", { required: true });

const g = computed(() => state.value.skills);
const sctx = computed(() => guidedSkillsContext4e(state.value, props.context));
const attributes = computed(() => guidedAttributes4e(state.value));
const speciesAdvances = computed(() => guidedSpeciesSkills4e(g.value));
const careerSkills = computed(() => concreteCareerSkills(g.value.specialisations, sctx.value));
const targets = computed(() => speciesSkillTargets4e(sctx.value));
const picked = (advances: 3 | 5) => Object.values(g.value.species).filter((x) => x.advances === advances).length;
const advancesUsed = computed(() => Object.values(g.value.advances).reduce((sum, x) => sum + x, 0));

const skillMap = computed(() => new Map(props.context.skills.map((x) => [x.id, x])));
const nameOf = (id: string) => skillMap.value.get(id)?.name ?? id;
// A specialisation as the picker of its group shows it: without the group's name ("Rural", not "Stealth - Rural").
const specialisationName = (group: string, member: string) => {
  const prefix = `${nameOf(group)} - `;
  return nameOf(member).startsWith(prefix) ? nameOf(member).slice(prefix.length) : nameOf(member);
};
const isGroup = (id: string) => id in sctx.value.skillGroupMap;

// The value of a skill: its characteristic plus the species and career Advances.
function value(id: string): number | null {
  const skill = skillMap.value.get(id);
  if (skill === undefined || attributes.value === null) {
    return null;
  }
  return (
    getAttributeValue(skill.attribute, attributes.value) +
    (speciesAdvances.value[id] ?? 0) +
    (g.value.advances[id] ?? 0)
  );
}

// A species skill takes 5 or 3 Advances, or none.
function setSpeciesAdvances(entry: string, event: Event) {
  if (!(event.target instanceof HTMLSelectElement)) {
    return;
  }
  const species = { ...g.value.species };
  const advances = Number(event.target.value);
  if (advances === 5 || advances === 3) {
    species[entry] = { skill: species[entry]?.skill ?? (isGroup(entry) ? "" : entry), advances };
  } else {
    delete species[entry];
  }
  state.value.skills = { ...g.value, species: species };
}

// The Advances a species skill can still take: its own, and those whose count isn't full.
function canTake(entry: string, advances: 3 | 5): boolean {
  return g.value.species[entry]?.advances === advances || picked(advances) < targets.value[advances];
}

// The specialisations a species group entry can take: not picked by another entry.
function speciesMembers(entry: string): string[] {
  const taken = Object.entries(g.value.species)
    .filter(([e]) => e !== entry)
    .map(([, pick]) => pick.skill);
  return [...sctx.value.skillGroupMap[entry]]
    .filter((x) => !taken.includes(x))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}

function setSpeciesPick(entry: string, event: Event) {
  const pick = g.value.species[entry];
  if (event.target instanceof HTMLSelectElement && pick !== undefined) {
    state.value.skills = {
      ...g.value,
      species: { ...g.value.species, [entry]: { ...pick, skill: event.target.value } },
    };
  }
}

function setSpecialisation(group: string, event: Event) {
  if (event.target instanceof HTMLSelectElement) {
    state.value.skills = { ...g.value, specialisations: { ...g.value.specialisations, [group]: event.target.value } };
  }
}

// Sets a career skill's Advances, kept within 0, the 10 per skill and the Advances left.
function setAdvances(skill: string, count: number) {
  const current = g.value.advances[skill] ?? 0;
  const max = Math.min(
    CREATION_MAX_SKILL_ADVANCES_4E,
    current + CREATION_CAREER_SKILL_ADVANCES_4E - advancesUsed.value,
  );
  const kept = Math.max(0, Math.min(max, Number.isInteger(count) ? count : current));
  const advances = { ...g.value.advances, [skill]: kept };
  if (kept === 0) {
    delete advances[skill];
  }
  state.value.skills = { ...g.value, advances: advances };
}

function typeAdvances(skill: string, event: Event) {
  if (event.target instanceof HTMLInputElement) {
    setAdvances(skill, Number(event.target.value));
    event.target.value = String(g.value.advances[skill] ?? 0);
  }
}

// A career group's specialisations, by name, without skills the career lists or other groups took.
const careerMembers = (group: string) =>
  careerGroupMembers(g.value.specialisations, sctx.value, group).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));

// The rows of the career skills: a group row's skill is its specialisation, null until one is picked.
const careerRows = computed(() =>
  sctx.value.level1Skills.map((id) => ({ id: id, skill: isGroup(id) ? (g.value.specialisations[id] ?? null) : id })),
);

function canAdd(skill: string): boolean {
  return (
    advancesUsed.value < CREATION_CAREER_SKILL_ADVANCES_4E &&
    (g.value.advances[skill] ?? 0) < CREATION_MAX_SKILL_ADVANCES_4E
  );
}
</script>

<template>
  <section class="flex flex-col gap-2">
    <h4 class="text-lg font-semibold">Species skills</h4>
    <p>Give {{ targets[5] }} of your species' skills 5 Advances each and {{ targets[3] }} others 3 Advances each.</p>
    <ul class="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-x-4 gap-y-1">
      <li v-for="entry in sctx.speciesSkills" :key="entry" class="flex flex-wrap items-center gap-2">
        <select
          class="rounded border border-neutral-300 bg-editable px-1 py-0.5"
          :value="g.species[entry]?.advances ?? 0"
          :aria-label="`${nameOf(entry)} Advances`"
          @change="setSpeciesAdvances(entry, $event)"
        >
          <option :value="0">—</option>
          <option :value="5" :disabled="!canTake(entry, 5)">+5</option>
          <option :value="3" :disabled="!canTake(entry, 3)">+3</option>
        </select>
        <span>{{ nameOf(entry) }} <EntryInfoButton :id="g.species[entry]?.skill || entry" routeName="skill" /></span>
        <select
          v-if="isGroup(entry) && entry in g.species"
          class="max-w-full rounded border border-neutral-300 bg-editable px-1 py-0.5"
          :value="g.species[entry]?.skill"
          :aria-label="`${nameOf(entry)} specialisation`"
          @change="setSpeciesPick(entry, $event)"
        >
          <option value="" disabled>Pick a specialisation</option>
          <option v-for="member in speciesMembers(entry)" :key="member" :value="member">
            {{ specialisationName(entry, member) }}
          </option>
        </select>
      </li>
    </ul>
    <p>Picked: {{ picked(5) }} of {{ targets[5] }} at +5, {{ picked(3) }} of {{ targets[3] }} at +3.</p>
  </section>
  <section class="flex flex-col gap-2 border-t border-neutral-300 pt-4 mt-2">
    <h4 class="text-lg font-semibold">Career skills</h4>
    <p v-if="sctx.level1Skills.length === 0">
      Your career has no skills at its first level, so there are no Advances to spend.
    </p>
    <template v-else>
      <p>
        Spend {{ CREATION_CAREER_SKILL_ADVANCES_4E }} Advances on your career skills, at most
        {{ CREATION_MAX_SKILL_ADVANCES_4E }} on one skill. Species Advances don't count towards that limit.
      </p>
      <div class="overflow-x-auto">
        <table class="w-full max-w-xl table-fixed border-collapse">
          <thead>
            <tr class="border-b border-neutral-400 text-left">
              <th class="py-1 pr-1.5">Skill</th>
              <th class="w-32 py-1 px-1.5 text-center">Advances</th>
              <th class="w-14 py-1 pl-1.5 text-right">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in careerRows" :key="row.id" class="border-b border-neutral-200">
              <td class="py-1 pr-1.5 break-words">
                <div v-if="isGroup(row.id)" class="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>{{ nameOf(row.id) }} <EntryInfoButton :id="row.skill ?? row.id" routeName="skill" /></span>
                  <select
                    class="min-w-24 flex-1 rounded border border-neutral-300 bg-editable px-1 py-0.5"
                    :value="row.skill ?? ''"
                    :aria-label="`${nameOf(row.id)} specialisation`"
                    @change="setSpecialisation(row.id, $event)"
                  >
                    <option value="" disabled>Pick</option>
                    <option v-for="member in careerMembers(row.id)" :key="member" :value="member">
                      {{ specialisationName(row.id, member) }}
                    </option>
                  </select>
                </div>
                <template v-else>{{ nameOf(row.id) }} <EntryInfoButton :id="row.id" routeName="skill" /></template>
              </td>
              <td class="py-1 px-1.5">
                <span v-if="row.skill !== null" class="flex items-center justify-center gap-1">
                  <IconButton
                    icon="lucide:minus"
                    size="sm"
                    variant="circle"
                    :label="`Remove an Advance from ${nameOf(row.skill)}`"
                    :disabled="(g.advances[row.skill] ?? 0) === 0"
                    @click="setAdvances(row.skill, (g.advances[row.skill] ?? 0) - 1)"
                  />
                  <!-- No spin arrows: the buttons beside it do that, and the arrows leave no room for two digits. -->
                  <input
                    type="number"
                    class="w-10 rounded border border-neutral-300 bg-editable px-1 text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    :min="0"
                    :max="CREATION_MAX_SKILL_ADVANCES_4E"
                    :value="g.advances[row.skill] ?? 0"
                    :aria-label="`${nameOf(row.skill)} Advances`"
                    @change="typeAdvances(row.skill, $event)"
                  />
                  <IconButton
                    icon="lucide:plus"
                    size="sm"
                    variant="circle"
                    :label="`Add an Advance to ${nameOf(row.skill)}`"
                    :disabled="!canAdd(row.skill)"
                    @click="setAdvances(row.skill, (g.advances[row.skill] ?? 0) + 1)"
                  />
                </span>
              </td>
              <td class="py-1 pl-1.5 text-right tabular-nums">{{ row.skill === null ? "" : value(row.skill) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Advances left: {{ CREATION_CAREER_SKILL_ADVANCES_4E - advancesUsed }} of
        {{ CREATION_CAREER_SKILL_ADVANCES_4E }}.
      </p>
      <p v-if="careerSkills.length < sctx.level1Skills.length" class="text-sm text-neutral-700">
        Pick a specialisation for each group skill to give it Advances.
      </p>
    </template>
  </section>
</template>
