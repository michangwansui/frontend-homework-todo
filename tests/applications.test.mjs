import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { activities } from '../src/mock/activities.js'
import { createPinia, setActivePinia } from 'pinia'
import { useApplicationStore } from '../src/stores/application.js'
import { useUserStore } from '../src/stores/user.js'
import {
  fetchActivityById,
  fetchActivities,
  fetchActivitiesByIds,
  fetchHomeData,
} from '../src/api/activity.js'

const storage = new Map()
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
}

const service = await import('../src/services/applications.js')
const activity = activities[0]
const owner = { id: activity.organizer.id, name: '发起者' }
const alice = { id: 'u_alice', name: '申请人甲' }
const bob = { id: 'u_bob', name: '申请人乙' }
const originalDeadline = activity.deadline
const originalEnd = activity.endTime

beforeEach(() => {
  setActivePinia(createPinia())
  storage.clear()
  service.refreshApplications()
  activity.deadline = originalDeadline
  activity.endTime = originalEnd
  globalThis.localStorage.setItem = (key, value) => storage.set(key, value)
})

test('不同账号申请独立，恢复记录与人数，审核只占用一次名额', () => {
  const first = service.submitApplication(alice, activity.id, '  有时间参加  ')
  const second = service.submitApplication(bob, activity.id)
  assert.equal(first.note, '有时间参加')
  assert.equal(service.joinedCount(activity), activity.joined)
  assert.throws(() => service.submitApplication(alice, activity.id), /已经申请/)
  service.reviewApplication(owner, first.id, 'approved')
  assert.equal(service.joinedCount(activity), activity.joined + 1)
  assert.throws(() => service.reviewApplication(owner, first.id, 'approved'), /已经处理/)
  assert.throws(() => service.reviewApplication(owner, second.id, 'approved'), /已满/)
  service.reviewApplication(owner, second.id, 'rejected')
  service.applicationRecords.value = []
  service.refreshApplications()
  assert.equal(service.applicationRecords.value.length, 2)
  assert.equal(
    service.applicationRecords.value.find((item) => item.id === first.id).status,
    'approved',
  )
  assert.equal(service.joinedCount(activity), activity.joined + 1)
})

test('未登录、自己活动、越权审核、越权撤回被阻止', () => {
  assert.throws(() => service.submitApplication(null, activity.id), /先登录/)
  assert.throws(() => service.submitApplication(owner, activity.id), /自己/)
  const item = service.submitApplication(alice, activity.id)
  assert.throws(() => service.reviewApplication(bob, item.id, 'approved'), /发起者/)
  assert.throws(() => service.cancelApplication(bob, item.id), /自己的/)
  service.cancelApplication(alice, item.id)
  assert.equal(service.applicationRecords.value[0].status, 'cancelled')
  assert.throws(() => service.reviewApplication(owner, item.id, 'approved'), /已经处理/)
  service.submitApplication(alice, activity.id)
  assert.equal(service.applicationRecords.value.length, 2)
})

test('截止、结束、满员与说明长度检查', () => {
  assert.throws(() => service.submitApplication(alice, 'missing'), /不存在/)
  assert.throws(() => service.submitApplication(alice, activity.id, '字'.repeat(121)), /120/)
  activity.deadline = new Date(Date.now() - 1000).toISOString()
  assert.throws(() => service.submitApplication(alice, activity.id), /截止/)
  activity.endTime = new Date(Date.now() - 1000).toISOString()
  assert.throws(() => service.submitApplication(alice, activity.id), /结束/)
  const full = activities.find(
    (item) => item.joined >= item.capacity && new Date(item.deadline) > new Date(),
  )
  assert.ok(full)
  assert.throws(() => service.submitApplication(alice, full.id), /已满/)
})

test('通过前再次检查截止时间；已通过记录不能撤回', () => {
  const item = service.submitApplication(alice, activity.id)
  activity.deadline = new Date(Date.now() - 1000).toISOString()
  assert.throws(() => service.reviewApplication(owner, item.id, 'approved'), /截止/)
  activity.deadline = originalDeadline
  service.reviewApplication(owner, item.id, 'approved')
  assert.throws(() => service.cancelApplication(alice, item.id), /待审核/)
})

test('损坏存储恢复为空，保存失败不产生成功状态', () => {
  storage.set(service.APPLICATION_KEY, '{broken')
  service.refreshApplications()
  assert.deepEqual(service.applicationRecords.value, [])
  storage.set(service.APPLICATION_KEY, '{}')
  service.refreshApplications()
  assert.deepEqual(service.applicationRecords.value, [])
  globalThis.localStorage.setItem = () => {
    throw new Error('quota')
  }
  assert.throws(() => service.submitApplication(alice, activity.id), /保存失败/)
  assert.equal(service.applicationRecords.value.length, 0)
})

test('Pinia 随登录账号切换隔离记录，发起者只能查询自己收到的申请', () => {
  const users = useUserStore()
  const applications = useApplicationStore()
  users.setCurrentUser(alice)
  applications.submit(activity.id, '甲的申请')
  assert.equal(applications.mine.length, 1)
  users.setCurrentUser(bob)
  assert.equal(applications.mine.length, 0)
  assert.equal(applications.applicationOf(activity.id), null)
  applications.submit(activity.id, '乙的申请')
  assert.equal(applications.mine.length, 1)
  assert.equal(applications.received.length, 0)
  users.setCurrentUser(owner)
  assert.equal(applications.mine.length, 0)
  assert.equal(applications.received.length, 2)
  applications.review(applications.received[0].id, 'approved')
  users.setCurrentUser(bob)
  assert.equal(applications.applicationOf(activity.id).status, 'approved')
  users.logout()
  assert.equal(applications.mine.length, 0)
  assert.equal(applications.received.length, 0)
})

test('审核后详情、活动列表、收藏和首页统计统一反映人数，失败审核不改持久记录', async () => {
  const item = service.submitApplication(alice, activity.id)
  service.reviewApplication(owner, item.id, 'approved')
  const saved = storage.get(service.APPLICATION_KEY)
  assert.throws(() => service.reviewApplication(owner, item.id, 'rejected'), /已经处理/)
  assert.equal(storage.get(service.APPLICATION_KEY), saved)
  const [detail, list, favorites, home] = await Promise.all([
    fetchActivityById(activity.id),
    fetchActivities({ pageSize: 100 }),
    fetchActivitiesByIds([activity.id]),
    fetchHomeData(),
  ])
  for (const result of [
    detail,
    list.list.find((entry) => entry.id === activity.id),
    favorites.list[0],
  ]) {
    assert.equal(result.joined, activity.joined + 1)
    assert.equal(result.status, 'full')
  }
  assert.equal(home.stats.joined, activities.reduce((sum, entry) => sum + entry.joined, 0) + 1)
})
