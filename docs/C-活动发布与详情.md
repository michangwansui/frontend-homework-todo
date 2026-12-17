# 成员 C：活动发布与详情

> 模块范围：活动详情页、发布活动、编辑活动、活动数据结构、表单校验与图片预览。
> 对应 DDL 第二阶段：「完成发布与编辑表单校验，使新发布的活动出现在活动广场」。

## 一、页面对应关系

| 功能 | 路由 | 文件 |
| --- | --- | --- |
| 发布活动 | `/publish` | `src/views/PublishView.vue` |
| 编辑活动 | `/publish?id=xxx` 或 `/activities/:id/edit` | 同上（靠 `mode` 切换） |
| 活动详情 | `/activities/:id` | `src/views/ActivityDetailView.vue`（B 已完成主体，C 补状态与发起者入口） |
| 表单组件 | — | `src/components/activity/ActivityForm.vue` |
| 校验规则 | — | `src/utils/validateActivity.js` |
| 活动数据层 | — | `src/api/myActivities.js`、`src/api/mockConfig.js` |

## 二、活动数据结构

新增/编辑活动与 mock 活动共用同一套字段，新增字段只有三个：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 本地活动用 `m` 前缀，与 mock 的 `a1001` 区分 |
| `title` | string | 4–40 字 |
| `summary` | string | 一句话简介，卡片展示 |
| `category` | string | 取 `CATEGORIES` 的 id |
| `campus` | string | 取 `CAMPUSES` 的 id |
| `venue` | string | 具体场地 |
| `startTime` / `endTime` / `deadline` | ISO string | 统一存 ISO，展示时用 `utils/format.js` 格式化 |
| `capacity` | number | 2–200，含发起者本人 |
| `joined` | number | 已报名人数，由申请/审核流程维护，表单不能改 |
| `fee` | string | 不填默认「免费」 |
| `contact` | string | 登录后可见 |
| `cover` | string | 封面图 dataURL，选填 |
| `tags` | string[] | 1–5 个 |
| `description` | string[] | 每个元素一段，详情页按段落渲染 |
| `requirements` | string[] | 每行一条，详情页显示成勾选清单 |
| `organizer` | object | `{ id, name, college, verified }` |
| `ownerId` | string | **新增**：发起者用户 id，编辑/取消的权限判断 |
| `createdAt` / `updatedAt` | ISO string | `updatedAt` **新增**，编辑后刷新 |
| `cancelledAt` | ISO string | **新增**，有值即视为「已取消」 |

状态不写死在数据里：`api/activity.js` 的 `resolveStatus()` 按「已取消 → 已结束 → 已截止 → 已满员 → 即将截止 → 招募中」的顺序实时推导，列表、卡片、详情页共用同一次计算。

## 三、表单校验规则

规则集中在 `src/utils/validateActivity.js`，纯函数，发布页和编辑页共用（也方便以后写单测）。

| 字段 | 规则 | 提示示例 |
| --- | --- | --- |
| 标题 | 必填，4–40 字 | 「标题至少 4 个字，例如…」 |
| 类型 / 校区 | 必选 | 「请选择活动类型」 |
| 地点 | 必填，≥2 字 | 「请填写具体场地，例如「体育馆 3 号场地」」 |
| 人数上限 | 2–200 的整数，且不小于已报名人数 | 「人数上限不能小于已报名的 3 人」 |
| 开始时间 | 必填；新建时不得早于当前时间 | 「开始时间需要晚于当前时间」 |
| 结束时间 | 必填，晚于开始，时长不超过 7 天 | 「结束时间需要晚于开始时间」 |
| 报名截止 | 必填，早于开始时间；新建时不得早于当前时间 | 「报名截止时间要早于活动开始时间」 |
| 标签 | 1–5 个，每个 ≤10 字，不重复 | 「最多添加 5 个标签」 |
| 简介 | 必填，10–60 字 | 「简介最多 60 个字，现在是 63 个字」 |
| 活动介绍 | 必填，≥20 字 | 「活动介绍至少 20 个字…」 |
| 联系方式 | 必填，3–40 字 | 「请填写联系方式，申请人需要能联系到你」 |
| 封面 | 图片，≤2MB | 「图片不要超过 2MB」 |

交互细节：

- 失焦即校验单个字段，不用等到提交；提交时整体校验。
- 提交失败会滚动到第一个错误字段并聚焦，顶部提示「还有 N 项需要修改」。
- 标题、简介有字数计数器，超限变红。
- 标签用回车/逗号添加，`Backspace` 删除，标签框整体可聚焦。
- 新建模式把草稿存进 `localStorage`，刷新可恢复；提交成功后清空。
- 编辑模式不做「时间不能早于现在」的限制，避免编辑进行中的活动被卡住。

## 四、发布后的数据如何出现在活动广场

`src/api/myActivities.js` 在模块加载时把本地保存的活动合并进 `src/mock/activities.js` 导出的数组：

1. 写入 `localStorage`（key：`campuslink:my-activities`），刷新不丢；
2. `main.js` 启动时 `import './api/myActivities'`，任意页面刷新后都会合并一次；
3. 合并方式是「先删同 id 再整体前插」，重复加载不会产生重复数据；
4. B 写的 `fetchActivities / fetchFacets / fetchHomeData / fetchRelated` 读的是同一个数组，因此**没有改 B 的页面代码**就能看到新活动。

