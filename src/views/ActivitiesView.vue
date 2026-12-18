<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SearchBar from '@/components/common/SearchBar.vue'
import FilterBar from '@/components/common/FilterBar.vue'
import SortTabs from '@/components/common/SortTabs.vue'
import ActivityCard from '@/components/activity/ActivityCard.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import ErrorState from '@/components/common/ErrorState.vue'
import PaginationBar from '@/components/common/PaginationBar.vue'
import { MOCK_FAIL_KEY } from '@/api/activity'
import { useActivityStore } from '@/stores/activity'
import { CATEGORIES, CAMPUSES } from '@/mock/activities'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const router = useRouter()
const store = useActivityStore()
const { toast } = useToast()

const keyword = ref(store.filters.keyword)
const listAnchor = ref(null)
const isRefreshing = computed(() => store.loading && store.list.length > 0)
const pendingScroll = ref(false)
const isDev = import.meta.env.DEV
const failMock = ref(localStorage.getItem(MOCK_FAIL_KEY) === '1')

/* ---------- 已选条件的可撤销胶囊 ---------- */
const activeChips = computed(() => {
  const f = store.filters
  const chips = []
  if (f.keyword)
    chips.push({
      type: 'keyword',
      key: 'keyword',
      label: `关键词：${f.keyword}`,
    })
  f.categories.forEach((id) => {
    const c = CATEGORIES.find((x) => x.id === id)
    if (c) chips.push({ type: 'category', key: id, label: c.label })
  })
  if (f.time !== 'all') {
    const map = { today: '今天', '3d': '近三天', week: '本周', month: '本月' }
    chips.push({ type: 'filter', key: 'time', label: map[f.time] })
  }
  if (f.campus !== 'all') {
    chips.push({
      type: 'filter',
      key: 'campus',
      label: CAMPUSES.find((c) => c.id === f.campus)?.label,
    })
  }
  if (f.status !== 'all') {
    const map = {
      recruiting: '招募中',
      closing: '即将截止',
      full: '已满员',
      closed: '报名已截止',
      ended: '已结束',
    }
    chips.push({ type: 'filter', key: 'status', label: map[f.status] })
  }
  return chips
})

const emptyDesc = computed(() => {
  if (!activeChips.value.length) return '换个关键词，或减少一两个筛选条件再试。'
  const names = activeChips.value.map((chip) => chip.label).join(' · ')
  return `当前筛选：${names}，可以去掉一两个再试。`
})

function changePage(page) {
  pendingScroll.value = true
  store.setPage(page)
}

// 翻页等新数据回来再滚动，否则会被路由的 scrollBehavior 覆盖回顶部
watch(
  () => store.loading,
  (loading) => {
    if (loading || !pendingScroll.value) return
    pendingScroll.value = false
    nextTick(() => {
      requestAnimationFrame(() => {
        if (!listAnchor.value) return
        const top = listAnchor.value.getBoundingClientRect().top + window.scrollY - 88
        window.scrollTo({ top, behavior: 'smooth' })
      })
    })
  },
)

function commitKeyword(value) {
  keyword.value = value
  store.filters.keyword = value
  store.fetchList({ resetPage: true })
}

function removeChip(chip) {
  if (chip.type === 'keyword') return commitKeyword('')
  if (chip.type === 'category') return store.toggleCategory(chip.key)
  store.setFilter(chip.key, 'all')
}

function resetAll() {
  keyword.value = ''
  store.resetFilters()
  toast('已清空筛选条件')
}

function toggleFailMock() {
  if (failMock.value) localStorage.setItem(MOCK_FAIL_KEY, '1')
  else localStorage.removeItem(MOCK_FAIL_KEY)
  store.fetchList({ withFacets: false })
}

/* ---------- URL <-> store 同步 ---------- */
const stableQuery = () => {
  const clean = {}
  Object.entries(route.query).forEach(([k, v]) => {
    if (v !== undefined && v !== '') clean[k] = String(v)
  })
  return clean
}

function applyRouteQuery() {
  store.hydrateFromQuery(stableQuery())
  keyword.value = store.filters.keyword
  store.fetchList()
}

// 筛选条件变化 → 写回地址栏（可分享、可前进后退）
watch(
  () => JSON.stringify(store.query),
  (json) => {
    if (route.name !== 'activities') return
    const next = JSON.parse(json)
    if (JSON.stringify(next) === JSON.stringify(stableQuery())) return
    router.replace({ name: 'activities', query: next })
  },
)

// 地址栏变化（浏览器后退、外部带参数跳转）→ 回填筛选条件
watch(
  () => JSON.stringify(stableQuery()),
  (json) => {
    if (route.name !== 'activities') return
    if (json === JSON.stringify(store.query)) return
    applyRouteQuery()
  },
)

onMounted(applyRouteQuery)
</script>

