<script setup>
import { RouterView } from 'vue-router'
import AppHeader from './components/layout/AppHeader.vue'
import MobileTabBar from './components/layout/MobileTabBar.vue'
import ToastHost from './components/common/ToastHost.vue'
</script>

<template>
  <div class="app-shell">
    <AppHeader />
    <main class="page-container app-main">
      <RouterView />
    </main>
    <MobileTabBar />
    <ToastHost />
  </div>
</template>

<style scoped>
@media (max-width: 720px) {
  .app-main {
    padding-bottom: calc(64px + env(safe-area-inset-bottom));
  }
}
</style>
