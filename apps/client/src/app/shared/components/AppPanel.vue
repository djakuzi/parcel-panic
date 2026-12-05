<script setup lang="ts">
defineProps<{ home?: boolean }>();
</script>

<template>
  <article class="panel" :class="{ home }">
    <slot />
  </article>
</template>
