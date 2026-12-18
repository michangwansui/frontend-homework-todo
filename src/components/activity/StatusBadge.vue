<script setup>
import { computed } from 'vue'
import { STATUS_MAP } from '@/mock/activities'
import { countdown } from '@/utils/format'

const props = defineProps({
  status: { type: String, required: true },
  deadline: { type: String, default: '' },
  showCountdown: { type: Boolean, default: false },
  size: { type: String, default: 'md' },
})

const meta = computed(() => STATUS_MAP[props.status] || { label: props.status, tone: 'muted' })
const left = computed(() => (props.deadline ? countdown(props.deadline) : null))
</script>

<template>
  <span class="badge" :class="[`badge--${meta.tone}`, `badge--${size}`]">
    <span class="badge-dot" />
    {{ meta.label }}
    <em v-if="showCountdown && left && !left.over" class="badge-extra">{{ left.text }}</em>
  </span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: var(--r-pill);
  font-size: var(--fs-11);
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  background: color-mix(in srgb, var(--surface) 86%, transparent);
  backdrop-filter: blur(6px);
  color: var(--ink-700);
}
.badge-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}
.badge--ok {
  color: var(--ok-500);
  background: color-mix(in srgb, var(--ok-500) 14%, var(--surface));
}
.badge--warn {
  color: var(--warn-500);
  background: color-mix(in srgb, var(--warn-500) 16%, var(--surface));
}
.badge--muted {
  color: var(--ink-500);
  background: color-mix(in srgb, var(--ink-500) 10%, var(--surface));
}
.badge--danger {
  color: var(--danger-500);
  background: color-mix(in srgb, var(--danger-500) 14%, var(--surface));
}
.badge--lg {
  padding: 6px 12px;
  font-size: var(--fs-12);
}
.badge-extra {
  font-style: normal;
  font-weight: 500;
  opacity: 0.85;
}

.badge {
  border: 1px solid color-mix(in srgb, currentColor 26%, transparent);
  box-shadow: var(--shadow-xs);
}
</style>
