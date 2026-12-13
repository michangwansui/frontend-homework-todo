# E 模块代码导读：个人中心、收藏与移动端导航

> 这份文档按 **HTML → CSS → JavaScript → TypeScript → Vue** 的顺序讲。
> 重点在 Vue，最后有一张“改界面去哪里改”的地图。
> 当前分支：`feature/profile-center`。

---

## 0. 先看整体

### 技术栈

```text
Vue 3 + Vite + Vue Router + Pinia + localStorage
```

这是一个**纯前端**项目：

- 没有后端、没有数据库；
- 活动、申请、收藏、用户都存在浏览器里；
- `src/api/activity.js` 是 Mock 请求层，不是真实 HTTP；
- `src/mock/activities.js` 是 26 条演示活动；
- 刷新不丢数据靠 `localStorage`。

### 启动

```bash
npm install
npm run dev
```

打开终端显示的地址，一般是：

```text
http://localhost:5173/frontend-homework-todo/
```

### E 的页面关系

```text
/login                    登录
/activities               活动广场
/activities/:id           活动详情
/profile                  个人中心（E 的主页面）
/favorites                我的收藏（E 的独立页面）
/applications             我的申请（D 的页面，可复用）
/activities/:id/applications  申请审核（D 的页面）
```

---

## 1. HTML：页面骨架

### 1.1 `index.html`

项目的 HTML 入口，核心只有三件事：

```html
<div id="app"></div>
<script type="module" src="/src/main.js"></script>
```

- `#app` 是 Vue 挂载点；
- `main.js` 负责创建应用；
- `title`、`favicon` 也在这里。

### 1.2 Vue 模板就是 HTML

`.vue` 文件里的 `<template>` 最终会变成 HTML。你仍然要遵守 HTML 的语义：

- 页面主标题用 `<h1>`，区块标题用 `<h2>`；
- 导航用 `<nav>`，列表用 `<article>` / `<ul>`；
- 能跳转的用 `<RouterLink>`，会执行动作的用 `<button>`；
- 图片、图标按钮要有 `alt` / `aria-label`。

### 1.3 `App.vue` 的整体骨架

```html
<div class="app-shell">
  <AppHeader />
  <main class="page-container app-main">
    <RouterView />
  </main>
  <MobileTabBar />
  <ToastHost />
</div>
```

- `AppHeader`：桌面顶部导航；
- `RouterView`：当前路由页面显示的位置；
- `MobileTabBar`：手机底部导航；
- `ToastHost`：全局轻提示。

### 1.4 `ProfileView.vue` 的 HTML 结构

```text
.page
└── .container
    ├── header.profile-page-head
    │   ├── 面包屑
    │   └── h1 个人中心 + 副标题 + 去活动广场
    ├── ProfileHeader
    ├── ProfileTabs
    ├── ErrorState / ListSkeleton / 三个 section
    └── BaseModal
```

三个 section 用 `v-if` 切换：

```html
<section v-if="activeTab === 'published'">...</section>
<section v-else-if="activeTab === 'applications'">...</section>
<section v-else>...</section>
```

同一时刻只渲染一个列表，不会把三个列表都塞进 DOM。

### 1.5 `FavoritesView.vue` 的 HTML 结构

```text
.page
└── .container
    ├── 面包屑 + h1 我的收藏 + 副标题
    ├── ErrorState
    ├── ListSkeleton
    ├── grid-cards（收藏卡片）
    └── EmptyState（没有收藏时）
```

### 1.6 HTML 里最值得学的两点

1. **条件渲染**：`v-if` 为假时节点不在 DOM 里，适合“加载中 / 错误 / 空 / 列表”四态互斥。
2. **列表渲染**：`v-for` 必须带 `:key`，这里用活动 `id`，不要用数组下标。

---

## 2. CSS：视觉系统

### 2.1 `src/styles/tokens.css`

全站设计变量的唯一来源：

