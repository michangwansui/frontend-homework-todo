<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ActivityCard from '@/components/activity/ActivityCard.vue'
import StatusBadge from '@/components/activity/StatusBadge.vue'
import ApplicationStatusBadge from '@/components/profile/ApplicationStatusBadge.vue'
import ProfileHeader from '@/components/profile/ProfileHeader.vue'
import ProfileTabs from '@/components/profile/ProfileTabs.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import ErrorState from '@/components/common/ErrorState.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import { fetchActivities, resolveStatus } from '@/api/activity'
import {
  cancelActivity as cancelMyActivity,
  findMyActivity,
  removeActivity as removeMyActivity,
} from '@/api/myActivities'
import { joinedCount } from '@/services/applications'
import { hideActivity, isHidden, removeActivity, restoreActivity } from '@/services/activityAdmin'
import { useUserStore } from '@/stores/user'
import { useApplicationStore } from '@/stores/application'
import { useToast } from '@/composables/useToast'
import { formatRange, fromNow } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const applications = useApplicationStore()
const { toast } = useToast()

const tabs = [
  { key: 'published', label: '我的发布' },
  { key: 'applications', label: '我的申请' },
  { key: 'favorites', label: '我的收藏' },
]
const tabKeys = tabs.map((tab) => tab.key)
const activeTab = ref(tabKeys.includes(route.query.tab) ? route.query.tab : 'published')
const activities = ref([])
const loading = ref(true)
const error = ref('')
const confirmState = ref(null)

const myPublished = computed(() =>
  activities.value.filter((item) => item.organizer?.id === user.currentUser?.id),
)

const myApplications = computed(() =>
  applications.mine.map((record) => ({
    ...record,
    activity: activities.value.find((item) => item.id === record.activityId),
  })),
)

const myFavorites = computed(() =>
  user.favorites.map((id) => activities.value.find((item) => item.id === id)).filter(Boolean),
)

const counts = computed(() => ({
  published: myPublished.value.length,
  applications: myApplications.value.length,
  favorites: myFavorites.value.length,
}))

const stats = computed(() => [
  { label: '发布', value: loading.value ? null : myPublished.value.length },
  { label: '申请', value: loading.value ? null : myApplications.value.length },
  { label: '收藏', value: loading.value ? null : myFavorites.value.length },
])

const pendingByActivity = computed(() => {
  const result = {}
  for (const record of applications.received) {
    if (record.status === 'pending') {
      result[record.activityId] = (result[record.activityId] || 0) + 1
    }
  }
  return result
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    // 统一活动查询：包含 C 发布到本机的活动；个人中心还需要看到已下架活动
    const res = await fetchActivities({ pageSize: 100, includeHidden: true })
    activities.value = res.list
  } catch (e) {
    error.value = e.message || '个人中心加载失败'
  } finally {
    loading.value = false
  }
}

function liveStatus(activity) {
  if (isHidden(activity.id)) return 'offline'
  return resolveStatus({ ...activity, joined: joinedCount(activity) })
}

function isLocalActivity(id) {
  return Boolean(findMyActivity(id))
}

function askConfirm(options) {
  confirmState.value = options
}

async function runConfirm() {
  const current = confirmState.value
  if (!current) return
  confirmState.value = null
  try {
    await current.action()
    toast(current.success || '操作成功', 'success')
  } catch (e) {
    toast(e.message || '操作失败', 'error')
  }
}

function openCancel(application) {
  askConfirm({
    title: '撤回申请',
    message: `撤回「${application.activity?.title || '这条申请'}」后可以重新申请，确定吗？`,
    confirmText: '确认撤回',
    success: '已撤回申请',
    action: () => applications.cancel(application.id),
  })
}

function openCancelActivity(activity) {
  askConfirm({
    title: '取消活动',
    message: `取消「${activity.title}」后，活动仍会显示“已取消”，但不能再接受申请。`,
    confirmText: '取消活动',
    success: '活动已取消',
    action: async () => {
      await cancelMyActivity(activity.id)
      await load()
    },
  })
}

