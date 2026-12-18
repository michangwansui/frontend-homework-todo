import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

const KEYS = {
  profile: 'campuslink:user',
  favorites: 'campuslink:favorites',
}

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 隐私模式写入失败，忽略即可 */
  }
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const AVATAR_COLORS = ['#176b4a', '#2f7d5b', '#8a5a12', '#5a4bb5', '#0f6f7a', '#a3432a']
const pickColor = (seed = '') => {
  let sum = 0
  for (const ch of seed) sum += ch.charCodeAt(0)
  return AVATAR_COLORS[sum % AVATAR_COLORS.length]
}

export const useUserStore = defineStore('user', () => {
  const currentUser = ref(read(KEYS.profile, null))
  const savedFavorites = read(KEYS.favorites, [])
  const favorites = ref(
    Array.isArray(savedFavorites) ? savedFavorites.filter((id) => typeof id === 'string') : [],
  )
  const loading = ref(false)

  const isLoggedIn = computed(() => Boolean(currentUser.value))
  const displayName = computed(() => currentUser.value?.name || '')
  const favoriteCount = computed(() => favorites.value.length)
  const isFavorite = computed(() => (id) => favorites.value.includes(id))

  function setCurrentUser(user) {
    currentUser.value = user
    write(KEYS.profile, user)
  }

  async function login({ account, password }) {
    loading.value = true
    await delay(520)
    loading.value = false
    if (!account || !password) throw new Error('请填写完整的登录信息')

    const name = account.includes('@') ? account.split('@')[0] : `同学${account.slice(-4)}`
    setCurrentUser({
      id: `u_${account}`,
      name,
      account,
      college: '南开大学',
      token: `mock-token-${Date.now()}`,
      avatarColor: pickColor(account),
    })
    return currentUser.value
  }

  async function register({ name, studentId, college, phone }) {
    loading.value = true
    await delay(620)
    loading.value = false
    setCurrentUser({
      id: `u_${studentId}`,
      name,
      studentId,
      college,
      phone,
      token: `mock-token-${Date.now()}`,
      avatarColor: pickColor(studentId || name),
    })
    return currentUser.value
  }

  function logout() {
    currentUser.value = null
    localStorage.removeItem(KEYS.profile)
  }

  /** 返回收藏后的状态：true = 已收藏 */
  function toggleFavorite(id) {
    const index = favorites.value.indexOf(id)
    if (index >= 0) favorites.value.splice(index, 1)
    else favorites.value.unshift(id)
    write(KEYS.favorites, favorites.value)
    return favorites.value.includes(id)
  }

  return {
    currentUser,
    favorites,
    loading,
    isLoggedIn,
    displayName,
    favoriteCount,
    isFavorite,
    setCurrentUser,
    login,
    register,
    logout,
    toggleFavorite,
  }
})
