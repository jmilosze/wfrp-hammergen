<script setup lang="ts">
import type { InputHTMLAttributes } from "vue";
import { Icon } from "@iconify/vue";

// A checkbox drawn like an editable sheet cell: faint yellow inside, dark when ticked, greyed out when disabled.
// Attributes and listeners (checked, disabled, @change, @click, …) go to the checkbox itself.
// plain: white inside, for checkboxes that don't edit anything (e.g. list filters).
defineOptions({ inheritAttrs: false });

// The input's attributes and listeners (checked, disabled, @change…) are declared for type checking only.
defineProps<{ plain?: boolean } & /* @vue-ignore */ InputHTMLAttributes>();
</script>

<template>
  <!-- size-fit: in a column flexbox (e.g. a SheetCell) the wrapper would stretch and the tick, centred in it, leave the box. -->
  <span class="relative inline-flex shrink-0 size-fit">
    <input
      v-bind="$attrs"
      type="checkbox"
      :class="plain ? 'bg-white' : 'bg-editable'"
      class="peer appearance-none size-5 rounded-sm border border-neutral-500 cursor-pointer checked:bg-neutral-600 checked:border-neutral-600 focus-visible:outline-2 focus-visible:outline-offset-2 outline-neutral-700 disabled:cursor-default disabled:bg-neutral-200 disabled:border-neutral-300 disabled:checked:bg-neutral-400 disabled:checked:border-neutral-400"
    />
    <Icon
      icon="lucide:check"
      class="pointer-events-none absolute inset-0 m-auto size-4 text-white hidden peer-checked:block"
    />
  </span>
</template>
