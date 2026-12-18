<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const tabs = [
  {
    name: 'home',
    label: '首页',
    icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  },
  {
    name: 'activities',
    label: '广场',
    icon: 'M4 6h16M4 12h16M4 18h10',
  },
  {
    name: 'publish',
    label: '发布',
    icon: 'M12 5v14M5 12h14',
  },
  {
    name: 'profile',
    label: '我的',
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  },
]

const hidden = computed(() => ['login', 'register'].includes(route.name))

function isActive(name) {
  if (name === 'activities') return ['activities', 'activity-detail'].includes(route.name)
  if (name === 'profile') {
    return ['profile', 'favorites', 'my-applications', 'application-review'].includes(route.name)
  }
  return route.name === name
}
</script>

<template>
  <nav v-if="!hidden" class="tabbar" aria-label="手机端主导航">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.name"
      class="tab"
      :class="{ 'tab--active': isActive(tab.name) }"
      :to="{ name: tab.name }"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          :d="tab.icon"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>{{ tab.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.tabbar {
  display: none;
}
@media (max-width: 720px) {
  .tabbar {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 70;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--line);
    background: var(--surface);
  }
  .tab {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 48px;
    color: var(--ink-400);
    font-size: var(--fs-11);
  }
  .tab--active {
    color: var(--brand-600);
    font-weight: 600;
  }
}
</style>
