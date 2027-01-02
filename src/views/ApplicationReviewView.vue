<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useApplicationStore } from '@/stores/application'
import { useUserStore } from '@/stores/user'
import { applicationStatusLabels, findActivity, joinedCount } from '@/services/applications'
import { useToast } from '@/composables/useToast'
import ApplicationStatusBadge from '@/components/profile/ApplicationStatusBadge.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import BaseModal from '@/components/common/BaseModal.vue'

const route = useRoute()
const user = useUserStore()
const store = useApplicationStore()
const filter = ref('pending')
const target = ref(null)
const activity = computed(() => findActivity(route.params.id))
const authorized = computed(() =>
  Boolean(user.currentUser && activity.value?.organizer?.id === user.currentUser.id),
)
const applications = computed(() =>
  store.received.filter((item) => item.activityId === route.params.id),
)
const filters = { all: '全部', ...applicationStatusLabels }
const counts = computed(() => {
  const result = { all: applications.value.length }
  for (const { status } of applications.value) result[status] = (result[status] || 0) + 1
  return result
})
const records = computed(() =>
  filter.value === 'all'
    ? applications.value
    : applications.value.filter((item) => item.status === filter.value),
)
const { toast } = useToast()
store.refresh()

function confirmReview() {
  if (!target.value) return
  const { id, decision } = target.value
  try {
    store.review(id, decision)
    target.value = null
    toast('审核结果已保存', 'success')
  } catch (error) {
    toast(error.message, 'error')
  }
}
</script>

<template>
  <div class="page">
    <div class="container review-page">
      <header class="review-head">
        <nav class="review-crumb" aria-label="面包屑">
          <RouterLink :to="{ name: 'activities' }">活动广场</RouterLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page">申请审核</span>
        </nav>
        <h1>申请审核</h1>
      </header>
      <EmptyState
        v-if="!activity"
        title="活动不存在"
        desc="可以返回活动广场查看其他活动。"
        :show-reset="false"
      >
        <template #extra>
          <RouterLink class="btn btn--ghost" :to="{ name: 'activities' }">返回活动广场</RouterLink>
        </template>
      </EmptyState>
      <EmptyState
        v-else-if="!authorized"
        title="无法查看申请"
        desc="只有该活动的发起者可以查看和审核申请。"
        :show-reset="false"
      >
        <template #extra>
          <RouterLink
            class="btn btn--ghost"
            :to="{ name: 'activity-detail', params: { id: activity.id } }"
            >返回活动</RouterLink
          >
        </template>
      </EmptyState>
      <template v-else>
        <section class="review-card">
          <div class="review-main">
            <h2>{{ activity.title }}</h2>
            <p class="review-meta">
              已加入 {{ joinedCount(activity) }} / {{ activity.capacity }} 人 · 剩余
              {{ Math.max(0, activity.capacity - joinedCount(activity)) }} 个名额
            </p>
            <p class="review-meta">待审核申请不占名额。</p>
          </div>
          <RouterLink
            class="btn btn--ghost btn--sm"
            :to="{ name: 'activity-detail', params: { id: activity.id } }"
            >返回活动</RouterLink
          >
        </section>
        <div class="review-filters" role="group" aria-label="申请状态筛选">
          <button
            v-for="(label, status) in filters"
            :key="status"
            class="btn btn--sm"
            :class="filter === status ? 'btn--primary' : 'btn--ghost'"
            :aria-pressed="filter === status"
            type="button"
            @click="filter = status"
          >
            {{ label }} {{ counts[status] || 0 }}
          </button>
        </div>
        <div v-if="records.length" class="review-list">
          <article v-for="item in records" :key="item.id" class="review-card">
            <div class="review-main">
              <div class="review-name">
                <h3>{{ item.applicantName }}</h3>
                <ApplicationStatusBadge :status="item.status" />
              </div>
              <p class="review-meta">
                申请于 {{ new Date(item.createdAt).toLocaleString('zh-CN') }}
                <span v-if="item.reviewedAt">
                  · 审核于 {{ new Date(item.reviewedAt).toLocaleString('zh-CN') }}</span
                >
              </p>
              <p class="review-note">{{ item.note || '未填写申请说明' }}</p>
            </div>
            <div v-if="item.status === 'pending'" class="review-actions">
              <button
                class="btn btn--primary btn--sm"
                type="button"
                @click="target = { id: item.id, decision: 'approved' }"
              >
                通过
              </button>
              <button
                class="btn btn--ghost btn--sm"
                type="button"
                @click="target = { id: item.id, decision: 'rejected' }"
              >
                拒绝
              </button>
            </div>
          </article>
        </div>
        <EmptyState
          v-else
          :title="applications.length ? '暂无符合条件的申请' : '还没有申请记录'"
          :desc="
            applications.length
              ? '可以切换状态查看其他申请。'
              : '有人申请加入后，记录会显示在这里。'
          "
          :show-reset="false"
        >
          <template v-if="applications.length" #extra>
            <button class="btn btn--ghost" type="button" @click="filter = 'all'">
              查看全部申请
            </button>
          </template>
        </EmptyState>
      </template>
    </div>
    <BaseModal
      :model-value="Boolean(target)"
      :title="target?.decision === 'approved' ? '通过申请' : '拒绝申请'"
      @update:model-value="
        (open) => {
          if (!open) target = null
        }
      "
    >
      <p>
        {{
          target?.decision === 'approved' ? '确认通过申请并占用一个名额？' : '确认拒绝这条申请？'
        }}
      </p>
      <template #footer>
        <button class="btn btn--ghost" type="button" @click="target = null">取消</button>
        <button class="btn btn--primary" type="button" @click="confirmReview">
          确认{{ target?.decision === 'approved' ? '通过' : '拒绝' }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.review-page {
  padding-block: var(--sp-8);
}
.review-head,
.review-filters {
  margin-bottom: var(--sp-5);
}
.review-crumb,
.review-actions,
.review-name,
.review-filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
}
.review-crumb {
  margin-bottom: var(--sp-3);
  color: var(--ink-500);
  font-size: var(--fs-12);
}
.review-crumb a:hover {
  color: var(--brand-600);
}
.review-head h1 {
  color: var(--ink-900);
  font-size: var(--fs-28);
  line-height: 1.3;
}
.review-card {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--sp-4);
  padding: var(--sp-5);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: var(--shadow-xs);
}
section.review-card {
  margin-bottom: var(--sp-5);
}
.review-card h2 {
  font-size: var(--fs-18);
}
.review-card h3 {
  font-size: var(--fs-15);
}
.review-main {
  min-width: 0;
  overflow-wrap: anywhere;
}
.review-card > .btn,
.review-actions {
  flex-shrink: 0;
}
.review-meta,
.review-note {
  margin-top: var(--sp-2);
}
.review-meta {
  color: var(--ink-500);
  font-size: var(--fs-12);
}
.review-note {
  color: var(--ink-700);
  font-size: var(--fs-13);
  white-space: pre-wrap;
}
.review-list {
  display: grid;
  gap: var(--sp-3);
}
@media (max-width: 720px) {
  .review-page {
    padding-block: var(--sp-5);
  }
  .review-head h1 {
    font-size: var(--fs-22);
  }
  .review-card {
    flex-direction: column;
    padding: var(--sp-4);
  }
}
</style>
