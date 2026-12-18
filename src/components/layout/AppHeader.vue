<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useToast } from '@/composables/useToast'
import { useTheme } from '@/composables/useTheme'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const { toast } = useToast()
const { theme, toggleTheme } = useTheme()

const menuOpen = ref(false)
const menuRef = ref(null)

const navs = [
  { name: 'home', label: '首页' },
  { name: 'activities', label: '活动广场' },
  { name: 'publish', label: '发布活动' },
  { name: 'profile', label: '个人中心' },
]

const isActive = (name) =>
  route.name === name || (name === 'activities' && route.name === 'activity-detail')

const avatarText = computed(() => user.displayName.slice(0, 1) || '我')

function logout() {
  user.logout()
  menuOpen.value = false
  toast('已退出登录')
  if (route.meta.requiresAuth) router.push({ name: 'home' })
}

function onDocClick(e) {
  if (menuRef.value && !menuRef.value.contains(e.target)) menuOpen.value = false
}

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>

<template>
  <header class="header">
    <div class="header-inner">
      <RouterLink class="brand" :to="{ name: 'home' }" aria-label="同路 CampusLink 首页">
        <span class="brand-mark">
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
            <path
              d="M6 20V9.5a3.5 3.5 0 0 1 3.5-3.5H15"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
            <path
              d="M18 4v10.5a3.5 3.5 0 0 1-3.5 3.5H9"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              opacity=".55"
            />
            <circle cx="18" cy="4" r="1.9" fill="currentColor" />
            <circle cx="6" cy="20" r="1.9" fill="currentColor" />
          </svg>
        </span>
        <span class="brand-text">
          <strong>同路</strong>
          <small>CampusLink</small>
        </span>
      </RouterLink>

      <nav class="nav" aria-label="主导航">
        <RouterLink
          v-for="n in navs"
          :key="n.name"
          class="nav-link"
          :class="{ 'nav-link--active': isActive(n.name) }"
          :to="{ name: n.name }"
        >
          {{ n.label }}
        </RouterLink>
      </nav>

      <div class="actions">
        <button
          class="icon-btn"
          type="button"
          :aria-label="theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'"
          :title="theme === 'dark' ? '切到浅色' : '切到深色'"
          @click="toggleTheme"
        >
          <svg
            v-if="theme === 'dark'"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.7" />
            <path
              d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
            />
          </svg>
          <svg v-else viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.4 8.4 0 1 0 20 14.2z"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linejoin="round"
            />
          </svg>
        </button>

        <RouterLink
          v-if="user.isLoggedIn"
          class="fav-link"
          :to="{ name: 'favorites' }"
          :aria-label="`我的收藏，${user.favoriteCount} 个`"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M12 20.3l-1.5-1.36C5.4 14.36 2 11.28 2 7.75 2 5.1 4.1 3 6.75 3c1.7 0 3.24.9 4.13 2.3l1.12 1.8 1.12-1.8A4.94 4.94 0 0 1 17.25 3C19.9 3 22 5.1 22 7.75c0 3.53-3.4 6.61-8.5 11.19L12 20.3z"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linejoin="round"
            />
          </svg>
          <span v-if="user.favoriteCount" class="fav-count">{{ user.favoriteCount }}</span>
        </RouterLink>

        <template v-if="!user.isLoggedIn">
          <RouterLink class="btn btn--ghost btn--sm" :to="{ name: 'login' }">登录</RouterLink>
          <RouterLink class="btn btn--primary btn--sm" :to="{ name: 'register' }">注册</RouterLink>
        </template>

        <div v-else ref="menuRef" class="user">
          <button
            class="user-btn"
            type="button"
            :aria-expanded="menuOpen"
            @click="menuOpen = !menuOpen"
          >
            <span class="avatar" :style="{ background: user.currentUser?.avatarColor }">{{
              avatarText
            }}</span>
            <span class="user-name">{{ user.displayName }}</span>
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path
                d="M6 9l6 6 6-6"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
            </svg>
          </button>

          <Transition name="menu">
            <div v-if="menuOpen" class="menu">
              <RouterLink class="menu-item" :to="{ name: 'favorites' }" @click="menuOpen = false">
                我的收藏
                <span class="menu-badge">{{ user.favoriteCount }}</span>
              </RouterLink>
              <RouterLink class="menu-item" :to="{ name: 'profile' }" @click="menuOpen = false">
                个人中心
              </RouterLink>
              <button class="menu-item" type="button" @click="logout">退出登录</button>
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 60;
  background: var(--header-bg);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--line);
}
.header-inner {
  display: flex;
  align-items: center;
  gap: var(--sp-8);
  max-width: var(--maxw);
  margin: 0 auto;
  padding: 0 var(--sp-6);
  height: var(--header-h);
}
.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  flex: none;
}
.brand-mark {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--brand-600);
  color: #fff;
}
.brand-text {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.brand-text strong {
  font-size: var(--fs-16);
  letter-spacing: 0.02em;
  color: var(--ink-900);
}
.brand-text small {
  font-size: var(--fs-11);
  color: var(--ink-400);
}
.nav {
  display: flex;
  gap: 2px;
  flex: 1;
  min-width: 0;
}
.nav-link {
  padding: 7px 12px;
  border-radius: var(--r-sm);
  font-size: var(--fs-14);
  color: var(--ink-500);
  transition:
    color 0.16s var(--ease),
    background 0.16s var(--ease);
}
.nav-link:hover {
  color: var(--ink-900);
  background: var(--surface-2);
}
.nav-link--active {
  color: var(--brand-600);
  font-weight: 600;
  background: var(--brand-50);
}
.actions {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex: none;
}
.icon-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: var(--r-sm);
  color: var(--ink-500);
  transition:
    color 0.16s var(--ease),
    background 0.16s var(--ease);
}
.icon-btn:hover {
  color: var(--ink-900);
  background: var(--surface-2);
}
.fav-link {
  position: relative;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: var(--r-sm);
  color: var(--ink-500);
}
.fav-link:hover {
  color: var(--accent-500);
  background: var(--accent-50);
}
.fav-count {
  position: absolute;
  top: 0;
  right: -2px;
  min-width: 15px;
  height: 15px;
  padding: 0 4px;
  border-radius: var(--r-pill);
  background: var(--accent-500);
  color: #fff;
  font-size: 10px;
  line-height: 15px;
  text-align: center;
  font-weight: 700;
}
.user {
  position: relative;
}
.user-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 10px 0 4px;
  border-radius: var(--r-pill);
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink-700);
  font-size: var(--fs-13);
}
.user-btn:hover {
  border-color: var(--brand-300);
}
.avatar {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--brand-600);
  color: #fff;
  font-size: var(--fs-12);
  font-weight: 700;
}
.menu {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  width: 168px;
  padding: 6px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  box-shadow: var(--shadow-md);
}
.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 9px 10px;
  border-radius: var(--r-sm);
  font-size: var(--fs-13);
  color: var(--ink-700);
  text-align: left;
}
.menu-item:hover {
  background: var(--surface-2);
}
.menu-badge {
  font-size: var(--fs-11);
  color: var(--ink-400);
}
.menu-enter-active,
.menu-leave-active {
  transition:
    opacity 0.16s var(--ease),
    transform 0.16s var(--ease);
}
.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
@media (max-width: 720px) {
  .header-inner {
    gap: var(--sp-3);
    padding: 0 var(--sp-4);
  }
  .brand-text small {
    display: none;
  }
  .nav {
    overflow-x: auto;
    scrollbar-width: none;
  }
  .nav::-webkit-scrollbar {
    display: none;
  }
  .nav-link {
    padding: 7px 9px;
    font-size: var(--fs-13);
    white-space: nowrap;
  }
  .user-name {
    display: none;
  }
  .actions .btn--ghost {
    display: none;
  }
}
@media (max-width: 480px) {
  .brand-text strong {
    font-size: var(--fs-14);
  }
  .nav-link {
    padding: 7px;
    font-size: var(--fs-12);
  }
  .actions {
    gap: 4px;
  }
}

/* ---------- 贴纸风 ---------- */
.header {
  border-bottom: 1px dashed var(--line-strong);
}
.brand-mark {
  box-shadow: 2px 2px 0 rgba(107, 78, 155, 0.28);
  transition: transform 0.2s var(--ease);
}
.brand:hover .brand-mark {
  transform: scale(1.06);
}
.nav-link {
  border-radius: var(--r-pill);
}
.nav-link--active {
  padding: 6px 12px;
  border: 1px solid var(--brand-100);
  background: var(--brand-50);
}
</style>