function openOffline(activity) {
  askConfirm({
    title: '下架活动',
    message: `下架「${activity.title}」后，活动广场将不再展示，但你可以随时重新上架。`,
    confirmText: '下架',
    success: '活动已下架',
    action: async () => {
      hideActivity(activity.id)
      await load()
    },
  })
}

function openRestore(activity) {
  askConfirm({
    title: '重新上架',
    message: `重新上架「${activity.title}」后，活动会回到活动广场。`,
    confirmText: '重新上架',
    success: '活动已重新上架',
    action: async () => {
      restoreActivity(activity.id)
      await load()
    },
  })
}

function openRemove(activity) {
  askConfirm({
    title: '删除活动',
    message: `删除「${activity.title}」后不可恢复，相关申请记录仍会保留。`,
    confirmText: '确认删除',
    danger: true,
    success: '活动已删除',
    action: async () => {
      if (findMyActivity(activity.id)) {
        await removeMyActivity(activity.id)
      } else {
        removeActivity(activity.id)
      }
      await load()
    },
  })
}

function changeTab(tab) {
  activeTab.value = tab
  router.replace({ query: { ...route.query, tab } })
}

onMounted(load)

watch(
  () => route.query.tab,
  (tab) => {
    if (tabKeys.includes(tab)) activeTab.value = tab
  },
)
</script>

