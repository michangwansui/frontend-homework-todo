<script setup>
import { computed } from 'vue'

const props = defineProps({
  user: { type: Object, required: true },
  stats: { type: Array, default: () => [] },
})

const initial = computed(() => props.user?.name?.slice(0, 1) || '我')
const subtitle = computed(() =>
  [props.user?.college, props.user?.account || props.user?.studentId].filter(Boolean).join(' · '),
)
</script>

<template>
  <header class="profile-head">
    <div class="identity">
      <span
        class="avatar"
        :style="{ background: user.avatarColor || 'var(--brand-600)' }"
        aria-hidden="true"
      >
        {{ initial }}
      </span>
      <div class="text">
        <h2 class="name">{{ user.name }}</h2>
        <p v-if="subtitle" class="meta">{{ subtitle }}</p>
        <p v-else class="meta">完善资料，让同学更了解你</p>
      </div>
    </div>

    <div v-if="stats.length" class="stats" aria-label="个人数据">
      <div v-for="item in stats" :key="item.label" class="stat">
        <strong>{{ item.value ?? '—' }}</strong>
        <span>{{ item.label }}</span>
      </div>
    </div>
  </header>
</template>

<style scoped>
.profile-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-6);
  padding: var(--sp-6);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-sm);
}
.identity {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  min-width: 0;
}
.avatar {
  display: grid;
  place-items: center;
  width: 68px;
  height: 68px;
  flex: none;
  border-radius: 22px;
  color: #fff;
  font-size: var(--fs-28);
  font-weight: 700;
  line-height: 1;
}
.text {
  min-width: 0;
}
.name {
  color: var(--ink-900);
  font-size: var(--fs-28);
  font-weight: 700;
  line-height: 1.25;
}
.meta {
  margin-top: 4px;
  color: var(--ink-500);
  font-size: var(--fs-13);
}
.stats {
  display: flex;
  align-items: center;
  gap: var(--sp-6);
  flex: none;
}
.stat {
  min-width: 56px;
  text-align: center;
}
.stat strong {
  display: block;
  color: var(--ink-900);
  font-size: var(--fs-22);
  line-height: 1.2;
}
.stat span {
  display: block;
  margin-top: 2px;
  color: var(--ink-500);
  font-size: var(--fs-12);
}
@media (max-width: 720px) {
  .profile-head {
    flex-direction: column;
    align-items: stretch;
    gap: var(--sp-4);
    padding: var(--sp-5);
  }
  .avatar {
    width: 56px;
    height: 56px;
    border-radius: 18px;
    font-size: var(--fs-22);
  }
  .name {
    font-size: var(--fs-22);
  }
  .stats {
    justify-content: space-between;
    padding-top: var(--sp-4);
    border-top: 1px solid var(--line);
  }
  .stat {
    flex: 1;
  }
}
</style>