<template>
  <div class="page plaza">
    <div class="container">
      <header class="plaza-head">
        <nav class="crumb" aria-label="面包屑">
          <RouterLink :to="{ name: 'home' }">首页</RouterLink>
          <span>/</span>
          <em>活动广场</em>
        </nav>
        <div class="head-row">
          <div>
            <h1 class="plaza-title">活动广场</h1>
          </div>
          <label v-if="isDev" class="dev-toggle" title="演示「请求失败」状态用">
            <input v-model="failMock" type="checkbox" @change="toggleFailMock" />
            模拟接口失败
          </label>
        </div>
      </header>

      <SearchBar
        v-model="keyword"
        placeholder="搜活动、标签、主办方，或者「图书馆」这种地点"
        @search="commitKeyword"
      />

      <div class="filter-wrap">
        <FilterBar
          :filters="store.filters"
          :counts="store.facets.counts"
          :total="store.total"
          @update:filter="(key, value) => store.setFilter(key, value)"
          @toggle-category="(id) => store.toggleCategory(id)"
          @reset="resetAll"
        />
      </div>

      <div v-if="activeChips.length" class="active-row">
        <span class="active-label">已选 {{ activeChips.length }} 项</span>
        <button
          v-for="chip in activeChips"
          :key="chip.type + chip.key"
          class="active-chip"
          type="button"
          @click="removeChip(chip)"
        >
          {{ chip.label }}
          <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </button>
        <button class="active-clear" type="button" @click="resetAll">全部清空</button>
      </div>

      <SortTabs
        :model-value="store.sort"
        :total="store.total"
        :loading="store.loading"
        @update:model-value="(v) => store.setSort(v)"
      />

      <ErrorState
        v-if="store.error"
        :message="store.error"
        @retry="store.fetchList({ withFacets: true })"
      />

      <ListSkeleton v-else-if="store.loading && !store.list.length" :count="6" />

      <EmptyState
        v-else-if="!store.loading && !store.list.length"
        :desc="emptyDesc"
        @reset="resetAll"
      />

      <div v-else ref="listAnchor" class="results" :class="{ 'results--busy': isRefreshing }">
        <span v-if="isRefreshing" class="results-progress" aria-hidden="true" />
        <div class="grid-cards">
          <ActivityCard
            v-for="a in store.list"
            :key="a.id"
            :activity="a"
            :highlight="store.filters.keyword"
          />
        </div>
      </div>

      <PaginationBar
        v-if="!store.error && store.list.length"
        :page="store.page"
        :page-count="store.pageCount"
        :total="store.total"
        :page-size="store.pageSize"
        @change="changePage"
      />
    </div>
  </div>
</template>

<style scoped>
.plaza-head {
  margin-bottom: var(--sp-5);
}
.crumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-12);
  color: var(--ink-400);
  margin-bottom: var(--sp-3);
}
.crumb a:hover {
  color: var(--brand-600);
}
.crumb em {
  font-style: normal;
  color: var(--ink-700);
}
.head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--sp-4);
}
.plaza-title {
  font-size: var(--fs-28);
  letter-spacing: -0.02em;
  font-weight: 800;
  color: var(--ink-900);
}
.plaza-sub {
  margin-top: 4px;
  font-size: var(--fs-13);
  color: var(--ink-400);
}
.dev-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--r-pill);
  font-size: var(--fs-11);
  color: var(--ink-400);
  cursor: pointer;
  user-select: none;
}
.dev-toggle input {
  accent-color: var(--accent-500);
}
.filter-wrap {
  margin-top: var(--sp-4);
}
.active-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
}
.active-label {
  font-size: var(--fs-12);
  color: var(--ink-400);
}
.active-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 9px;
  border-radius: var(--r-pill);
  background: var(--brand-50);
  border: 1px solid var(--brand-100);
  color: var(--brand-700);
  font-size: var(--fs-12);
  transition: all 0.16s var(--ease);
}
.active-chip:hover {
  background: var(--brand-100);
}
.active-clear {
  font-size: var(--fs-12);
  color: var(--ink-400);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* ---------- 结果区：切换条件时保留旧结果，只在顶部走一条进度 ---------- */
.results {
  position: relative;
}
.results-progress {
  position: absolute;
  left: 0;
  right: 0;
  top: -10px;
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--brand-500) 35%,
    var(--brand-500) 65%,
    transparent 100%
  );
  background-size: 220% 100%;
  animation: results-bar 1s linear infinite;
}
@keyframes results-bar {
  from {
    background-position: 120% 0;
  }
  to {
    background-position: -120% 0;
  }
}
.results--busy .grid-cards {
  opacity: 0.5;
  transition: opacity 0.2s var(--ease);
  pointer-events: none;
}
.active-clear:hover {
  color: var(--accent-500);
}
@media (max-width: 720px) {
  .active-row {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding: 0 16px 4px 0;
    scrollbar-width: none;
  }
  .active-row::-webkit-scrollbar {
    display: none;
  }
  .active-label,
  .active-chip,
  .active-clear {
    flex: none;
  }
  .plaza-title {
    font-size: var(--fs-22);
  }
  .head-row {
    align-items: flex-start;
  }
  .dev-toggle {
    display: none;
  }
}

/* ---------- 荧光笔标题 ---------- */
.plaza-title {
  display: inline-block;
  padding: 0 6px;
  margin-left: -6px;
  background: linear-gradient(180deg, transparent 58%, var(--marker) 58%);
  border-radius: 6px;
}
</style>
