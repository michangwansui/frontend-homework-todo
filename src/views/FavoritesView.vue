<script setup>
import { computed, onMounted, ref } from 'vue'
import ActivityCard from '@/components/activity/ActivityCard.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import ErrorState from '@/components/common/ErrorState.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import { fetchActivitiesByIds } from '@/api/activity'
import { useUserStore } from '@/stores/user'

const user = useUserStore()
const loading = ref(true)
const error = ref('')
const list = ref([])

const visibleList = computed(() => list.value.filter((item) => user.favorites.includes(item.id)))

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetchActivitiesByIds([...user.favorites])
    list.value = res.list
  } catch (e) {
    error.value = e.message || '收藏加载失败'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="container">
      <header class="page-head">
        <nav class="crumb" aria-label="面包屑">
          <RouterLink :to="{ name: 'home' }">首页</RouterLink>
          <span>/</span>
          <em>我的收藏</em>
        </nav>
        <div class="head-row">
          <div>
            <h1 class="title">我的收藏</h1>
            <p class="sub">共 {{ visibleList.length }} 个活动，收藏状态保存在本机浏览器</p>
          </div>
          <RouterLink class="btn btn--ghost btn--sm" :to="{ name: 'activities' }">
            去活动广场
          </RouterLink>
        </div>
      </header>

      <ErrorState v-if="error" :message="error" @retry="load" />
      <ListSkeleton v-else-if="loading" :count="3" />

      <div v-else-if="visibleList.length" class="grid-cards">
        <ActivityCard v-for="a in visibleList" :key="a.id" :activity="a" />
      </div>

      <EmptyState
        v-else
        title="还没有收藏任何活动"
        desc="在活动卡片或详情页点一下右上角的心形，就能存到这里。"
        :show-reset="false"
      >
        <template #extra>
          <RouterLink class="btn btn--primary" :to="{ name: 'activities' }">
            去活动广场
          </RouterLink>
        </template>
      </EmptyState>
    </div>
  </div>
</template>

<style scoped>
.page-head {
  margin-bottom: var(--sp-6);
}
.crumb {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: var(--sp-3);
  color: var(--ink-400);
  font-size: var(--fs-12);
}
.crumb a:hover {
  color: var(--brand-600);
}
.crumb em {
  color: var(--ink-700);
  font-style: normal;
}
.head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--sp-4);
}
.title {
  color: var(--ink-900);
  font-size: var(--fs-28);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.3;
}
.sub {
  margin-top: 4px;
  color: var(--ink-500);
  font-size: var(--fs-13);
}
@media (max-width: 720px) {
  .page-head {
    margin-bottom: var(--sp-5);
  }
  .head-row {
    align-items: flex-start;
    flex-direction: column;
  }
  .title {
    font-size: var(--fs-22);
  }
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