新活动给 `hot: 100` 的初始曝光，保证在默认「推荐」排序下落在首屏（演示用；接后端后应由真实热度决定）。

## 五、答辩要点

### 1. 表单验证怎么做的

校验规则独立成 `validateActivity.js`：输入表单草稿，返回 `{ 字段: 文案 }`。页面只在失焦和提交时调用，不在 `computed` 里算，避免每输入一个字就整表重算。提交时用 `FIELD_ORDER` 找第一个错误字段，`scrollIntoView` + `focus` 定位；文案写清「哪里错、怎么改」。

### 2. 路由参数与数据回填

编辑页支持两种入口：`/activities/:id/edit`（路由参数）和 `/publish?id=xxx`（查询参数）。`editingId` 先取 `route.params.id`，没有再取 `route.query.id`。进入页面后按 id 取详情 → 校验 `ownerId === 当前用户 id`（不是发起者显示「只有发起者可以编辑」）→ 把 ISO 时间转成 `datetime-local` 需要的 `YYYY-MM-DDTHH:mm` 填进表单；标签、段落、要求按数组/换行还原。

### 3. 创建和编辑的组件复用

`ActivityForm.vue` 一个组件两种模式：`mode="create" | "edit"`、`initial`（编辑时的原数据）、`submitting`、`serverError`，事件只有 `submit` / `cancel`。页面（`PublishView.vue`）只管取数、权限、提交后跳转；表单只管字段、校验、预览。差异只有三处：按钮文案、草稿自动保存只对新建生效、时间校验放宽。

### 4. 状态是怎么算的

状态不落库，`resolveStatus()` 每次按当前时间 + 名额实时算：取消（`cancelledAt`）→ 已结束 → 已截止 → 已满员 → 2 小时内截止 → 招募中。所以页面放一会儿再刷新，状态会自动从「招募中」变成「即将截止」。

### 5. 失败与空状态

- 请求失败：`localStorage.setItem('campuslink:mock-fail','1')` 后提交，表单顶部显示红色错误条 + toast，草稿不丢。
- 活动不存在 / 不是发起者 / 已取消：编辑页显示 `ErrorState`，详情页显示取消横幅并禁用申请。
- 图片超过 2MB、非图片文件：选图时即时报错，不会读进内存。

## 六、自测记录（2026-12-11，Chromium 无头浏览器 + 构建产物）

| # | 场景 | 结果 |
| --- | --- | --- |
| 1 | 空表单提交 | 提示「还有 8 项需要修改」，8 条字段级文案正确，滚动到标题 |
| 2 | 完整填写后发布 | 跳转 `/activities/m…`，详情页标题、时间、地点、标签、要求正确 |
| 3 | 发起者视角 | 详情页出现「你是发起者 / 编辑活动 / 取消活动」 |
| 4 | 点击编辑 | 路由变为 `/activities/m…/edit`，标题、地点、人数、标签全部回填 |
| 5 | 改标题保存 | 回到详情页，标题已更新，列表同步 |
| 6 | 活动广场 | 总数为 27（mock 26 + 新增 1），新活动在首屏 |
| 7 | 关键词搜索 | 搜「羽毛球双打」命中 2 条（新活动 + mock 同类活动） |
| 8 | 取消活动 | 显示「这个活动已被发起者取消」，申请按钮变为「活动已取消」且禁用 |
| 9 | 刷新页面 | 取消状态、活动数据都还在（localStorage） |
| 10 | `npm run lint` / `npm run build` | 均通过 |

截图（可用于项目报告和答辩 PPT）：

| 截图 | 说明 |
| --- | --- |
| ![表单校验](screenshots-c/01-表单校验.png) | 空表单提交后的字段级报错 |
| ![填写完成](screenshots-c/02-发布页填写.png) | 发布页填写完成 + 右侧卡片预览 |
| ![编辑回填](screenshots-c/03-编辑页回填.png) | 编辑页数据回填 |
| ![已取消](screenshots-c/04-已取消状态.png) | 已取消状态与发起者入口 |
| ![手机端](screenshots-c/05-手机端发布页.png) | 390px 手机端发布页 |

## 七、和队友的接口约定

- **D（申请与审核）**：申请时用 `activity.ownerId` 判断「不能申请自己的活动」；审核通过后用 `updateActivity` 之外的接口调整 `joined`，或直接由 D 维护名额接口 —— 目前 `joined` 不在表单可写字段里，改不坏。
- **E（个人中心）**：`listMyActivities(userId)` 直接返回「我发布的活动」，可用于「我的发布」列表；下架可调用 `removeActivity(id)`，取消可调用 `cancelActivity(id)`。
- **B（活动广场）**：无需改动。新活动通过共享数组进入列表、筛选、首页推荐和详情相关推荐。
- **A（构建与路由）**：`/publish` 已加 `requiresAuth`，新增 `/activities/:id/edit` 一条路由。

## 八、已知限制

- 数据存在 `localStorage`，换浏览器/清缓存会丢；多人协作演示需要各自发布各自的数据。
- 封面图以 dataURL 存 `localStorage`，2MB 上限是为了避免撑爆 5MB 配额。
- 「已取消」的活动仍保留在列表中（带徽标），没有做隐藏；如需隐藏，可在 `fetchActivities` 里过滤 `status === 'cancelled'`。
- 编辑页暂不支持修改封面之外的富文本，介绍按纯文本分段。
