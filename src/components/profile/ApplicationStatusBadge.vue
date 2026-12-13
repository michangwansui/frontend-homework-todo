<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: { type: String, required: true },
})

const STATUS = {
  pending: { label: '待审核', tone: 'warn' },
  approved: { label: '已通过', tone: 'ok' },
  rejected: { label: '已拒绝', tone: 'danger' },
  cancelled: { label: '已撤回', tone: 'muted' },
}

const meta = computed(() => STATUS[props.status] || { label: props.status, tone: 'muted' })
</script>

<template>
  <span class="badge" :class="`badge--${meta.tone}`">
    <i class="dot" aria-hidden="true" />
    {{ meta.label }}
  </span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  color: var(--ink-500);
  font-size: var(--fs-11);
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}
.dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}
.badge--ok {
  background: var(--ok-50);
  color: var(--ok-500);
}
.badge--warn {
  background: var(--warn-50);
  color: var(--warn-500);
}
.badge--danger {
  background: var(--danger-50);
  color: var(--danger-500);
}
.badge--muted {
  background: var(--surface-2);
  color: var(--ink-500);
}
</style>