- 颜色：`--brand-*`、`--accent-*`、`--ink-*`、`--ok-*`、`--warn-*`、`--danger-*`
- 字号：`--fs-11` 到 `--fs-46`
- 间距：`--sp-1` 到 `--sp-16`
- 圆角：`--r-sm` / `--r-md` / `--r-lg` / `--r-xl` / `--r-pill`
- 阴影：`--shadow-xs` / `--shadow-sm` / `--shadow-md` / `--shadow-lg`
- 布局：`--maxw: 1180px`、`--header-h: 68px`
- 字体：`--font`、`--font-display`、`--font-kai`、`--font-mono`

暗色模式也在同一个文件：

```css
[data-theme='dark'] {
  --bg: #121110;
  --surface: #191815;
  ...
}
```

**改全站颜色、字号、圆角、间距，优先改这里，不要在每个组件里写死。**

### 2.2 `src/styles/base.css`

全局基础样式：

- reset：`box-sizing`、`margin: 0`、`a`、`button`、`img`
- 布局：`.container`、`.page`、`.section`、`.grid-cards`
- 按钮：`.btn`、`.btn--primary`、`.btn--ghost`、`.btn--sm`
- 表单：`.field`、`.input`
- 胶囊：`.chip`
- 骨架屏：`.skeleton`
- 响应式：
  - `max-width: 1024px`：卡片 3 列 → 2 列
  - `max-width: 720px`：容器 padding 变小、卡片 1 列、按钮 44px
- `prefers-reduced-motion`：尊重系统“减少动态效果”

### 2.3 `src/styles/main.css`

应用级布局：

- `.app-shell`：纵向 flex，让 footer 自然沉底；
- `.page-container`：`flex: 1`，撑满剩余高度；
- 占位页样式：`.placeholder-panel`。

### 2.4 组件 scoped CSS

每个 `.vue` 文件底部都有自己的 `<style scoped>`：

- 样式只作用于当前组件；
- 子组件根节点会带上父组件的 scope 属性；
- 需要穿透子组件时用 `:deep()`；
- 个人中心的样式在 `ProfileView.vue`，资料卡在 `ProfileHeader.vue`，Tab 在 `ProfileTabs.vue`。

### 2.5 个人中心这一版为什么这样写

- `.profile-container { max-width: var(--maxw); }`：和首页/广场同宽；
- `.profile-page-head`：面包屑 + 页面标题，和“活动广场”一致；
- `ProfileHeader`：白卡片 + 16px 圆角 + `shadow-sm`，和活动卡一致；
- `ProfileTabs`：胶囊 Tab，和 `SortTabs` 一致；
- `.profile-row`：白卡片 + hover 时 `border-color: brand-300` + 轻微上浮；
- 720px 以下：页面标题变小、资料卡统计换行、列表操作按钮左对齐。

### 2.6 CSS 常见坑

- 不要用 `overflow-x: hidden` 掩盖横向溢出，要找具体元素；
- 不要写死 `#fff`、`#333`，暗色模式会裂；
- 中文小字不要低于 12px，`--ink-400` 在浅底上对比度偏低；
- 移动端按钮不要小于 44px，`base.css` 已经给了 `.btn` 44px；
- `position: fixed` 的底部导航要记得给 `main` 加 `padding-bottom`。

---

## 3. JavaScript：数据与逻辑

### 3.1 `src/main.js`

```js
createApp(App).use(createPinia()).use(router).mount('#app')
```

顺序很重要：

1. 创建应用；
2. 安装 Pinia；
3. 安装 Router；
4. 挂载 `#app`。

### 3.2 `src/router/index.js`

- 路由表：路径 → 组件；
- `createWebHashHistory()`：地址形如 `/#/profile`，GitHub Pages 不需要额外配置；
- `meta.title`：`afterEach` 里设置浏览器标题；
- `beforeEach`：未登录访问 `requiresAuth` 页面 → 跳 `/login`，并带 `redirect`；
- `/profile` 和 `/favorites` 都已加 `requiresAuth`。

