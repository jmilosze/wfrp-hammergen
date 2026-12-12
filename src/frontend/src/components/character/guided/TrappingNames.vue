<script setup lang="ts">
import EntryInfoButton from "@/components/ui/EntryInfoButton.vue";

// Item names in a run of text, each with its quick info button.
defineProps<{ items: { id: string; text: string }[]; separator: string }>();
</script>

<template>
  <span v-for="(item, index) in items" :key="index">
    {{ item.text }}<EntryInfoButton :id="item.id" routeName="item" />{{ index < items.length - 1 ? separator : "" }}
  </span>
</template>
