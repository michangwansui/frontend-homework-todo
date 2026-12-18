/* ============================================================
   我的活动（成员 C 维护的活动数据层）
   职责：
     1. 定义「活动」的完整字段，发布 / 编辑表单、详情页都用同一份结构；
     2. 把用户自己发布的活动存进 localStorage，刷新不丢；
     3. 模块加载时把这些活动合并进 mock 活动数组，
        活动广场、首页、详情页（队友已写好的页面）无需改动即可看到新活动；
     4. 对外只暴露 Promise 函数，接后端时把实现换成 POST / PUT / DELETE 即可。
   ============================================================ */
import { activities } from '@/mock/activities'
import { request } from './mockConfig'

const KEY = 'campuslink:my-activities'

/** 允许写回活动的字段白名单：joined / views / organizer 等由系统维护，表单改不了 */
const EDITABLE = [
  'title',
  'summary',
  'category',
  'campus',
  'venue',
  'startTime',
  'endTime',
  'deadline',
  'capacity',
  'fee',
  'contact',
  'cover',
  'tags',
  'description',
  'requirements',
]

/* ---------- 本地持久化 ---------- */
function read() {
  try {
    const raw = localStorage.getItem(KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* 隐私模式写入失败，忽略即可：内存里仍能演示 */
  }
}

/** 深拷贝一份，避免页面拿到引用后改到存储里的原始数据 */
function clone(activity) {
  return {
    ...activity,
    tags: [...(activity.tags || [])],
    description: [...(activity.description || [])],
    requirements: [...(activity.requirements || [])],
    organizer: { ...(activity.organizer || {}) },
  }
}

/* ---------- 合并进 mock 列表 ---------- */
/** 把本地活动同步到共享数组：先删旧记录再整体前插，避免重复 */
function syncShared() {
  const mine = read()
  const ids = new Set(mine.map((a) => a.id))
  for (let i = activities.length - 1; i >= 0; i -= 1) {
    if (ids.has(activities[i].id)) activities.splice(i, 1)
  }
  activities.unshift(...mine.map(clone))
}

// 模块被任何页面引入时就合并一次，保证刷新后活动广场里仍然能找回自己发布的活动
syncShared()

/* ---------- 查询 ---------- */
/** 我发布的活动，按更新时间倒序 */
export function listMyActivities(userId) {
  const mine = read().map(clone)
  if (!userId) return mine
  return mine.filter((a) => a.ownerId === userId)
}

export function findMyActivity(id) {
  const found = read().find((a) => a.id === id)
  return found ? clone(found) : null
}

/** 当前登录用户是不是该活动的发起者（编辑、取消的权限判断） */
export function isOwner(activity, userId) {
  if (!activity || !userId) return false
  return (activity.ownerId || activity.organizer?.id) === userId
}

/* ---------- 写入 ---------- */
function randomId() {
  return `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function pickEditable(payload) {
  const data = {}
  for (const key of EDITABLE) {
    if (payload[key] !== undefined) data[key] = payload[key]
  }
  return data
}

/**
 * 新建活动。
 * @param {object} payload 表单产出的活动字段（已校验）
 * @param {object} organizer 当前登录用户 { id, name, college }
 */
export async function createActivity(payload, organizer) {
  if (!organizer?.id) throw new Error('请先登录再发布活动')
  await request(null)

  const now = new Date().toISOString()
  const activity = {
    id: randomId(),
    ...pickEditable(payload),
    joined: 0,
    views: 0,
    // 新活动给一次初始曝光，保证刚发布就能出现在活动广场首屏（默认排序是「推荐」）
    hot: 100,
    organizer: {
      id: organizer.id,
      name: organizer.name,
      college: organizer.college || '南开大学',
      verified: Boolean(organizer.verified),
    },
    ownerId: organizer.id,
    createdAt: now,
    updatedAt: now,
    cancelledAt: '',
  }

  write([activity, ...read()])
  syncShared()
  return clone(activity)
}

/** 编辑活动：只覆盖表单字段，报名人数、浏览量等保持不动 */
export async function updateActivity(id, payload) {
  const list = read()
  const index = list.findIndex((a) => a.id === id)
  if (index < 0) {
    await request(null)
    throw new Error('活动不存在，或你没有编辑权限')
  }
  await request(null)

  const next = {
    ...list[index],
    ...pickEditable(payload),
    updatedAt: new Date().toISOString(),
  }
  list[index] = next
  write(list)
  syncShared()
  return clone(next)
}

/** 取消活动：详情页与「我的发布」共用，取消后详情页显示「已取消」并禁止申请 */
export async function cancelActivity(id) {
  const list = read()
  const index = list.findIndex((a) => a.id === id)
  if (index < 0) {
    await request(null)
    throw new Error('演示数据里的活动不支持取消，请用自己发布的活动演示')
  }
  await request(null)

  list[index] = {
    ...list[index],
    cancelledAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  write(list)
  syncShared()
  return clone(list[index])
}

/** 删除活动：留给「我的发布」下架使用 */
export async function removeActivity(id) {
  const list = read().filter((a) => a.id !== id)
  await request(null)
  write(list)
  syncShared()
}
