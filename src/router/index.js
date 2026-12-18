import { createRouter, createWebHashHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/applications',
    name: 'my-applications',
    component: () => import('../views/MyApplicationsView.vue'),
    meta: { title: '我的申请', requiresAuth: true },
  },
  {
    path: '/activities/:id/applications',
    name: 'application-review',
    component: () => import('../views/ApplicationReviewView.vue'),
    meta: { title: '申请审核', requiresAuth: true },
  },
  {
    path: '/',
    name: 'home',
    component: () => import('../views/HomeView.vue'),
    meta: { title: '首页' },
  },
  {
    path: '/home',
    redirect: '/',
  },
  {
    path: '/activities',
    name: 'activities',
    component: () => import('../views/ActivitiesView.vue'),
    meta: { title: '活动广场' },
  },
  {
    path: '/activities/:id',
    name: 'activity-detail',
    component: () => import('../views/ActivityDetailView.vue'),
    props: true,
    meta: { title: '活动详情' },
  },
  {
    // 编辑活动：同一页面，靠路由参数回填数据（未登录先去登录）
    path: '/activities/:id/edit',
    name: 'activity-edit',
    component: () => import('../views/PublishView.vue'),
    meta: { title: '编辑活动', requiresAuth: true },
  },
  {
    path: '/publish',
    name: 'publish',
    component: () => import('../views/PublishView.vue'),
    meta: { title: '发布活动', requiresAuth: true },
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('../views/ProfileView.vue'),
    meta: { title: '个人中心', requiresAuth: true },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { title: '登录' },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('../views/RegisterView.vue'),
    meta: { title: '注册' },
  },
  {
    path: '/favorites',
    name: 'favorites',
    component: () => import('../views/FavoritesView.vue'),
    meta: { title: '我的收藏', requiresAuth: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../views/NotFoundView.vue'),
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to) => {
  const user = useUserStore()

  // 登录态与权限控制：未登录访问受限页 → 跳登录并带回跳地址
  if (to.meta.requiresAuth && !user.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  // 已登录时不再进入登录/注册页
  if ((to.name === 'login' || to.name === 'register') && user.isLoggedIn) {
    return { name: 'home' }
  }

  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · 同路 CampusLink` : '同路 CampusLink'
})

export default router
