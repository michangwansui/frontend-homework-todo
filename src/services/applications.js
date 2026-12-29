import { ref } from 'vue'
import { activities } from '../mock/activities.js'

export const APPLICATION_KEY = 'campuslink:application-records:v1'
export const applicationStatusLabels = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
  cancelled: '已撤回',
}

function read() {
  try {
    const value = JSON.parse(localStorage.getItem(APPLICATION_KEY) || '[]')
    if (!Array.isArray(value)) return []
    return value.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.activityId === 'string' &&
        typeof item.applicantId === 'string' &&
        Object.hasOwn(applicationStatusLabels, item.status),
    )
  } catch {
    return []
  }
}

export const applicationRecords = ref(read())

export function refreshApplications() {
  applicationRecords.value = read()
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === APPLICATION_KEY || event.key === null) refreshApplications()
  })
}

export function joinedCount(activity, records = applicationRecords.value) {
  return (
    activity.joined +
    records.filter((item) => item.activityId === activity.id && item.status === 'approved').length
  )
}

export function findActivity(id) {
  return activities.find((activity) => activity.id === id)
}

function requireUser(user) {
  if (!user?.id) throw new Error('请先登录')
}

function requireOpen(activity, records) {
  if (!activity) throw new Error('活动不存在')
  if (activity.cancelledAt) throw new Error('活动已取消')
  if (new Date(activity.endTime).getTime() <= Date.now()) throw new Error('活动已结束')
  if (new Date(activity.deadline).getTime() <= Date.now()) throw new Error('报名已截止')
  if (joinedCount(activity, records) >= activity.capacity) throw new Error('活动名额已满')
}

function mutate(update) {
  const records = read()
  const result = update(records)
  try {
    localStorage.setItem(APPLICATION_KEY, JSON.stringify(records))
  } catch {
    throw new Error('保存失败，请检查浏览器存储空间后重试')
  }
  applicationRecords.value = records
  return result
}

export function submitApplication(user, activityId, note = '') {
  requireUser(user)
  return mutate((records) => {
    const activity = findActivity(activityId)
    requireOpen(activity, records)
    if (activity.organizer.id === user.id) throw new Error('不能申请自己发布的活动')
    if (
      records.some(
        (item) =>
          item.activityId === activityId &&
          item.applicantId === user.id &&
          ['pending', 'approved'].includes(item.status),
      )
    ) {
      throw new Error('你已经申请过该活动')
    }
    const trimmed = String(note).trim()
    if (trimmed.length > 120) throw new Error('申请说明不能超过120字')
    const record = {
      id: crypto.randomUUID(),
      activityId,
      applicantId: user.id,
      applicantName: user.name || user.account || user.id,
      note: trimmed,
      status: 'pending',
      createdAt: new Date().toISOString(),
      reviewedAt: null,
      reviewerId: null,
    }
    records.unshift(record)
    return record
  })
}

export function cancelApplication(user, id) {
  requireUser(user)
  return mutate((records) => {
    const record = records.find((item) => item.id === id)
    if (!record || record.applicantId !== user.id) throw new Error('只能撤回自己的申请')
    if (record.status !== 'pending') throw new Error('只能撤回待审核申请')
    record.status = 'cancelled'
    record.cancelledAt = new Date().toISOString()
  })
}

export function reviewApplication(user, id, decision) {
  requireUser(user)
  if (!['approved', 'rejected'].includes(decision)) throw new Error('审核结果无效')
  return mutate((records) => {
    const record = records.find((item) => item.id === id)
    if (!record) throw new Error('申请不存在')
    const activity = findActivity(record.activityId)
    if (!activity || activity.organizer.id !== user.id) throw new Error('只有活动发起者可以审核')
    if (record.status !== 'pending') throw new Error('该申请已经处理，请刷新列表')
    if (decision === 'approved') requireOpen(activity, records)
    record.status = decision
    record.reviewedAt = new Date().toISOString()
    record.reviewerId = user.id
  })
}