<template>
  <div class="page profile-page">
    <div class="container profile-container">
      <header class="profile-page-head">
        <nav class="crumb" aria-label="面包屑">
          <RouterLink :to="{ name: 'home' }">首页</RouterLink>
          <span>/</span>
          <em>个人中心</em>
        </nav>
        <div class="head-row">
          <div>
            <h1 class="page-title">个人中心</h1>
            <p class="page-sub">我的发布、申请和收藏，都收在这里。</p>
          </div>
          <RouterLink class="btn btn--ghost btn--sm" :to="{ name: 'activities' }">
            去活动广场
          </RouterLink>
        </div>
      </header>

      <ProfileHeader v-if="user.currentUser" :user="user.currentUser" :stats="stats" />

      <ProfileTabs :tabs="tabs" :active="activeTab" :counts="counts" @change="changeTab" />

      <ErrorState v-if="error" :message="error" @retry="load" />
      <ListSkeleton v-else-if="loading" :count="3" />

      <template v-else>
        <section v-if="activeTab === 'published'" class="panel" aria-label="我的发布">
          <div v-if="myPublished.length" class="rows">
            <article v-for="item in myPublished" :key="item.id" class="profile-row">
              <div class="row-main">
                <div class="row-head">
                  <RouterLink
                    class="row-title"
                    :to="{ name: 'activity-detail', params: { id: item.id } }"
                  >
                    {{ item.title }}
                  </RouterLink>
                  <StatusBadge :status="liveStatus(item)" />
                </div>
                <p class="row-meta">
                  {{ formatRange(item.startTime, item.endTime) }} · {{ item.venue }}
                </p>
                <p class="row-meta">{{ joinedCount(item) }}/{{ item.capacity }} 人已加入</p>
              </div>

              <div class="row-actions">
                <span v-if="pendingByActivity[item.id]" class="pending">
                  {{ pendingByActivity[item.id] }} 条待审核
                </span>
                <RouterLink
                  v-if="isLocalActivity(item.id) && item.status !== 'cancelled'"
                  class="btn btn--ghost btn--sm"
                  :to="{ name: 'activity-edit', params: { id: item.id } }"
                >
                  编辑
                </RouterLink>
                <button
                  v-if="isLocalActivity(item.id) && item.status !== 'cancelled'"
                  class="btn btn--ghost btn--sm"
                  type="button"
                  @click="openCancelActivity(item)"
                >
                  取消活动
                </button>
                <RouterLink
                  v-if="pendingByActivity[item.id]"
                  class="btn btn--ghost btn--sm"
                  :to="{ name: 'application-review', params: { id: item.id } }"
                >
                  去审核
                </RouterLink>
                <RouterLink
                  v-else
                  class="btn btn--ghost btn--sm"
                  :to="{ name: 'activity-detail', params: { id: item.id } }"
                >
                  查看活动
                </RouterLink>
                <button
                  v-if="isHidden(item.id)"
                  class="btn btn--ghost btn--sm"
                  type="button"
                  @click="openRestore(item)"
                >
                  重新上架
                </button>
                <button
                  v-else-if="!isLocalActivity(item.id)"
                  class="btn btn--ghost btn--sm"
                  type="button"
                  @click="openOffline(item)"
                >
                  下架
                </button>
                <button
                  class="btn btn--ghost btn--sm row-danger"
                  type="button"
                  @click="openRemove(item)"
                >
                  删除
                </button>
              </div>
            </article>
          </div>

          <EmptyState
            v-else
            title="还没有发布活动"
            desc="发布一个活动，找到和你同路的人。"
            :show-reset="false"
          >
            <template #extra>
              <RouterLink class="btn btn--primary" :to="{ name: 'publish' }"> 去发布 </RouterLink>
            </template>
          </EmptyState>
        </section>

        <section v-else-if="activeTab === 'applications'" class="panel" aria-label="我的申请">
          <div v-if="myApplications.length" class="rows">
            <article v-for="item in myApplications" :key="item.id" class="profile-row">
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
            v-else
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
        </section>

        <section v-else class="panel" aria-label="我的收藏">
          <div v-if="myFavorites.length" class="grid-cards">
            <ActivityCard v-for="item in myFavorites" :key="item.id" :activity="item" />
          </div>

          <EmptyState
            v-else
            title="还没有收藏任何活动"
            desc="在活动卡片或详情页点一下右上角的心形，就能存到这里。"
            :show-reset="false"
          >
            <template #extra>
              <RouterLink class="btn btn--primary" :to="{ name: 'activities' }">
                去找找感兴趣的活动
              </RouterLink>
            </template>
          </EmptyState>
        </section>
      </template>
    </div>

    <BaseModal
      :model-value="Boolean(confirmState)"
      :title="confirmState?.title || '请确认'"
      @update:model-value="
        (open) => {
          if (!open) confirmState = null
        }
      "
    >
      <p class="confirm-text">{{ confirmState?.message }}</p>
      <template #footer>
        <button class="btn btn--ghost" type="button" @click="confirmState = null">取消</button>
        <button
          class="btn"
          :class="confirmState?.danger ? 'btn--danger' : 'btn--primary'"
          type="button"
          @click="runConfirm"
        >
          {{ confirmState?.confirmText || '确定' }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.profile-page {
  padding-top: var(--sp-8);
}
.profile-container {
  max-width: var(--maxw);
}
.profile-page-head {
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
.panel {
  margin-top: var(--sp-5);
}
.rows {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.profile-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--sp-5);
  padding: var(--sp-5);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-xs);
  transition:
    border-color 0.16s var(--ease),
    box-shadow 0.16s var(--ease),
    transform 0.16s var(--ease);
}
.profile-row:hover {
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
.pending {
  color: var(--warn-500);
  font-size: var(--fs-12);
  font-weight: 600;
  white-space: nowrap;
}
.row-danger {
  color: var(--danger-500);
}
.row-danger:hover {
  border-color: var(--danger-500);
  background: var(--danger-50);
  color: var(--danger-500);
}
.btn--danger {
  background: var(--danger-500);
  color: #fff;
  box-shadow: none;
}
.btn--danger:hover {
  filter: brightness(0.94);
}
.confirm-text {
  color: var(--ink-700);
  font-size: var(--fs-14);
  line-height: 1.8;
}
@media (max-width: 720px) {
  .profile-page {
    padding-top: var(--sp-5);
  }
  .head-row {
    align-items: flex-start;
    flex-direction: column;
  }
  .page-title {
    font-size: var(--fs-22);
  }
  .profile-row {
    flex-direction: column;
    gap: var(--sp-3);
    padding: var(--sp-4);
  }
  .row-actions {
    justify-content: flex-start;
  }
}
</style>
