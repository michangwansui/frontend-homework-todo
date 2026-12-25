<script setup>
import { computed, ref } from 'vue'
import ApplicationStatusBadge from '@/components/profile/ApplicationStatusBadge.vue'
import StatusBadge from '@/components/activity/StatusBadge.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { useApplicationStore } from '@/stores/application'
import { findActivity, joinedCount } from '@/services/applications'
import { resolveStatus } from '@/api/activity'
import { isHidden } from '@/services/activityAdmin'
import { useToast } from '@/composables/useToast'
import { formatRange, fromNow } from '@/utils/format'

const store = useApplicationStore()
const { toast } = useToast()
store.refresh()

const filters = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待审核' },
  { key: 'approved', label: '已通过' },
  { key: 'rejected', label: '已拒绝' },
  { key: 'cancelled', label: '已撤回' },
]
const activeFilter = ref('all')
const cancelTarget = ref(null)

const records = computed(() =>
  store.mine.map((record) => {
    const activity = findActivity(record.activityId)
    return {
      ...record,
      activity: activity
        ? {
            ...activity,
            status: isHidden(activity.id)
              ? 'offline'
              : resolveStatus({ ...activity, joined: joinedCount(activity) }),
          }
        : null,
    }
  }),
)

const counts = computed(() => {
  const result = { all: records.value.length }
  for (const record of records.value) {
    result[record.status] = (result[record.status] || 0) + 1
  }
  return result
})

const visibleRecords = computed(() =>
  activeFilter.value === 'all'
    ? records.value
    : records.value.filter((record) => record.status === activeFilter.value),
)

function openCancel(application) {
  cancelTarget.value = application
}

function confirmCancel() {
  const target = cancelTarget.value
  if (!target) return
  try {
    store.cancel(target.id)
    cancelTarget.value = null
    toast('已撤回申请', 'success')
  } catch (error) {
    toast(error.message || '撤回失败', 'error')
  }
}
</script>

