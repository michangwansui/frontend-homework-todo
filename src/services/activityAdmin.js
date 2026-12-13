import { ref } from 'vue'

const HIDDEN_KEY = 'campuslink:activity-hidden:v1'
const REMOVED_KEY = 'campuslink:activity-removed:v1'

function readIds(key) {
  if (typeof localStorage === 'undefined') return []
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

function writeIds(key, ids) {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    throw new Error('保存失败，请检查浏览器存储空间后重试')
  }
}

/** 下架：公开列表不展示，但“我的发布”仍能看到并重新上架 */
export const hiddenActivityIds = ref(readIds(HIDDEN_KEY))
/** 删除：所有列表都不再展示 */
export const removedActivityIds = ref(readIds(REMOVED_KEY))

export function isHidden(id) {
  return hiddenActivityIds.value.includes(id)
}

export function isRemoved(id) {
  return removedActivityIds.value.includes(id)
}

export function hideActivity(id) {
  if (isHidden(id) || isRemoved(id)) return
  hiddenActivityIds.value = [...hiddenActivityIds.value, id]
  writeIds(HIDDEN_KEY, hiddenActivityIds.value)
}

export function restoreActivity(id) {
  if (!isHidden(id)) return
  hiddenActivityIds.value = hiddenActivityIds.value.filter((item) => item !== id)
  writeIds(HIDDEN_KEY, hiddenActivityIds.value)
}

export function removeActivity(id) {
  if (isRemoved(id)) return
  hiddenActivityIds.value = hiddenActivityIds.value.filter((item) => item !== id)
  removedActivityIds.value = [...removedActivityIds.value, id]
  writeIds(HIDDEN_KEY, hiddenActivityIds.value)
  writeIds(REMOVED_KEY, removedActivityIds.value)
}