### 3.3 `src/mock/activities.js`

Mock 数据字典：

- `CATEGORIES`：8 个活动类型；
- `CAMPUSES`：3 个校区/场景；
- `STATUS_MAP`：活动状态 → 文案 + 颜色 tone；
- `activities`：26 条活动；
- 每条活动有 `organizer.id`，这是“我的发布”过滤的依据。

### 3.4 `src/api/activity.js`

这是 Mock 请求层，页面只依赖函数签名，以后接后端只改这里。

核心函数：

```text
fetchActivities()        列表：关键词、类型、时间、校区、状态、排序、分页
fetchFacets()            筛选栏数量统计
fetchActivityById()      详情
fetchActivitiesByIds()   收藏夹按 id 批量取
fetchRelated()           同类推荐
fetchHomeData()          首页推荐 + 即将截止 + 统计
```

几个关键设计：

- `request()` 模拟 200～420ms 延迟；
- `resolveStatus()` 根据时间、截止时间、人数实时算状态；
- `withStatus()` 给活动补 `joined` 和 `status`；
- `isVisible()` 过滤“已删除 / 已下架”；
- `fetchActivities({ includeHidden: true })` 让个人中心能看到自己下架的活动；
- 普通列表默认不展示已下架活动。

### 3.5 `src/services/applications.js`

D 写的申请数据层：

- 存储键：`campuslink:application-records:v1`
- 状态：`pending / approved / rejected / cancelled`
- `submitApplication()`：申请
- `cancelApplication()`：撤回，只有 pending 能撤
- `reviewApplication()`：通过/拒绝
- `joinedCount()`：基础人数 + 已通过申请人数
- `findActivity()`：按 id 找活动

它用 `read()` / `mutate()` 做 localStorage 的读写和校验，坏数据回退空数组。

### 3.6 `src/services/activityAdmin.js`

E 新加的活动管理覆盖层：

```text
campuslink:activity-hidden:v1     下架的活动 id
campuslink:activity-removed:v1    删除的活动 id
```

- `hideActivity(id)`：下架，公开列表不展示；“我的发布”仍能看到；
- `restoreActivity(id)`：重新上架；
- `removeActivity(id)`：删除，所有列表都不再展示；
- `isHidden(id)` / `isRemoved(id)`：给 API 过滤用。

为什么单独做一层？

- 不修改 Mock 原数组；
- 刷新后仍保留操作；
- 纯前端也能演示“下架/删除”；
- 以后 C 的发布数据接进来，可以继续复用这套 id 覆盖逻辑。

### 3.7 `src/stores/user.js`

A 写的用户 Store：

- `currentUser`：当前用户；
- `favorites`：收藏的活动 id 数组；
- `isLoggedIn`、`displayName`、`favoriteCount`；
- `login()` / `register()` / `logout()`；
- `toggleFavorite(id)`：收藏/取消收藏，并写 localStorage。

E 补了一处：读取收藏时校验必须是字符串数组，防止坏数据导致 `includes` 报错。

### 3.8 `src/stores/application.js`

D 写的申请 Store：

```js
const applications = useApplicationStore()
applications.mine // 当前用户提交的申请
applications.received // 当前用户收到的申请（发起者）
applications.cancel(id) // 撤回
applications.review(id, decision) // 审核
```

`mine` 和 `received` 都是 `computed`，申请记录一变，个人中心自动重算。

### 3.9 `src/stores/activity.js`

B 写的活动广场 Store：

- `filters`：关键词、类型、时间、校区、状态；
- `sort`、`page`、`pageSize`；
- `fetchList()`：请求列表和 facets；
- `query`：Store → URL query 的映射；
- 筛选条件变化会写回地址栏，刷新/分享/后退都能还原。

### 3.10 `src/utils/format.js`

纯函数：

- `formatRange()`：活动时间范围；
- `fromNow()`：几分钟前/几天前；
- `countdown()`：报名倒计时；
- `percent()`：报名进度。

