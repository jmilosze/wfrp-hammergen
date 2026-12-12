<script setup lang="ts">
import type { RouteName } from "@/router.ts";
import type { LocationQueryRaw, RouteParamsRaw } from "vue-router";
import { Icon } from "@iconify/vue";
import EntryInfoButton from "./EntryInfoButton.vue";

// A web link opens in a new tab and is marked with an icon; mailto links get no icon.
const props = defineProps<{
  routeName?: RouteName;
  params?: RouteParamsRaw;
  query?: LocationQueryRaw;
  href?: string;
  sameWindow?: boolean;
  noColour?: boolean;
  // Leaves out the quick info button, for callers that place it themselves.
  noInfo?: boolean;
}>();

const linkClass = ["group", "hover:underline", "font-semibold"];
if (!props.noColour) {
  linkClass.push("text-link");
}
</script>

<template>
  <template v-if="routeName">
    <RouterLink
      :to="{ name: routeName, params: params, query: query }"
      :target="sameWindow ? '' : '_blank'"
      :class="linkClass"
    >
      <slot />
    </RouterLink>
    <EntryInfoButton v-if="!noInfo" :id="params?.id?.toString()" :routeName="routeName" />
  </template>
  <a v-else-if="href" :href="href" target="_blank" :class="linkClass">
    <slot v-if="href.startsWith('mailto:')" />
    <!-- The inline-flex row drops the whitespace around the slot text, as in NavLink. The link's underline does not
    reach into an inline-flex box, so the row underlines itself. -->
    <span v-else class="inline-flex items-baseline gap-1 group-hover:underline">
      <slot />
      <Icon icon="lucide:external-link" class="shrink-0 size-[0.9em] relative top-[0.1em]" />
      <span class="sr-only">(opens in a new tab)</span>
    </span>
  </a>
  <p v-else :class="linkClass"><slot /></p>
</template>