<template>
  <div class="page applications-page">
    <div class="container applications-container">
      <header class="page-head">
        <nav class="crumb" aria-label="面包屑">
          <RouterLink :to="{ name: 'home' }">首页</RouterLink>
          <span>/</span>
          <em>我的申请</em>
        </nav>
        <div class="head-row">
          <div>
            <h1 class="page-title">我的申请</h1>
            <p class="page-sub">查看申请结果；待审核申请可以撤回。</p>
          </div>
          <div class="head-actions">
            <RouterLink class="btn btn--ghost btn--sm" :to="{ name: 'profile' }">
              返回个人中心
            </RouterLink>
            <RouterLink class="btn btn--ghost btn--sm" :to="{ name: 'activities' }">
              去活动广场
            </RouterLink>
          </div>
        </div>
      </header>

      <div class="filters" role="tablist" aria-label="申请状态筛选">
        <button
          v-for="filter in filters"
          :key="filter.key"
          class="filter"
          :class="{ 'filter--active': activeFilter === filter.key }"
          type="button"
          role="tab"
          :aria-selected="activeFilter === filter.key"
          @click="activeFilter = filter.key"
        >
          {{ filter.label }}
          <span class="filter-count">{{ counts[filter.key] || 0 }}</span>
        </button>
      </div>

      <div v-if="visibleRecords.length" class="rows">
        <article v-for="item in visibleRecords" :key="item.id" class="application-row">
          <div class="row-main">
            <div class="row-head">
              <RouterLink
                v-if="item.activity"
                class="row-title"
                :to="{ name: 'activity-detail', params: { id: item.activityId } }"
              >
                {{ item.activity.title }}
              </RouterLink>
              <span v-else class="row-title row-title--muted">活动已移除</span>

              <ApplicationStatusBadge :status="item.status" />
              <StatusBadge
                v-if="item.activity && ['cancelled', 'offline'].includes(item.activity.status)"
                :status="item.activity.status"
              />
            </div>

            <p class="row-meta">
              申请于 {{ fromNow(item.createdAt) }}
              <span v-if="item.reviewedAt"> · 审核于 {{ fromNow(item.reviewedAt) }}</span>
            </p>
            <p v-if="item.activity" class="row-meta">
              {{ formatRange(item.activity.startTime, item.activity.endTime) }} ·
              {{ item.activity.venue }}
            </p>
            <p v-if="item.note" class="row-note">“{{ item.note }}”</p>
            <p v-if="item.activity?.status === 'cancelled'" class="row-alert">
              活动已被发起者取消，申请不会再进入审核。
            </p>
            <p v-else-if="item.activity?.status === 'offline'" class="row-alert">
              活动已下架，暂不公开展示。
            </p>
          </div>

          <div class="row-actions">
            <button
              v-if="item.status === 'pending'"
              class="btn btn--ghost btn--sm"
              type="button"
              @click="openCancel(item)"
            >
              撤回申请
            </button>
            <RouterLink
              v-if="item.activity"
              class="btn btn--ghost btn--sm"
              :to="{ name: 'activity-detail', params: { id: item.activityId } }"
            >
              查看活动
            </RouterLink>
          </div>
        </article>
      </div>

      <EmptyState
        v-else-if="!records.length"
        title="还没有申请记录"
        desc="去活动广场看看，找到感兴趣的活动就申请加入。"
        :show-reset="false"
      >
        <template #extra>
          <RouterLink class="btn btn--primary" :to="{ name: 'activities' }">
            去活动广场
          </RouterLink>
        </template>
      </EmptyState>

      <EmptyState
        v-else
        :title="`当前没有${filters.find((item) => item.key === activeFilter)?.label || ''}的申请`"
        desc="可以切换状态查看，或回到全部申请。"
        :show-reset="false"
      >
        <template #extra>
          <button class="btn btn--primary" type="button" @click="activeFilter = 'all'">
            查看全部申请
          </button>
        </template>
      </EmptyState>
    </div>

    <BaseModal
      :model-value="Boolean(cancelTarget)"
      title="撤回申请"
      @update:model-value="
        (open) => {
          if (!open) cancelTarget = null
        }
      "
    >
      <p class="confirm-text">
        撤回「{{ cancelTarget?.activity?.title || '这条申请' }}」后可以重新申请，确定吗？
      </p>
      <template #footer>
        <button class="btn btn--ghost" type="button" @click="cancelTarget = null">取消</button>
        <button class="btn btn--primary" type="button" @click="confirmCancel">确认撤回</button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.applications-page {
  padding-top: var(--sp-8);
}
.applications-container {
  max-width: var(--maxw);
}
.page-head {
  margin-bottom: var(--sp-5);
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
.page-title {
  color: var(--ink-900);
  font-size: var(--fs-28);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.3;
}
.page-sub {
  margin-top: 4px;
  color: var(--ink-500);
  font-size: var(--fs-13);
}
.head-actions {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex-wrap: wrap;
}
.filters {
  display: flex;
  gap: var(--sp-2);
  margin-bottom: var(--sp-5);
  overflow-x: auto;
  scrollbar-width: none;
}
.filters::-webkit-scrollbar {
  display: none;
}
.filter {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  height: 34px;
  padding: 0 13px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--surface);
  color: var(--ink-500);
  font-size: var(--fs-13);
  white-space: nowrap;
}
.filter:hover {
  border-color: var(--brand-300);
  color: var(--ink-900);
}
.filter--active {
  border-color: var(--brand-600);
  background: var(--brand-600);
  color: #fff;
  font-weight: 600;
}
.filter-count {
  font-size: var(--fs-11);
  opacity: 0.75;
}
.rows {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.application-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--sp-5);
  padding: var(--sp-5);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: var(--shadow-xs);
  transition:
    border-color 0.16s var(--ease),
    box-shadow 0.16s var(--ease),
    transform 0.16s var(--ease);
}
.application-row:hover {
  border-color: var(--brand-300);
  box-shadow: var(--shadow-sm);
  transform: translateY(-1px);
}
.row-main {
  min-width: 0;
}
.row-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
}
.row-title {
  color: var(--ink-900);
  font-size: var(--fs-15);
  font-weight: 600;
  overflow-wrap: anywhere;
}
.row-title:hover {
  color: var(--brand-600);
}
.row-title--muted {
  color: var(--ink-400);
}
.row-meta {
  margin-top: 6px;
  color: var(--ink-500);
  font-size: var(--fs-12);
}
.row-note {
  margin-top: 8px;
  color: var(--ink-700);
  font-size: var(--fs-13);
  line-height: 1.7;
}
.row-alert {
  margin-top: 8px;
  color: var(--danger-500);
  font-size: var(--fs-12);
  line-height: 1.6;
}
.row-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--sp-2);
  flex: none;
  flex-wrap: wrap;
}
.confirm-text {
  color: var(--ink-700);
  font-size: var(--fs-14);
  line-height: 1.8;
}
@media (max-width: 720px) {
  .applications-page {
    padding-top: var(--sp-5);
  }
  .head-row {
    align-items: flex-start;
    flex-direction: column;
  }
  .page-title {
    font-size: var(--fs-22);
  }
  .filter {
    height: 38px;
  }
  .application-row {
    flex-direction: column;
    gap: var(--sp-3);
    padding: var(--sp-4);
  }
  .row-actions {
    justify-content: flex-start;
  }
}
</style>