### 3.11 `src/composables/useToast.js`

全局轻提示：

```js
const { toast } = useToast()
toast('已撤回申请', 'success')
```

`ToastHost.vue` 负责把提示渲染到页面上。

### 3.12 一条完整数据流

以“撤回申请”为例：

```text
点击撤回
→ ProfileView.openCancel(item)
→ BaseModal 打开
→ 点击确认
→ applications.cancel(item.id)
→ localStorage 更新
→ applicationRecords 变化
→ applications.mine 重算
→ myApplications 重算
→ 页面显示“已撤回”
```

以“收藏”为例：

```text
点击心形
→ user.toggleFavorite(id)
→ favorites 数组变化 + localStorage 更新
→ 头部收藏数、收藏页 visibleList、个人中心 myFavorites 同时变化
```

---

## 4. TypeScript：这个仓库为什么没有

这个仓库目前是 **JavaScript**，没有 `.ts` 文件，也没有 `tsconfig.json`。

你之前第四次作业里的 `Task`、`TaskCategory`、`TaskFilterValue` 是 TypeScript；这个项目没有迁移，原因大概是：

- 大作业工期紧；
- 组员水平不统一；
- Vue + JS 已经能完成需求；
- 迁移 TS 会带来大量类型报错。

### 如果以后要迁移，类型应该放在哪

新建 `src/types.ts`：

```ts
export type ActivityStatus = 'recruiting' | 'closing' | 'closed' | 'full' | 'ended' | 'offline'

export interface Activity {
  id: string
  title: string
  organizer: { id: string; name: string; college: string }
  capacity: number
  joined: number
  deadline: string
  startTime: string
  endTime: string
  status: ActivityStatus
}

export type ApplicationStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'

export interface ApplicationRecord {
  id: string
  activityId: string
  applicantId: string
  status: ApplicationStatus
  note: string
  createdAt: string
}
```

Vue 里则改成：

```ts
const activities = ref<Activity[]>([])
const props = defineProps<{ activity: Activity }>()
const emit = defineEmits<{ change: [tab: string] }>()
```

### 现在不迁移也能做的事

- 用 JSDoc 给关键函数加注释；
- 用 `typeof` / `Array.isArray` 做运行时校验；
- 保持数据结构统一，不要每个页面各写一套字段。

**不要为了“显得高级”在这版强行上 TS。** 先把 Vue 数据流跑通。

---

## 5. Vue：重点部分

### 5.1 一个 `.vue` 文件的三段

```vue
<script setup>
// 状态、computed、函数、生命周期
</script>

<template>
  <!-- HTML 结构 + 指令 -->
</template>

<style scoped>
/* 只作用于当前组件 */
</style>
```

### 5.2 E 的组件树

```text
ProfileView（容器）
├── ProfileHeader（展示）
├── ProfileTabs（展示 + emit）
├── 我的发布
│   └── StatusBadge / RouterLink / 操作按钮
├── 我的申请
│   └── ApplicationStatusBadge / BaseModal
└── 我的收藏
    └── ActivityCard
```

判断一个组件该不该拆：

- 只负责显示、通过 props 拿数据 → 展示组件；
- 负责取数据、组合多个子组件 → 容器组件；
- 需要在父子之间同步状态 → props + emit。

### 5.3 `ref`：保存会变化的数据

```js
const activeTab = ref('published')
const activities = ref([])
const loading = ref(true)
const error = ref('')
const confirmState = ref(null)
```

模板里自动解包，不需要写 `.value`：

```html
{{ activeTab }}
```

脚本里要写 `.value`：

```js
activeTab.value = 'favorites'
```

### 5.4 `computed`：派生数据，不存第二份

