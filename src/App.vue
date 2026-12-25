<script setup>
import { ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppHeader from './components/layout/AppHeader.vue'
import MobileTabBar from './components/layout/MobileTabBar.vue'
import ToastHost from './components/common/ToastHost.vue'
import EntryView from './views/EntryView.vue'

const route = useRoute()
const ENTERED_KEY = 'campuslink:entered'

const entering = ref(false)
const leaving = ref(false)

watch(
  () => route.path,
  (path) => {
    entering.value = path === '/' && sessionStorage.getItem(ENTERED_KEY) !== '1'
  },
  { immediate: true },
)

function finishEntry() {
  sessionStorage.setItem(ENTERED_KEY, '1')
  leaving.value = true
  window.setTimeout(() => {
    entering.value = false
  }, 420)
}
</script>

<template>
  <div class="app-shell">
    <AppHeader v-if="!entering || leaving" />
    <main class="page-container app-main">
      <RouterView />
    </main>
    <MobileTabBar v-if="!entering || leaving" />
    <ToastHost />
    <Transition name="entry-fade">
      <div v-if="entering" class="entry-layer" :class="{ 'entry-layer--out': leaving }">
        <EntryView @enter="finishEntry" />
      </div>
    </Transition>
  </div>
</template>

<style>
.entry-layer {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: var(--bg);
  transition: opacity 0.4s var(--ease);
}
.entry-layer--out {
  opacity: 0;
  pointer-events: none;
}
</style>

<style scoped>
@media (max-width: 720px) {
  .app-main {
    padding-bottom: calc(64px + env(safe-area-inset-bottom));
  }
}
</style>
