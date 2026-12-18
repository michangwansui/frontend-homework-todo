<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ActivityCard from '@/components/activity/ActivityCard.vue'
import StatusBadge from '@/components/activity/StatusBadge.vue'

import BaseModal from '@/components/common/BaseModal.vue'
import ErrorState from '@/components/common/ErrorState.vue'
import { fetchActivityById, fetchRelated } from '@/api/activity'
import { cancelActivity } from '@/api/myActivities'
import { campusMap, categoryMap } from '@/mock/activities'
import { countdown, formatRange, monthDay, percent } from '@/utils/format'
import { useUserStore } from '@/stores/user'
import { useApplicationStore } from '@/stores/application'
import { applicationStatusLabels } from '@/services/applications'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const applications = useApplicationStore()
const isOrganizer = computed(() => state.value.activity?.organizer.id === user.currentUser?.id)
const { toast } = useToast()

const state = ref({ loading: true, error: '', activity: null, related: [] })
const applyOpen = ref(false)
const note = ref('')
const submitting = ref(false)

const campusLabel = computed(() => campusMap[state.value.activity?.campus]?.label || '')
const cat = computed(() => categoryMap[state.value.activity?.category] || {})
const left = computed(() =>
  state.value.activity ? countdown(state.value.activity.deadline) : { over: true, text: '' },
)
const progress = computed(() =>
  state.value.activity ? percent(state.value.activity.joined, state.value.activity.capacity) : 0,
)
const isFav = computed(() =>
  state.value.activity ? user.isFavorite(state.value.activity.id) : false,
)
const application = computed(() =>
  state.value.activity ? applications.applicationOf(state.value.activity.id) : null,
)

/** 发起者本人：详情页多出「编辑活动 / 取消活动」入口 */
const isOwner = computed(() => {
  const a = state.value.activity
  if (!a || !user.isLoggedIn) return false
  return (a.ownerId || a.organizer?.id) === user.currentUser?.id
})
const cancelOpen = ref(false)
const cancelling = ref(false)

/** 发起人常说的几句话，按活动类型给个参考 */
const NOTES = {
  competition: '队伍基本齐了，就差个写代码的，来了直接一起打。',
  study: '主要是互相看着点进度，来不了提前说一声就行。',
  sports: '水平差不多就能打，人凑齐了最重要。',
  volunteer: '活儿不重，就是需要人搭把手，结束了请大家吃饭。',
  lecture: '感兴趣就来听，位置不多，早点到。',
  club: '空手来就行，第一次见面不用带什么。',
  outdoor: '路上会等走得慢的，不用担心跟不上。',
  art: '可以带朋友一起来，提前跟我说一声好留票。',
}
const organizerNote = computed(() => {
  const a = state.value.activity
  return a ? NOTES[a.category] || '' : ''
})
const canApply = computed(() => {
  const a = state.value.activity
  if (!a) return false
  return !isOrganizer.value && (a.status === 'recruiting' || a.status === 'closing')
})

async function load(id) {
  state.value = { loading: true, error: '', activity: null, related: [] }
  try {
    const [activity, related] = await Promise.all([fetchActivityById(id), fetchRelated(id, 3)])
    state.value.activity = activity
    state.value.related = related.list
  } catch (e) {
    state.value.error = e.message || '活动加载失败'
  } finally {
    state.value.loading = false
  }
}

function requireLogin() {
  if (user.isLoggedIn) return true
  toast('请先登录')
  router.push({ name: 'login', query: { redirect: route.fullPath } })
  return false
}

function toggleFav() {
  if (!requireLogin()) return
  const added = user.toggleFavorite(state.value.activity.id)
  toast(added ? '已加入收藏' : '已取消收藏', added ? 'success' : 'info')
}

async function share() {
  const url = window.location.href
  try {
    await navigator.clipboard.writeText(url)
    toast('链接已复制，去分享给同学吧', 'success')
  } catch {
    toast('复制失败，请手动复制地址栏链接')
  }
}

function openApply() {
  if (!requireLogin()) return
  if (!canApply.value) return
  note.value = ''
  applyOpen.value = true
}

