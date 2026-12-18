/* 请求层（mock）。页面只依赖下面导出函数的签名，接后端时替换本文件实现即可。
   对应接口：
     GET /api/activities?keyword&categories&time&campus&status&sort&page&pageSize
     GET /api/activities/:id
     GET /api/activities/:id/related
     GET /api/activities/facets */
import { activities, categoryMap } from '../mock/activities.js'
import { joinedCount } from '../services/applications.js'
import { isHidden, isRemoved } from '../services/activityAdmin.js'
import { request } from './mockConfig'

/* 延迟与失败开关统一放在 mockConfig.js：发布、编辑接口共用同一个开关 */
export { MOCK_FAIL_KEY } from './mockConfig'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/* ---------- 状态派生：不写死在数据里，由时间与名额实时计算 ---------- */
const HOUR = 3600000

export function resolveStatus(activity, now = Date.now()) {
  // 发起者主动取消优先级最高：取消后即使还没到截止时间，也不再接受申请
  if (activity.cancelledAt) return 'cancelled'
  const end = new Date(activity.endTime).getTime()
  const deadline = new Date(activity.deadline).getTime()
  if (end < now) return 'ended'
  if (deadline < now) return 'closed'
  if (activity.joined >= activity.capacity) return 'full'
  if (deadline - now <= 48 * HOUR) return 'closing'
  return 'recruiting'
}

const withStatus = (a) => {
  const activity = { ...a, joined: joinedCount(a) }
  return { ...activity, status: isHidden(a.id) ? 'offline' : resolveStatus(activity) }
}

const isVisible = (activity, includeHidden = false) =>
  !isRemoved(activity.id) && (includeHidden || !isHidden(activity.id))

/* ---------- 关键词：标题 / 摘要 / 标签 / 主办方 / 场地 ---------- */
function matchKeyword(a, keyword) {
  if (!keyword) return true
  const kw = keyword.trim().toLowerCase()
  if (!kw) return true
  const haystack = [
    a.title,
    a.summary,
    a.venue,
    a.organizer.name,
    categoryMap[a.category]?.label,
    ...a.tags,
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(kw)
}

/* ---------- 时间范围 ---------- */
function matchTime(a, time) {
  if (!time || time === 'all') return true
  const start = new Date(a.startTime).getTime()
  const now = new Date()
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const DAY = 86400000

  if (time === 'today') {
    return start >= dayStart && start < dayStart + DAY
  }
  if (time === '3d') {
    return start >= dayStart && start < dayStart + 3 * DAY
  }
  if (time === 'week') {
    const weekday = (now.getDay() + 6) % 7 // 周一为 0
    const weekStart = dayStart - weekday * DAY
    return start >= weekStart && start < weekStart + 7 * DAY
  }
  if (time === 'month') {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime()
    return start >= monthStart && start < monthEnd
  }
  return true
}

const matchCampus = (a, campus) => !campus || campus === 'all' || a.campus === campus
const matchStatus = (a, status) => !status || status === 'all' || a.status === status
const matchCategories = (a, categories) =>
  !categories || categories.length === 0 || categories.includes(a.category)

/* ---------- 排序 ---------- */
const timeOf = (v) => new Date(v).getTime()

const SORTERS = {
  recommend(a, b) {
    const score = (x) => x.hot * 1.4 + (x.views / 100) * 0.6 + x.joined * 0.5
    return score(b) - score(a)
  },
  latest: (a, b) => timeOf(b.createdAt) - timeOf(a.createdAt),
  hot: (a, b) => b.hot - a.hot || b.views - a.views,
  deadline: (a, b) => {
    // 已截止、已结束沉底，其余按截止时间升序
    const dead = (x) => x.status === 'ended' || x.status === 'closed'
    if (dead(a) && !dead(b)) return 1
    if (dead(b) && !dead(a)) return -1
    return timeOf(a.deadline) - timeOf(b.deadline)
  },
}

/* ============================================================
   活动列表（支持关键词 + 类型多选 + 时间 + 校区 + 状态 + 排序 + 分页）
   ============================================================ */
export async function fetchActivities({
  keyword = '',
  categories = [],
  time = 'all',
  campus = 'all',
  status = 'all',
  sort = 'recommend',
  page = 1,
  pageSize = 9,
  includeHidden = false,
} = {}) {
  const all = activities.map(withStatus).filter((a) => isVisible(a, includeHidden))

  const filtered = all.filter(
    (a) =>
      matchKeyword(a, keyword) &&
      matchCategories(a, categories) &&
      matchTime(a, time) &&
      matchCampus(a, campus) &&
      matchStatus(a, status),
  )

  const sorted = [...filtered].sort(SORTERS[sort] || SORTERS.recommend)
  const start = (page - 1) * pageSize

  return request({
    list: sorted.slice(start, start + pageSize),
    total: sorted.length,
    page,
    pageSize,
  })
}

/* ---------- 筛选栏用的数量统计（facet） ----------
   统计口径：关键词 + 时间 + 校区 + 状态，唯独不叠加「类型」自身，
   这样每个类型 chip 上的数字代表「选它之后还能剩多少」 */
export async function fetchFacets({
  keyword = '',
  time = 'all',
  campus = 'all',
  status = 'all',
} = {}) {
  const all = activities
    .map(withStatus)
    .filter((a) => isVisible(a))
    .filter(
      (a) =>
        matchKeyword(a, keyword) &&
        matchTime(a, time) &&
        matchCampus(a, campus) &&
        matchStatus(a, status),
    )
  const counts = {}
  for (const a of all) counts[a.category] = (counts[a.category] || 0) + 1
  return request({ counts, total: all.length })
}

/* ---------- 详情 ---------- */
export async function fetchActivityById(id) {
  const found = activities.find((a) => a.id === id)
  if (!found || isRemoved(id)) {
    await wait(180)
    throw new Error('活动不存在或已被主办方删除')
  }
  return request(withStatus(found))
}

/* ---------- 收藏夹：按 id 批量取（对应 GET /api/activities?ids=） ---------- */
export async function fetchActivitiesByIds(ids = []) {
  const map = new Map(activities.map((a) => [a.id, withStatus(a)]))
  const list = ids.map((id) => map.get(id)).filter((a) => a && !isRemoved(a.id))
  return request({ list })
}

/* ---------- 详情页底部「同类推荐」 ---------- */ export async function fetchRelated(
  id,
  limit = 3,
) {
  const current = activities.find((a) => a.id === id)
  if (!current) return request({ list: [] })
  const list = activities
    .filter((a) => a.id !== id && isVisible(a))
    .map(withStatus)
    .map((a) => ({
      ...a,
      weight: (a.category === current.category ? 100 : 0) + a.hot,
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, limit)
  return request({ list })
}

/* ---------- 首页：推荐区域 + 即将截止 + 平台数据 ---------- */
export async function fetchHomeData() {
  const all = activities.map(withStatus).filter((a) => isVisible(a))
  const recommend = [...all]
    .filter((a) => a.status !== 'ended')
    .sort(SORTERS.recommend)
    .slice(0, 6)
  const closing = [...all]
    .filter((a) => a.status === 'closing' || a.status === 'recruiting')
    .sort(SORTERS.deadline)
    .slice(0, 4)
  return request({
    recommend,
    closing,
    stats: {
      activities: all.length,
      joined: all.reduce((sum, a) => sum + a.joined, 0),
      campuses: new Set(all.map((a) => a.campus)).size,
    },
  })
}
