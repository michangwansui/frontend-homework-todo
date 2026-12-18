<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import StatusBadge from './StatusBadge.vue'
import HighlightText from '@/components/common/HighlightText.vue'
import { campusMap, categoryMap } from '@/mock/activities'
import { hhmm, weekday } from '@/utils/format'
import { useUserStore } from '@/stores/user'
import { useToast } from '@/composables/useToast'
import { useTint } from '@/utils/tint'

const props = defineProps({
  activity: { type: Object, required: true },
  compact: { type: Boolean, default: false },
  /** 列表页传入当前关键词，命中处高亮 */
  highlight: { type: String, default: '' },
  /** 首页主推卡：顶部用类型色块 + emoji 当封面 */
  cover: { type: Boolean, default: false },
})

const router = useRouter()
const user = useUserStore()
const { toast } = useToast()
const tintOf = useTint()

const cat = computed(() => categoryMap[props.activity.category] || {})
const coverStyle = computed(() => ({
  background: `linear-gradient(150deg, ${cat.value.from || '#eee'} 0%, ${cat.value.to || '#ddd'} 100%)`,
}))
const tint = computed(() => tintOf(cat.value.from))
const dateText = computed(() => {
  const d = new Date(props.activity.startTime)
  return `${d.getMonth() + 1}/${d.getDate()}`
})
const weekText = computed(() => weekday(props.activity.startTime))
const timeText = computed(() => {
  const start = new Date(props.activity.startTime)
  const end = new Date(props.activity.endTime)
  const sameDay = start.toDateString() === end.toDateString()
  return `${hhmm(props.activity.startTime)}-${sameDay ? '' : '次日'}${hhmm(props.activity.endTime)}`
})
const campusLabel = computed(() => campusMap[props.activity.campus]?.label || '')
const isFav = computed(() => user.isFavorite(props.activity.id))
const initial = computed(() => props.activity.organizer.name.slice(0, 1))

/** 名额剩余 ≤3 时提示还差几人，否则显示已报名/总名额 */
const slotText = computed(() => {
  const { joined, capacity, status } = props.activity
  if (status === 'offline') return '已下架'
  if (status === 'ended') return '已结束'
  if (status === 'closed') return '报名已截止'
  const left = capacity - joined
  if (left <= 0) return '已满'
  if (left <= 3) return `还差 ${left} 人`
  return `${joined}/${capacity} 人`
})
const slotUrgent = computed(() => {
  const left = props.activity.capacity - props.activity.joined
  const active = ['recruiting', 'closing'].includes(props.activity.status)
  return active && left > 0 && left <= 2
})

function goDetail() {
  router.push({ name: 'activity-detail', params: { id: props.activity.id } })
}

function toggleFav() {
  if (!user.isLoggedIn) {
    toast('登录后才能收藏活动')
    router.push({
      name: 'login',
      query: { redirect: router.currentRoute.value.fullPath },
    })
    return
  }
  const added = user.toggleFavorite(props.activity.id)
  toast(added ? '已加入收藏' : '已取消收藏', added ? 'success' : 'info')
}

function onKeydown(e) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    goDetail()
  }
}
</script>

<template>
  <article
    class="card"
    :class="{ 'card--compact': compact }"
    role="link"
    tabindex="0"
    :aria-label="`查看活动：${activity.title}`"
    @click="goDetail"
    @keydown="onKeydown"
  >
    <div v-if="cover" class="cover" :style="coverStyle">
      <span class="cover-emoji">{{ cat.emoji }}</span>
      <StatusBadge
        class="cover-status"
        :status="activity.status"
        :deadline="activity.deadline"
        :show-countdown="activity.status === 'closing'"
      />
      <button
        class="fav cover-fav"
        :class="{ 'fav--on': isFav }"
        type="button"
        :aria-label="isFav ? '取消收藏' : '收藏活动'"
        :aria-pressed="isFav"
        @click.stop="toggleFav"
      >
        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
          <path
            d="M12 20.3l-1.5-1.36C5.4 14.36 2 11.28 2 7.75 2 5.1 4.1 3 6.75 3c1.7 0 3.24.9 4.13 2.3l1.12 1.8 1.12-1.8A4.94 4.94 0 0 1 17.25 3C19.9 3 22 5.1 22 7.75c0 3.53-3.4 6.61-8.5 11.19L12 20.3z"
            :fill="isFav ? 'currentColor' : 'none'"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>

    <div v-else class="card-top">
      <div class="date" :style="{ background: tint }">
        <b>{{ dateText }}</b>
        <span>{{ weekText }}</span>
      </div>

      <div class="top-right">
        <StatusBadge
          :status="activity.status"
          :deadline="activity.deadline"
          :show-countdown="activity.status === 'closing'"
        />
        <button
          class="fav"
          :class="{ 'fav--on': isFav }"
          type="button"
          :aria-label="isFav ? '取消收藏' : '收藏活动'"
          :aria-pressed="isFav"
          @click.stop="toggleFav"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              d="M12 20.3l-1.5-1.36C5.4 14.36 2 11.28 2 7.75 2 5.1 4.1 3 6.75 3c1.7 0 3.24.9 4.13 2.3l1.12 1.8 1.12-1.8A4.94 4.94 0 0 1 17.25 3C19.9 3 22 5.1 22 7.75c0 3.53-3.4 6.61-8.5 11.19L12 20.3z"
              :fill="isFav ? 'currentColor' : 'none'"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>

    <div class="body">
      <span class="kind"
        ><span class="kind-emoji">{{ cat.emoji }}</span
        >{{ cat.label }}</span
      >
      <h3 class="title">
        <HighlightText :text="activity.title" :keyword="highlight" />
      </h3>
      <p v-if="!compact" class="summary">
        <HighlightText :text="activity.summary" :keyword="highlight" />
      </p>

      <ul class="meta">
        <li class="mono">{{ timeText }}</li>
        <li class="dot">·</li>
        <li class="place">{{ campusLabel }} {{ activity.venue }}</li>
      </ul>
    </div>

    <footer class="foot">
      <div class="org">
        <span class="org-avatar">{{ initial }}</span>
        <div class="org-text">
          <span class="org-name">{{ activity.organizer.name }}</span>
          <span v-if="activity.organizer.college !== activity.organizer.name" class="org-college">
            {{ activity.organizer.college }}
          </span>
        </div>
      </div>

      <span class="slots" :class="{ 'slots--urgent': slotUrgent }">{{ slotText }}</span>
    </footer>
  </article>
