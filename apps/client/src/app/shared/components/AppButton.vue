<script setup lang="ts">
defineProps<{
  id: string;
  tag?: string;
  kind?: 'primary' | 'secondary';
  disabled?: boolean;
}>();
const emit = defineEmits<{ click: [] }>();
</script>

<template>
  <button
    :id="id"
    type="button"
    class="btn"
    :class="kind"
    :disabled="disabled"
    @click="emit('click')"
  >
    <slot />
    <span v-if="tag">{{ tag }}</span>
  </button>
</template>