```js
const myPublished = computed(() =>
  activities.value.filter((item) => item.organizer?.id === user.currentUser?.id),
)

const myApplications = computed(() =>
  applications.mine.map((record) => ({
    ...record,
    activity: activities.value.find((item) => item.id === record.activityId),
  })),
)

const myFavorites = computed(() =>
  user.favorites.map((id) => activities.value.find((item) => item.id === id)).filter(Boolean),
)
```

为什么不用普通函数？

- `computed` 会缓存；
- 依赖变化才重算；
- 模板里直接当值用，不需要调用。

**这是整个 E 模块最重要的思想：原始数据只存一份，列表全部算出来。**

### 5.5 `v-if` / `v-else-if` / `v-else`

个人中心用它们切换三种状态：

```html
<ErrorState v-if="error" />
<ListSkeleton v-else-if="loading" />
<template v-else>
  <section v-if="activeTab === 'published'">...</section>
  <section v-else-if="activeTab === 'applications'">...</section>
  <section v-else>...</section>
</template>
```

注意：`v-else` 必须紧跟在 `v-if` / `v-else-if` 后面。

### 5.6 `v-for` 和 `:key`

```html
<article v-for="item in myPublished" :key="item.id"></article>
```

- `key` 用稳定 id，不要用 index；
- 列表变化时 Vue 才能正确复用 DOM；
- 嵌套列表时，每一层都要有 key。

### 5.7 Props：父传子

`ProfileHeader.vue`：

```js
defineProps({
  user: { type: Object, required: true },
  stats: { type: Array, default: () => [] },
})
```

父组件：

```html
<ProfileHeader :user="user.currentUser" :stats="stats" />
```

Props 是只读的，子组件不要直接改。

### 5.8 Emits：子传父

`ProfileTabs.vue`：

```js
defineEmits(['change'])
```

```html
<button @click="$emit('change', tab.key)">...</button>
```

父组件：

```html
<ProfileTabs @change="changeTab" />
```

`changeTab` 里更新 `activeTab` 和 URL query。

### 5.9 Slot：把内容留给父组件

`EmptyState`：

```html
<EmptyState title="还没有发布活动" desc="..." :show-reset="false">
  <template #extra>
    <RouterLink class="btn btn--primary" to="/publish">去发布</RouterLink>
  </template>
</EmptyState>
```

`BaseModal`：

```html
<BaseModal ...>
  <p>确认内容</p>
  <template #footer>
    <button>取消</button>
    <button>确认</button>
  </template>
</BaseModal>
```

Slot 让通用组件保留结构，具体按钮和文案由调用方决定。

### 5.10 生命周期

```js
onMounted(load)
```

- 页面挂载后请求活动数据；
- 不要在 `setup` 顶层直接发请求，虽然能跑，但语义不如 `onMounted` 清晰。

`BaseModal` 里还有：

```js
watch(
  () => props.modelValue,
  (open) => {
    if (open) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
  },
)
```

以及 `onBeforeUnmount` 清理监听器。

### 5.11 Router：页面切换和 URL 状态

- `RouterLink`：声明式跳转；
- `RouterView`：页面出口；
- `useRoute()`：读当前路由；
- `useRouter()`：编程式跳转；
- `router.replace()`：不新增历史记录；
- `route.query.tab`：当前 Tab。

个人中心 Tab 和 URL 同步：

```js
function changeTab(tab) {
  activeTab.value = tab
  router.replace({ query: { ...route.query, tab } })
}

watch(
  () => route.query.tab,
  (tab) => {
    if (tabKeys.includes(tab)) activeTab.value = tab
  },
)
```

这样：

```text
/#/profile?tab=applications
```

刷新后仍然停在“我的申请”。

### 5.12 Pinia：跨页面共享状态

`useUserStore()` 和 `useApplicationStore()` 都是 setup store，本质是：

```js
ref + computed + 函数
```

在组件里：

```js
const user = useUserStore()
const applications = useApplicationStore()
```

- `user.favorites` 是响应式的；
- `applications.mine` 是 computed；
- `user.toggleFavorite(id)` 会改状态并写 localStorage；
- 不需要在每个页面再建一份收藏数组。

