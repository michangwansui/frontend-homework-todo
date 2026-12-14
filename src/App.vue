<script setup>
import { RouterView, useRoute } from 'vue-router'
import AppHeader from './components/layout/AppHeader.vue'
import ToastHost from './components/common/ToastHost.vue'

const route = useRoute()
</script>

<template>
  <div class="app-shell">
    <AppHeader v-if="route.name !== 'entry'" />
    <main class="page-container">
      <RouterView />
    </main>
    <ToastHost />
  </div>
</template>
