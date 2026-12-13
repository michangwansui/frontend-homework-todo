<script setup>
defineProps({
  tabs: { type: Array, required: true },
  active: { type: String, required: true },
  counts: { type: Object, default: () => ({}) },
})

defineEmits(['change'])
</script>

<template>
  <div class="tabs" role="tablist" aria-label="个人中心内容">
    <button
      v-for="tab in tabs"
      :key="tab.key"
      class="tab"
      :class="{ 'tab--active': active === tab.key }"
      type="button"
      role="tab"
      :aria-selected="active === tab.key"
      @click="$emit('change', tab.key)"
    >
      {{ tab.label }}
      <span v-if="counts[tab.key] !== undefined" class="count">{{ counts[tab.key] }}</span>
    </button>
  </div>
</template>

<style scoped>
.tabs {
  display: inline-flex;
  gap: 2px;
  width: fit-content;
  max-width: 100%;
  margin-top: var(--sp-5);
  padding: 4px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  overflow-x: auto;
  scrollbar-width: none;
}
.tabs::-webkit-scrollbar {
  display: none;
}
.tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  border-radius: var(--r-pill);
  color: var(--ink-500);
  font-size: var(--fs-13);
  white-space: nowrap;
  transition:
    color 0.16s var(--ease),
    background 0.16s var(--ease);
}
.tab:hover {
  color: var(--ink-900);
}
.tab--active {
  background: var(--brand-600);
  color: #fff;
  font-weight: 600;
  box-shadow: var(--shadow-xs);
}
.count {
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: var(--r-pill);
  background: var(--surface);
  color: var(--ink-500);
  font-size: var(--fs-11);
  line-height: 20px;
  text-align: center;
}
.tab--active .count {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}
@media (max-width: 720px) {
  .tabs {
    width: 100%;
  }
  .tab {
    flex: 1;
    justify-content: center;
    min-height: 40px;
    padding: 0 8px;
    font-size: var(--fs-12);
  }
}
</style>