**注意：** 从 Store 解构会丢响应式，必要时用 `storeToRefs()`。

### 5.13 scoped CSS

```html
<style scoped>
  .profile-row { ... }
</style>
```

- 只影响当前组件；
- 父组件样式默认不影响子组件内部；
- 需要穿透时用 `:deep()`；
- 全局样式放 `base.css` / `main.css` / `tokens.css`。

### 5.14 逐个 Vue 文件看

#### `App.vue`

应用外壳：顶部导航、页面出口、底部导航、Toast。改整体布局先看它。

#### `ProfileView.vue`

E 的核心容器：

- 读 `user.currentUser`、`applications.mine`、`user.favorites`；
- 用 `computed` 生成三个列表；
- 用 `activeTab` + URL query 切换；
- 用 `load()` 请求活动；
- 用 `confirmState` + `BaseModal` 做撤回/下架/删除确认；
- 用 `openCancel`、`openOffline`、`openRestore`、`openRemove` 组织动作。

#### `ProfileHeader.vue`

纯展示：

- props：`user`、`stats`；
- `computed`：头像首字、学院/账号副标题；
- 不访问 Store，方便复用。

#### `ProfileTabs.vue`

纯展示 + 事件：

- props：`tabs`、`active`、`counts`；
- emit：`change`；
- 无障碍：`role="tablist"`、`role="tab"`、`aria-selected`。

#### `ApplicationStatusBadge.vue`

把申请状态映射成文案和颜色：

```text
pending → 待审核 / warn
approved → 已通过 / ok
rejected → 已拒绝 / danger
cancelled → 已撤回 / muted
```

#### `FavoritesView.vue`

- `fetchActivitiesByIds([...user.favorites])` 取收藏活动；
- `visibleList = list.filter(item => user.favorites.includes(item.id))`；
- 取消收藏后，`user.favorites` 变化，`visibleList` 自动重算，卡片立即消失；
- 空态用 `EmptyState`。

#### `MobileTabBar.vue`

- 只在 720px 以下显示；
- 4 个 tab：首页 / 广场 / 发布 / 我的；
- `isActive()` 根据 `route.name` 判断；
- 详情页让“广场”高亮，个人中心/收藏/申请让“我的”高亮。

#### `AppHeader.vue`

- 桌面导航；
- 主题切换；
- 收藏入口；
- 用户菜单；
- 720px 以下隐藏 `.nav`，交给底部导航。

#### `ActivityCard.vue`

- 展示活动卡片；
- 收藏按钮直接调用 `user.toggleFavorite()`；
- `@click.stop` 防止点收藏时跳详情；
- 状态用 `StatusBadge`；
- 人数用 `joinedCount`（D 的数据）。

#### `StatusBadge.vue`

活动状态徽标，数据来自 `STATUS_MAP`。新增状态（比如 `offline`）时，先改字典。

#### `EmptyState.vue` / `ErrorState.vue` / `ListSkeleton.vue`

三态组件：

- `ListSkeleton`：加载中；
- `ErrorState`：请求失败 + 重试；
- `EmptyState`：无数据 + 下一步按钮。

#### `BaseModal.vue`

- `v-model` 控制开关；
- `Teleport` 到 `body`；
- 支持默认 slot 和 `footer` slot；
- `Escape` 关闭、锁定 body 滚动。

#### 其他页面

- `HomeView`：首页 hero、分类、推荐、即将截止；
- `ActivitiesView`：搜索、筛选、排序、分页；
- `ActivityDetailView`：详情、申请弹窗、审核入口；
- `MyApplicationsView`：D 的申请列表；
- `ApplicationReviewView`：D 的审核页；
- `PublishView`：C 的占位页，尚未实现；
- `LoginView` / `RegisterView` / `AuthPanel`：登录注册。

### 5.15 新增一个页面/功能的 checklist

