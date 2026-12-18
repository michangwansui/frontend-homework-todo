<script setup>
import { onMounted, ref } from 'vue'
import ActivityCard from '@/components/activity/ActivityCard.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import { fetchActivitiesByIds } from '@/api/activity'
import { useUserStore } from '@/stores/user'

const user = useUserStore()
const loading = ref(true)
const list = ref([])

async function load() {
  loading.value = true
  try {
    const res = await fetchActivitiesByIds([...user.favorites])
    list.value = res.list
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="container">
      <header class="head">
        <div>
          <h1 class="title">我的收藏</h1>
          <p class="sub">共 {{ list.length }} 个活动，收藏状态保存在本机浏览器</p>
        </div>
        <RouterLink class="btn btn--ghost btn--sm" :to="{ name: 'activities' }"
          >去活动广场</RouterLink
        >
      </header>

      <ListSkeleton v-if="loading" :count="3" />

      <div v-else-if="list.length" class="grid-cards">
        <ActivityCard v-for="a in list" :key="a.id" :activity="a" />
      </div>

      <div v-else class="empty">
        <span class="empty-emoji">🗂️</span>
        <h3>还没有收藏任何活动</h3>
        <p>在活动卡片或详情页点一下右上角的心形，就能存到这里。</p>
        <RouterLink class="btn btn--primary" :to="{ name: 'activities' }">去活动广场</RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--sp-4);
  margin-bottom: var(--sp-6);
}
.title {
  font-size: var(--fs-28);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink-900);
}
.sub {
  margin-top: 4px;
  font-size: var(--fs-13);
  color: var(--ink-400);
}
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--sp-2);
  padding: var(--sp-16) var(--sp-4);
  background: var(--surface);
  border: 1px dashed var(--line-strong);
  border-radius: var(--r-lg);
}
.empty-emoji {
  font-size: 34px;
}
.empty h3 {
  font-size: var(--fs-16);
  color: var(--ink-900);
}
.empty p {
  font-size: var(--fs-13);
  color: var(--ink-400);
  margin-bottom: var(--sp-4);
}

/* ---------- 荧光笔标题 ---------- */
.title {
  display: inline-block;
  padding: 0 6px;
  margin-left: -6px;
  background: linear-gradient(180deg, transparent 58%, var(--marker) 58%);
  border-radius: 6px;
}
</style>
