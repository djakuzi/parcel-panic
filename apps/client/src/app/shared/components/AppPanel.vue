<script setup lang="ts">
defineProps<{ home?: boolean; wide?: boolean }>();
</script>

<template>
  <article class="panel" :class="{ home, wide }">
    <slot />
  </article>
</template>