1. 在 `src/views/` 建页面；
2. 在 `router/index.js` 加路由和 `meta`；
3. 需要登录就加 `requiresAuth`；
4. 数据从 API / Store 取，不在页面里复制一份；
5. 用 `computed` 派生列表；
6. 用 `v-if` 区分加载/错误/空/列表；
7. 用现有 `EmptyState`、`ErrorState`、`BaseModal`；
8. 最后跑 `npm run lint` 和 `npm run build`。

---

## 6. 改界面去哪里改

### 6.1 先记住原则

```text
全局颜色/字号/间距/圆角 → tokens.css
全局按钮/表单/卡片网格 → base.css
页面布局 → 对应 View 的 scoped CSS
组件外观 → 对应组件的 scoped CSS
```

### 6.2 对照表

| 想改什么                     | 去哪个文件                                                           | 关键点                                           |
| ---------------------------- | -------------------------------------------------------------------- | ------------------------------------------------ |
| 主色、背景、文字色           | `src/styles/tokens.css`                                              | `--brand-*`、`--ink-*`、`--bg`                   |
| 字号、间距、圆角、阴影       | `src/styles/tokens.css`                                              | `--fs-*`、`--sp-*`、`--r-*`、`--shadow-*`        |
| 页面最大宽度                 | `src/styles/tokens.css`                                              | `--maxw`                                         |
| 顶部导航栏高度               | `src/styles/tokens.css`                                              | `--header-h`                                     |
| 全局按钮样式                 | `src/styles/base.css`                                                | `.btn`、`.btn--primary`、`.btn--ghost`           |
| 表单输入框                   | `src/styles/base.css`                                                | `.input`、`.field`                               |
| 卡片三列/两列/一列           | `src/styles/base.css`                                                | `.grid-cards` + 1024/720 断点                    |
| 顶部导航、用户菜单、主题按钮 | `src/components/layout/AppHeader.vue`                                | `navs`、`.header-inner`、720px 断点              |
| 手机底部导航                 | `src/components/layout/MobileTabBar.vue`                             | `tabs`、`.tabbar`、`env(safe-area-inset-bottom)` |
| 个人中心页面标题/面包屑      | `src/views/ProfileView.vue`                                          | `.profile-page-head`、`.page-title`              |
| 个人资料卡                   | `src/components/profile/ProfileHeader.vue`                           | `.profile-head`、`.avatar`、`.stats`             |
| 三个 Tab                     | `src/components/profile/ProfileTabs.vue`                             | `.tabs`、`.tab--active`                          |
| 我的发布/申请列表            | `src/views/ProfileView.vue`                                          | `.profile-row`、`.row-actions`                   |
| 申请状态颜色                 | `src/components/profile/ApplicationStatusBadge.vue`                  | `STATUS` 映射                                    |
| 活动状态颜色                 | `src/components/activity/StatusBadge.vue` + `src/mock/activities.js` | `STATUS_MAP`                                     |
| 活动卡片                     | `src/components/activity/ActivityCard.vue`                           | `.card`、`.cover`、`.body`                       |
| 收藏页                       | `src/views/FavoritesView.vue`                                        | `.page-head`、`.grid-cards`                      |
| 空状态                       | `src/components/common/EmptyState.vue`                               | 标题、描述、`#extra`                             |
| 错误状态                     | `src/components/common/ErrorState.vue`                               | 文案、重试按钮                                   |
| 弹窗                         | `src/components/common/BaseModal.vue`                                | 遮罩、圆角、footer                               |
| 首页                         | `src/views/HomeView.vue`                                             | hero、分类、推荐、截止                           |
| 活动广场                     | `src/views/ActivitiesView.vue` + `FilterBar.vue` / `SortTabs.vue`    | 搜索、筛选、排序                                 |
| 活动详情                     | `src/views/ActivityDetailView.vue`                                   | 左右布局、报名卡                                 |
| 登录/注册                    | `src/views/LoginView.vue` / `RegisterView.vue` / `AuthPanel.vue`     | 表单、卡片                                       |
| 暗色模式                     | `src/styles/tokens.css` 的 `[data-theme='dark']`                     | 同时检查写死的颜色                               |