</template>

<style scoped>
.card {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid transparent;
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-xs);
  overflow: hidden;
  cursor: pointer;
  transition:
    box-shadow 0.16s var(--ease),
    transform 0.16s var(--ease);
}
.card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
}
.card:focus-visible {
  outline-offset: 4px;
}

/* 封面色块（首页主推卡用） */
.cover {
  position: relative;
  display: grid;
  place-items: center;
  height: 186px;
  overflow: hidden;
}
.cover-emoji {
  font-size: 70px;
  line-height: 1;
  filter: drop-shadow(0 6px 12px rgba(60, 40, 20, 0.18));
}
.cover-status {
  position: absolute;
  top: 12px;
  left: 12px;
}
.cover-fav {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(4px);
}
.cover-fav:hover {
  background: #fff;
}

.card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: 14px 14px 0;
}
.date {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 56px;
  padding: 7px 9px 6px;
  border-radius: var(--r-md);
  line-height: 1.15;
  color: var(--ink-800);
}
.date b {
  font-family: var(--font-mono);
  font-size: 21px;
  font-weight: 600;
  letter-spacing: -0.02em;
}
.date span {
  margin-top: 2px;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--ink-500);
}
.top-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.fav {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: var(--r-sm);
  color: var(--ink-400);
  transition:
    color 0.16s var(--ease),
    background 0.16s var(--ease);
}
.fav:hover {
  color: var(--accent-500);
  background: var(--surface-2);
}
.fav--on {
  color: var(--accent-500);
}
.fav--on svg {
  animation: pop 0.32s ease;
}
@keyframes pop {
  0% {
    transform: scale(1);
  }
  45% {
    transform: scale(1.28);
  }
  100% {
    transform: scale(1);
  }
}

.body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 12px 14px;
}
.kind {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  letter-spacing: 0.02em;
  color: var(--ink-500);
}
.kind-emoji {
  font-size: 13px;
  line-height: 1;
}
.title {
  font-size: 15.5px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--ink-900);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: calc(1.5em * 2);
}
.summary {
  font-size: var(--fs-12);
  color: var(--ink-500);
  line-height: 1.65;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.meta {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
  font-size: var(--fs-12);
  color: var(--ink-500);
  min-width: 0;
}
.meta .place {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.meta .dot {
  color: var(--ink-300);
}
.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: 10px 14px;
  border-top: 1px solid var(--line);
}
.org {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.org-avatar {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: 50%;
  background: var(--surface-2);
  border: 1px solid var(--line);
  font-size: 11px;
  color: var(--ink-500);
}
.org-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}
.org-name {
  font-size: var(--fs-12);
  color: var(--ink-700);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.org-college {
  font-size: 10px;
  color: var(--ink-400);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.slots {
  flex: none;
  font-size: var(--fs-11);
  color: var(--ink-400);
  font-variant-numeric: tabular-nums;
}
.slots--urgent {
  color: var(--accent-600);
  font-weight: 600;
}
.card--compact .title {
  font-size: var(--fs-14);
  -webkit-line-clamp: 1;
  min-height: auto;
}
.card--compact .summary {
  display: none;
}
@media (max-width: 720px) {
  .fav {
    width: 32px;
    height: 32px;
  }
}

/* ---------- 贴纸风：硬阴影、倾斜日期块、会转的 emoji ---------- */
.card {
  border: 1px solid var(--line);
  box-shadow: var(--shadow-sm);
}
.card:hover {
  transform: translate(-2px, -2px);
  box-shadow: var(--shadow-md);
}
.date {
  border: 1px solid rgba(70, 52, 22, 0.08);
}
.kind-emoji {
  display: inline-block;
  font-size: 14px;
  transition: transform 0.2s var(--ease);
}
.card:hover .kind-emoji {
  transform: scale(1.15);
}
</style>
