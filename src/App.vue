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

let entryDecided = false

function decideEntry() {
  // 等待 router 首次解析完成，跳过 START_LOCATION（matched 为空）
  if (entryDecided || route.matched.length === 0) return
  entryDecided = true

  const alreadyEntered = sessionStorage.getItem(ENTERED_KEY) === '1'
  if (route.path === '/' && !alreadyEntered) {
    entering.value = true
  } else {
    // 深链接进入或已经看过：标记已进入，之后回首页不再重播动画
    sessionStorage.setItem(ENTERED_KEY, '1')
  }
}

watch(
  () => route.matched.length,
  () => decideEntry(),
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