### 6.3 三个最常见的改法

**改主色：**

```css
/* tokens.css */
--brand-600: #6b4e9b;
```

所有按钮、Tab、链接、状态都会跟着变。

**改个人中心宽度：**

```css
/* ProfileView.vue */
.profile-container {
  max-width: var(--maxw);
}
```

**改手机断点：**

```css
/* base.css + 组件里的 @media */
@media (max-width: 720px) { ... }
```

如果要把 720 改成 768，记得 `AppHeader`、`MobileTabBar`、`ProfileView`、`base.css` 一起改，否则导航和内容会错位。

---

## 7. 怎么自测

```bash
npm run lint
npm run build
npm run dev
```

### 账号

```text
student01 / 任意非空密码
host_a1001 / 任意非空密码
```

`host_a1001` 对应 `a1001` 的发起者，能看到“我的发布”和待审核申请。

### 十条验收

1. 未登录访问 `/profile` → 跳登录；
2. 三个 Tab 能切换，刷新后 Tab 保持；
3. 收藏一个活动 → 头部数字 +1；
4. 收藏页取消收藏 → 卡片立即消失；
5. 刷新后收藏仍在；
6. 申请 `a1001` → 我的申请显示待审核；
7. 撤回申请 → 弹窗确认 → 已撤回；
8. `host_a1001` 审核通过 → 我的发布人数/状态更新；
9. 下架 → 广场消失、我的发布显示“已下架”；重新上架恢复；
10. 375px 下无横向滚动，底部导航可用。

### 清空本地数据

浏览器控制台：

```js
localStorage.removeItem('campuslink:user')
localStorage.removeItem('campuslink:favorites')
localStorage.removeItem('campuslink:application-records:v1')
localStorage.removeItem('campuslink:activity-hidden:v1')
localStorage.removeItem('campuslink:activity-removed:v1')
location.reload()
```

---

## 8. 当前边界与下一步

### 已经完成

- 个人中心资料卡；
- 我的发布（状态、人数、待审核 + 下架/重新上架/删除）；
- 我的申请（待审核/已通过/已拒绝/已撤回 + 撤回确认）；
- 我的收藏（即时同步 + 空态）；
- 手机底部导航；
- `/profile` 登录守卫；
- 收藏 localStorage 类型校验；
- 下架/删除的本地持久化。

### 还没完成

- **C 的发布页仍是占位**：新发布的活动还不会进入统一数据源；
- **“我的发布”目前只覆盖已有 Mock 活动**：C 的新活动要接 `activityAdmin` 和 `api/activity.js`；
- **收藏仍是全局 key**：切换账号会共享，答辩时说明“本机收藏”；
- **`fetchActivities({ pageSize: 100 })` 是临时全量查询**：C 的数据层完成后改成统一查询；
- **MyApplicationsView 和 ProfileView 的申请列表有重复**：可以以后抽 `ApplicationList.vue` 共用；
- 还没有正式的 `docs/TEST_E.md` 和 `screenshots/e/`。

### 下一步顺序

1. 跑一遍十条验收；
2. push `feature/profile-center`，开 PR 到 `develop`；
3. 和 C 对齐活动数据源，把新发布活动接进 `fetchActivities`；
4. 补测试记录和截图；
5. 录 60～90 秒个人中心演示。

---

## 一句话总结

E 模块不是“写四个页面”，而是：

```text
一个容器 ProfileView
+ 三个数据源（activities / applications / favorites）
+ 三个 computed 列表
+ 一套复用组件（Header / Tabs / Badge / EmptyState / Modal）
+ 一套响应式布局（桌面 + 底部导航）
```

你只要抓住“**数据只存一份，列表全部 computed，组件只负责展示**”，这部分的框架就通了。