function submitApply() {
  if (submitting.value) return
  submitting.value = true
  try {
    applications.submit(state.value.activity.id, note.value)
    applyOpen.value = false
    toast('申请已提交，等待发起者审核', 'success')
  } catch (error) {
    toast(error.message, 'error')
  } finally {
    submitting.value = false
  }
}

function cancelApply() {
  try {
    applications.cancel(application.value.id)
    toast('已撤回申请', 'info')
  } catch (error) {
    toast(error.message, 'error')
  }
}

/** 发起者取消活动：取消后详情页变成「已取消」，申请入口关闭 */
async function confirmCancel() {
  cancelling.value = true
  try {
    const id = state.value.activity.id
    await cancelActivity(id)
    state.value.activity = await fetchActivityById(id)
    cancelOpen.value = false
    toast('活动已取消，报名入口已经关闭', 'info')
  } catch (e) {
    toast(e.message || '取消失败，请稍后重试', 'error')
  } finally {
    cancelling.value = false
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (id && route.name === 'activity-detail') load(id)
  },
  { immediate: true },
)
</script>

<template>
  <div class="page detail">
    <div class="container">
      <nav class="crumb" aria-label="面包屑">
        <RouterLink :to="{ name: 'home' }">首页</RouterLink>
        <span>/</span>
        <RouterLink :to="{ name: 'activities' }">活动广场</RouterLink>
        <span>/</span>
        <em>{{ state.activity?.title || '活动详情' }}</em>
      </nav>

      <ErrorState v-if="state.error" :message="state.error" @retry="load(route.params.id)" />

      <div v-else-if="state.loading" class="loading">
        <div class="skeleton" style="height: 280px; border-radius: 20px" />
        <div class="loading-cols">
          <div class="loading-main">
            <div class="skeleton" style="height: 34px; width: 70%" />
            <div class="skeleton" style="height: 16px; width: 45%; margin-top: 14px" />
            <div class="skeleton" style="height: 150px; margin-top: 24px; border-radius: 16px" />
          </div>
          <div class="skeleton" style="height: 260px; border-radius: 16px" />
        </div>
      </div>

      <template v-else-if="state.activity">
        <p v-if="state.activity.status === 'cancelled'" class="cancel-banner" role="status">
          <strong>这个活动已被发起者取消</strong>
          <span>不再接受新的申请，已经提交的申请以发起者的回复为准。</span>
        </p>

        <div class="layout">
          <!-- 左栏 -->
          <div class="main">
            <header class="title-block">
              <img
                v-if="state.activity.cover"
                class="detail-cover"
                :src="state.activity.cover"
                alt="活动封面"
              />
              <div class="kind">
                <span class="kind-emoji">{{ cat.emoji }}</span>
                {{ cat.label }}
                <span class="kind-sep">·</span>
                {{ campusLabel }}
              </div>
              <h1 class="title">{{ state.activity.title }}</h1>
              <p class="summary">{{ state.activity.summary }}</p>
              <div class="tags">
                <span v-for="t in state.activity.tags" :key="t" class="tag">{{ t }}</span>
              </div>
              <p class="publish">
                <StatusBadge
                  :status="state.activity.status"
                  :deadline="state.activity.deadline"
                  show-countdown
                />
                <span>
                  由 {{ state.activity.organizer.name }} 发布 ·
                  {{ monthDay(state.activity.createdAt) }} · {{ state.activity.views }} 次浏览
                </span>
              </p>

              <div v-if="isOwner && !state.activity.cancelledAt" class="owner-bar">
                <span class="owner-tag">你是发起者</span>
                <RouterLink
                  class="btn btn--ghost btn--sm"
                  :to="{ name: 'activity-edit', params: { id: state.activity.id } }"
                >
                  编辑活动
                </RouterLink>
                <button
                  class="btn btn--ghost btn--sm owner-cancel"
                  type="button"
                  @click="cancelOpen = true"
                >
                  取消活动
                </button>
              </div>
            </header>

            <section class="info-card">
              <div class="info-item">
                <span class="info-icon">🕒</span>
                <div>
                  <small>活动时间</small>
                  <strong class="mono">{{
                    formatRange(state.activity.startTime, state.activity.endTime)
                  }}</strong>
                </div>
              </div>
              <div class="info-item">
                <span class="info-icon">📍</span>
                <div>
                  <small>活动地点</small>
                  <strong>{{ campusLabel }} · {{ state.activity.venue }}</strong>
                </div>
              </div>
              <div class="info-item">
                <span class="info-icon">⏳</span>
                <div>
                  <small>报名截止</small>
                  <strong class="mono"
                    >{{ monthDay(state.activity.deadline) }} · {{ left.text }}</strong
                  >
                </div>
              </div>
              <div class="info-item">
                <span class="info-icon">💴</span>
                <div>
                  <small>费用</small>
                  <strong>{{ state.activity.fee }}</strong>
                </div>
              </div>
            </section>

            <section v-if="organizerNote" class="block">
              <h2 class="block-title">发起人说</h2>
              <blockquote class="quote">
                <p>{{ organizerNote }}</p>
                <footer>
                  {{ state.activity.organizer.name }} · {{ state.activity.organizer.college }}
                </footer>
              </blockquote>
            </section>

            <section class="block">
              <h2 class="block-title">活动介绍</h2>
              <div class="prose">
                <p v-for="(p, i) in state.activity.description" :key="i">
                  {{ p }}
                </p>
              </div>
            </section>

            <section class="block">
              <h2 class="block-title">报名前确认这几条</h2>
              <ul class="req">
                <li v-for="r in state.activity.requirements" :key="r">
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path
                      d="M5 12.5l4.5 4.5L19 7"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                  {{ r }}
                </li>
              </ul>
              <p class="req-note">有不太确定的，可以在申请备注里说明。</p>
            </section>

            <section class="block">
              <h2 class="block-title">主办方</h2>
              <div class="org-card">
                <span class="org-avatar">{{ state.activity.organizer.name.slice(0, 1) }}</span>
                <div class="org-info">
                  <strong>
                    {{ state.activity.organizer.name }}
                    <span v-if="state.activity.organizer.verified" class="verified">已认证</span>
                  </strong>
                  <p>{{ state.activity.organizer.college }}</p>
                </div>
                <div class="org-contact">
                  <span class="org-contact-label">联系方式</span>
                  <template v-if="user.isLoggedIn">
                    <span class="org-contact-value">{{ state.activity.contact }}</span>
                  </template>
                  <RouterLink
                    v-else
                    class="org-contact-lock"
                    :to="{ name: 'login', query: { redirect: route.fullPath } }"
                  >
                    登录后可见
                  </RouterLink>
                </div>
              </div>
            </section>
          </div>

          <!-- 右栏：报名卡片 -->
          <aside class="side">
            <div class="apply-card">
              <div class="apply-head">
                <span class="apply-label">报名进度</span>
                <span class="apply-num">
                  <b>{{ state.activity.joined }}</b> / {{ state.activity.capacity }} 人
                </span>
              </div>
              <div class="apply-bar">
                <i :style="{ width: progress + '%' }" />
              </div>
              <p class="apply-left" :class="{ 'apply-left--urgent': left.urgent }">
                {{ left.over ? '报名已截止' : `报名截止：${left.text}` }}
              </p>

              <template v-if="isOrganizer">
                <RouterLink
                  class="btn btn--primary btn--block"
                  :to="{ name: 'application-review', params: { id: state.activity.id } }"
                  >审核申请</RouterLink
                >
              </template>
              <template
                v-else-if="application && ['pending', 'approved'].includes(application.status)"
              >
                <div class="applied">
                  <span class="applied-dot" />
                  {{ applicationStatusLabels[application.status] }}
                </div>
                <button
                  v-if="application.status === 'pending'"
                  class="btn btn--ghost btn--block"
                  type="button"
                  @click="cancelApply"
                >
                  撤回申请
                </button>
              </template>

              <template v-else>
                <p v-if="application">
                  上次申请：{{ applicationStatusLabels[application.status] }}
                </p>
                <button
                  class="btn btn--primary btn--lg btn--block"
                  type="button"
                  :disabled="!canApply"
                  @click="openApply"
                >
                  {{
                    canApply
                      ? '申请加入'
                      : state.activity.status === 'full'
                        ? '名额已满'
                        : state.activity.status === 'closed'
                          ? '报名已截止'
                          : state.activity.status === 'cancelled'
                            ? '活动已取消'
                            : '活动已结束'
                  }}
                </button>
              </template>

              <div class="apply-actions">
                <button
                  class="btn btn--ghost"
                  type="button"
                  :class="{ 'is-fav': isFav }"
                  @click="toggleFav"
                >
                  {{ isFav ? '已收藏' : '收藏' }}
                </button>
                <button class="btn btn--ghost" type="button" @click="share">分享</button>
              </div>

              <p class="apply-note">
                提交后由发起者审核，通过后占用一个名额。请勿在备注中填写敏感信息。
              </p>
              <RouterLink :to="{ name: 'my-applications' }">查看我的申请</RouterLink>
            </div>

            <div class="tip-card">
              <strong>安全提示</strong>
              <p>线下活动请结伴前往，首次见面建议选择校内公共场所；遇到收费异常请及时举报。</p>
            </div>
          </aside>
        </div>

        <!-- 相关推荐 -->
        <section v-if="state.related.length" class="section">
          <div class="section-head">
            <div>
              <h2 class="section-title">你可能还想去</h2>
              <p class="section-sub">同类或同校区的其他活动</p>
            </div>
            <RouterLink
              class="more"
              :to="{
                name: 'activities',
                query: { cat: state.activity.category },
              }"
            >
              查看同类
            </RouterLink>
          </div>
          <div class="grid-cards">
            <ActivityCard v-for="a in state.related" :key="a.id" :activity="a" />
          </div>
        </section>
      </template>
    </div>

    <BaseModal v-model="applyOpen" title="申请加入活动" width="520px">
      <div class="apply-modal">
        <div class="modal-target">
          <span class="modal-emoji">{{ cat.emoji }}</span>
          <div>
            <strong>{{ state.activity?.title }}</strong>
            <small>{{ formatRange(state.activity?.startTime, state.activity?.endTime) }}</small>
          </div>
        </div>

        <label class="field">
          <span class="field-label">给发起者留句话（选填）</span>
          <textarea
            v-model="note"
            class="input textarea"
            rows="4"
            maxlength="120"
            placeholder="简单介绍自己的相关经验或可投入的时间，通过率会更高"
          />
        </label>
        <p class="modal-hint">提交后状态为「申请中」，发起者审核通过后你会收到通知。</p>
      </div>

      <template #footer>
        <button class="btn btn--ghost" type="button" @click="applyOpen = false">取消</button>
        <button class="btn btn--primary" type="button" :disabled="submitting" @click="submitApply">
          {{ submitting ? '提交中…' : '确认申请' }}
        </button>
      </template>
    </BaseModal>

    <BaseModal v-model="cancelOpen" title="取消这个活动？" width="440px">
      <p class="cancel-text">
        取消后活动仍保留在「我的发布」里，但报名入口会关闭，详情页显示「已取消」。其他同学将无法再提交申请。
      </p>
      <template #footer>
        <button class="btn btn--ghost" type="button" @click="cancelOpen = false">再想想</button>
        <button class="btn btn--primary" type="button" :disabled="cancelling" @click="confirmCancel">
          {{ cancelling ? '处理中…' : '确认取消' }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.crumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-12);
  color: var(--ink-400);
  margin-bottom: var(--sp-4);
  overflow: hidden;
}
.crumb a:hover {
  color: var(--brand-600);
}
.crumb em {
  font-style: normal;
  color: var(--ink-700);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.loading-cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: var(--sp-6);
  margin-top: var(--sp-6);
}
.loading-main {
  padding-top: var(--sp-2);
}
.banner {
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-sm);
}
.banner-top {
  position: absolute;
  left: var(--sp-5);
  top: var(--sp-5);
}
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: var(--sp-8);
  align-items: start;
}
.kind {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 8px;
  font-size: var(--fs-12);
  color: var(--ink-500);
}
.kind-emoji {
  font-size: 13px;
}
.kind-sep {
  color: var(--ink-300);
}
.title {
  font-family: var(--font-display);
  font-size: 32px;
  line-height: 1.42;
  letter-spacing: -0.01em;
  font-weight: 700;
  color: var(--ink-900);
}
.summary {
  margin-top: var(--sp-3);
  font-size: var(--fs-15);
  line-height: 1.75;
  color: var(--ink-500);
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: var(--sp-3);
}
.publish {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: var(--sp-4);
  padding-top: var(--sp-3);
  border-top: 1px dashed var(--line);
  font-size: var(--fs-12);
  color: var(--ink-400);
}
.req li:last-child {
  border-bottom: none;
}
.info-card {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-4) var(--sp-5);
  margin-top: var(--sp-5);
  padding: var(--sp-5);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
}
.info-item {
  display: flex;
  gap: var(--sp-3);
  min-width: 0;
}
.info-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 10px;
  background: var(--surface-2);
  color: var(--brand-700);
  font-size: 16px;
}
.info-item small {
  display: block;
  font-size: var(--fs-11);
  color: var(--ink-400);
}
.info-item strong {
  display: block;
  margin-top: 2px;
  font-size: var(--fs-13);
  font-weight: 600;
  color: var(--ink-800);
  line-height: 1.5;
}
.block {
  margin-top: var(--sp-8);
}
.block-title {
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 700;
  color: var(--ink-900);
  line-height: 1.3;
}
.prose {
  margin-top: var(--sp-4);
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  font-size: var(--fs-14);
  line-height: 1.9;
  color: var(--ink-700);
}
.quote {
  margin: var(--sp-4) 0 0;
  padding: 16px 18px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-md);
}
.quote p {
  font-size: var(--fs-15);
  line-height: 1.8;
  color: var(--ink-800);
}
.quote footer {
  margin-top: 8px;
  font-size: var(--fs-12);
  color: var(--ink-400);
}
.req {
  margin-top: var(--sp-4);
  display: grid;
  gap: var(--sp-2);
}
.req li {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
  font-size: var(--fs-13);
  color: var(--ink-700);
}
.req svg {
  flex: none;
  margin-top: 4px;
  color: var(--ok-500);
}
.req-note {
  margin-top: var(--sp-3);
  font-size: var(--fs-12);
  color: var(--ink-400);
}
.org-card {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  margin-top: var(--sp-4);
  padding: var(--sp-4);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
}
.org-avatar {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: var(--ink-700);
  font-size: var(--fs-16);
  font-weight: 600;
}
.org-info strong {
  font-size: var(--fs-14);
  color: var(--ink-900);
}
.verified {
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--brand-50);
  color: var(--brand-600);
  font-size: 10px;
  font-weight: 600;
  vertical-align: 1px;
}
.org-info p {
  margin-top: 2px;
  font-size: var(--fs-12);
  color: var(--ink-400);
}
.org-contact {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  padding-left: var(--sp-4);
  border-left: 1px dashed var(--line);
  font-size: var(--fs-12);
  min-width: 0;
}
.org-contact-label {
  color: var(--ink-400);
  flex: none;
}
.org-contact-value {
  color: var(--ink-700);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.org-contact-lock {
  color: var(--brand-600);
  font-weight: 500;
  flex: none;
}
.org-contact-lock:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.side {
  position: sticky;
  top: calc(var(--header-h) + 16px);
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
.apply-card {
  padding: var(--sp-5);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-sm);
}
.apply-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
.apply-label {
  font-size: var(--fs-13);
  color: var(--ink-500);
}
.apply-num {
  font-size: var(--fs-12);
  color: var(--ink-400);
}
.apply-num b {
  font-size: var(--fs-18);
  color: var(--ink-900);
  font-variant-numeric: tabular-nums;
}
.apply-bar {
  height: 6px;
  margin-top: var(--sp-3);
  border-radius: 3px;
  background: var(--line);
  overflow: hidden;
}
.apply-bar i {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: var(--brand-500);
}
.apply-left {
  margin: var(--sp-2) 0 var(--sp-4);
  font-size: var(--fs-12);
  color: var(--ink-400);
}
.apply-left--urgent {
  color: var(--accent-600);
  font-weight: 600;
}
.applied {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: var(--sp-3);
  padding: 10px 12px;
  border-radius: var(--r-md);
  background: var(--brand-50);
  color: var(--brand-700);
  font-size: var(--fs-12);
  font-weight: 500;
}
.applied-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--brand-600);
}
.apply-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
}
.apply-actions .is-fav {
  color: var(--accent-600);
  border-color: var(--accent-100);
  background: var(--accent-50);
}
.apply-note {
  margin-top: var(--sp-4);
  font-size: var(--fs-11);
  line-height: 1.7;
  color: var(--ink-400);
}
.tip-card {
  padding: var(--sp-4);
  border-radius: var(--r-lg);
  background: var(--warn-50);
  border: 1px solid color-mix(in srgb, var(--warn-500) 30%, transparent);
}
.tip-card strong {
  font-size: var(--fs-12);
  color: var(--warn-500);
}
.tip-card p {
  margin-top: 4px;
  font-size: var(--fs-12);
  line-height: 1.7;
  color: var(--warn-500);
}
.more {
  font-size: var(--fs-13);
  color: var(--ink-500);
}
.more:hover {
  color: var(--brand-600);
}
.apply-modal {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
.modal-target {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-3);
  border-radius: var(--r-md);
  background: var(--surface-2);
  border: 1px solid var(--line);
}
.modal-emoji {
  font-size: 22px;
}
.modal-target strong {
  display: block;
  font-size: var(--fs-13);
  color: var(--ink-900);
}
.modal-target small {
  font-size: var(--fs-11);
  color: var(--ink-400);
}
.textarea {
  height: auto;
  padding: 10px var(--sp-4);
  line-height: 1.7;
  resize: vertical;
  font-family: inherit;
}
.modal-hint {
  font-size: var(--fs-11);
  color: var(--ink-400);
}
.detail-cover {
  width: 100%;
  max-height: 300px;
  object-fit: cover;
  margin-bottom: var(--sp-5);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
}
.cancel-banner {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: var(--sp-5);
  padding: 12px var(--sp-4);
  border-radius: var(--r-md);
  background: var(--danger-50);
  border: 1px solid color-mix(in srgb, var(--danger-500) 26%, transparent);
  font-size: var(--fs-12);
  color: var(--danger-500);
}
.cancel-banner strong {
  font-size: var(--fs-13);
}
.cancel-banner span {
  color: var(--ink-500);
}
.owner-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  margin-top: var(--sp-4);
  padding: 10px var(--sp-3);
  border-radius: var(--r-md);
  background: var(--surface-2);
  border: 1px dashed var(--line-strong);
}
.owner-tag {
  font-size: var(--fs-11);
  font-weight: 600;
  color: var(--brand-600);
}
.owner-cancel {
  color: var(--danger-500);
}
.owner-cancel:hover {
  border-color: var(--danger-500);
  background: var(--danger-50);
  color: var(--danger-500);
}
.cancel-text {
  font-size: var(--fs-13);
  line-height: 1.8;
  color: var(--ink-500);
}
@media (max-width: 1024px) {
  .layout,
  .loading-cols {
    grid-template-columns: minmax(0, 1fr);
  }
  .side {
    position: static;
  }
}
@media (max-width: 720px) {
  .title {
    font-size: var(--fs-22);
  }
  .info-card {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* ---------- 贴纸风：类型标签做成贴纸 ---------- */
.kind {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 14px 4px 10px;
  border-radius: var(--r-pill);
  background: var(--surface);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-xs);
}
.kind-emoji {
  display: inline-block;
  font-size: 16px;
}
</style>
