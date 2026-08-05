<script setup lang="ts">
import { RouterView } from 'vue-router'
import { inject, type Component } from 'vue'

const fallback = inject<Component | null>('vexFallbackComponent', null)
</script>

<template>
  <RouterView v-slot="{ Component }">
    <component :is="Component ?? fallback" />
  </RouterView>
</template>
