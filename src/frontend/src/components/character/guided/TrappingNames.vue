<script setup lang="ts">
import EntryInfoButton from "@/components/ui/EntryInfoButton.vue";
import EntryInfoName from "@/components/ui/EntryInfoName.vue";

// Item names in a run of text. Plain text opens the quick info from the name; inside a choice, where clicking the name
// selects, a button beside it does.
defineProps<{ items: { id: string; text: string }[]; separator: string; choice?: boolean }>();
</script>

<template>
  <span>
    <span v-for="(item, index) in items" :key="index">
      <span v-if="choice" class="inline-flex items-center">
        {{ item.text }}<EntryInfoButton :id="item.id" routeName="item" />
      </span>
      <EntryInfoName v-else :id="item.id" routeName="item">{{ item.text }}</EntryInfoName>
      <span v-if="index < items.length - 1">{{ separator }}</span>
    </span>
  </span>
</template>
