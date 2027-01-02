# 同路 CampusLink

校园活动组队与搭子平台。核心流程为：浏览和筛选活动 → 查看详情 → 申请加入 → 发起者审核 → 申请人查看结果。

**在线预览**：<https://michangwansui.github.io/frontend-homework-todo/#/>

> 本项目是《前端开发实训》课程大作业，范围限定为**前端交互原型**：数据由本地 Mock 与 `localStorage` 提供，没有后端服务。

---

## 一、环境要求

| 项目    | 要求                                                                                      |
| ------- | ----------------------------------------------------------------------------------------- |
| Node.js | **22 及以上**（`package.json` 的 `engines` 为 `>=22`，仓库带 `.nvmrc`，建议全组统一版本） |
| npm     | 随 Node.js 安装即可                                                                       |
| 浏览器  | 现代浏览器（Chrome / Edge / Firefox / Safari 近两年版本）                                 |

检查本机版本：

```bash
node -v   # 期望 v22.x
npm -v
```

---

## 二、安装与运行

```bash
# 1. 克隆仓库
git clone https://github.com/michangwansui/frontend-homework-todo.git
cd frontend-homework-todo

# 2. 安装依赖
npm install

# 3. 启动本地开发服务器
npm run dev
```

启动后终端会输出本地地址（默认 `http://localhost:5173/`），用浏览器打开即可。

> 首次打开首页会播放入场动画（Canvas 粒子聚成「同路」），点击「点击进入校园搭子系统」进入活动首页。同一会话内再次回到首页会跳过动画。

---

## 三、质量检查与构建

```bash
npm run lint           # ESLint 检查
npm run format:check   # Prettier 格式检查
npm run format         # Prettier 自动格式化
npm run build          # 生产构建，产物在 dist/
npm run preview        # 本地预览构建产物
```

单元测试使用 Node.js 内置测试运行器，无需额外依赖：

```bash
node --test tests/
```

---

## 四、功能一览

| 模块        | 已实现内容                                                               |
| ----------- | ------------------------------------------------------------------------ |
| 入场动画    | 首次进入首页时播放 Canvas 粒子动画，点击后进入首页；同一会话内不重复播放 |
| 登录 / 注册 | 本地模拟登录与注册，登录态持久化到 `localStorage`                        |
| 首页        | 平台数据概览、分类入口、推荐活动、即将截止                               |
| 活动广场    | 关键词搜索、类型多选、时间范围、校区、状态组合筛选；四种排序；分页       |
| 活动详情    | 时间地点、名额、费用、报名要求、收藏；同类活动推荐                       |
| 申请加入    | 申请弹窗填写说明；提交后状态为「待审核」，不占用名额                     |
| 申请审核    | 发起者通过 / 拒绝；通过时占用名额；按状态筛选                            |
| 我的申请    | 查看处理结果，待审核状态可撤回                                           |
| 个人中心    | 我的发布、我的申请、我的收藏三个标签页                                   |
| 收藏        | 顶部入口与个人中心共用同一份列表                                         |
| 移动端      | 720px 以下启用底部四栏导航，核心流程可完整走通                           |
| 主题        | 亮色 / 暗色切换，偏好保存在 `localStorage`                               |

### 业务规则

申请与审核共用同一套校验，全部集中在 `src/services/applications.js`：

- 未登录不能申请、撤回或审核
- 不能申请自己发布的活动
- 同一活动重复申请会被拒绝（已有「待审核」或「已通过」记录时）
- 活动已取消、已结束、报名已截止、名额已满时不能申请
- 只有活动发起者可以审核；只有申请人本人可以撤回
- 只能撤回「待审核」状态的申请；已通过的不能撤回
- 审核通过时会**再次**检查截止时间与名额，避免待审核期间状态变化
- 申请说明不超过 120 字
- 已报名人数 = 活动初始人数 + 该活动「已通过」申请数，列表、详情、收藏、首页统计共用这一口径

---

## 五、技术栈

| 类别     | 技术 / 工具及版本                      | 用途                               |
| -------- | -------------------------------------- | ---------------------------------- |
| 框架     | Vue 3.5（`<script setup>` 组合式 API） | 组件化界面                         |
| 构建     | Vite 7                                 | 本地开发服务器与生产构建           |
| 路由     | Vue Router 4（Hash 模式）              | 页面导航、登录守卫、标题切换       |
| 状态管理 | Pinia 3                                | 用户、收藏、申请等跨页面状态       |
| 代码规范 | ESLint 9 + Prettier 3                  | 语法检查与格式统一                 |
| 测试     | Node.js 内置 `node:test`               | 申请与审核业务规则单元测试         |
| 部署     | GitHub Actions + GitHub Pages          | 推送 `main` 后自动检查、构建、发布 |

项目没有引入 UI 组件库和 CSS 框架，样式全部基于 `src/styles/tokens.css` 中的设计令牌手写。

---

## 六、目录结构

```
src/
  api/          请求层（当前为 Mock 实现，接后端只改这里）
    activity.js       活动列表 / 详情 / 收藏批量 / 首页数据
    myActivities.js   我发布的活动
    mockConfig.js     统一的模拟延迟与失败开关
  components/
    activity/         活动卡片、活动表单、状态徽章
    common/           弹窗、空状态、错误态、骨架屏、筛选栏、搜索栏、分页、Toast 等
    layout/           顶栏、手机端底部导航
    profile/          个人中心头部、标签页、申请状态徽章
  composables/  组合式函数（全局提示、深浅色主题）
  mock/         演示数据与类型 / 校区 / 状态字典
  router/       路由配置与登录守卫
  services/     业务规则层
    applications.js   申请、撤回、审核、人数计算
    activityAdmin.js  活动取消 / 下架 / 删除
  stores/       Pinia 全局状态（用户、活动、申请）
  styles/       全局样式与设计令牌（tokens / base / main）
  utils/        日期、倒计时、分类色、表单校验等纯函数
  views/        路由页面
public/         静态资源（站点图标）
tests/          单元测试
docs/           需求、DDL、视觉规范、模块说明、演示脚本与报告素材
.github/        自动部署工作流、Issue 和 PR 模板
```

---

## 七、路由一览

| 路径                           | 页面        | 需要登录 |
| ------------------------------ | ----------- | -------- |
| `/`                            | 首页        | 否       |
| `/activities`                  | 活动广场    | 否       |
| `/activities/:id`              | 活动详情    | 否       |
| `/activities/:id/edit`         | 编辑活动    | 是       |
| `/activities/:id/applications` | 申请审核    | 是       |
| `/publish`                     | 发布活动    | 是       |
| `/profile`                     | 个人中心    | 是       |
| `/applications`                | 我的申请    | 是       |
| `/favorites`                   | 我的收藏    | 是       |
| `/login` `/register`           | 登录 / 注册 | 否       |
| `/:pathMatch(.*)*`             | 404         | 否       |

未登录访问受限页面会自动跳到登录页，并带上 `redirect` 参数，登录后回到原页面。

---

## 八、演示账号与本地数据

登录是**前端模拟**，没有真实账号体系：填写任意非空的账号和密码（不少于 6 位）即可登录。建议用学号作为账号，方便在同一浏览器里切换两个账号演示完整流程。

所有数据保存在浏览器本地，清除站点数据即可复位。

| `localStorage` 键                   | 内容                                            |
| ----------------------------------- | ----------------------------------------------- |
| `campuslink:user`                   | 当前登录用户                                    |
| `campuslink:favorites`              | 收藏的活动 ID 列表                              |
| `campuslink:application-records:v1` | 申请记录                                        |
| `campuslink:activity-hidden:v1`     | 已下架的活动 ID                                 |
| `campuslink:activity-removed:v1`    | 已删除的活动 ID                                 |
| `campuslink:mock-fail`              | 设为 `1` 时让所有 Mock 请求失败，用于演示错误态 |
| `campuslink:my-activities`          | 用户在本地新发布的活动                          |
| `campuslink:publish-draft`          | 发布页尚未提交的草稿                            |
| `campuslink:theme`                  | 深浅色主题偏好                                  |

演示「请求失败」状态，在浏览器控制台执行：

```js
localStorage.setItem('campuslink:mock-fail', '1') // 打开
localStorage.removeItem('campuslink:mock-fail') // 关闭
```

入场动画的会话标记存放在 `sessionStorage['campuslink:entered']`。

---

## 九、协作流程

1. 从 `develop` 拉出 `feature/模块名` 分支。
2. 完成一个可验收的小功能并自测。
3. 推送分支，向 `develop` 创建 Pull Request。
4. 至少一位队友检查后合并。
5. 阶段验收通过后，由组长把 `develop` 合并到 `main`。

`main` 代表可提交、可部署版本；`develop` 代表当前集成版本；`feature/*` 只承载一个成员的一项开发任务。

---

## 十、部署

推送到 `main` 后，GitHub Actions 会自动执行：安装依赖 → `npm run lint` → `npm run format:check` → `npm run build` → 发布到 GitHub Pages。任一步失败都不会发布。

线上地址：<https://michangwansui.github.io/frontend-homework-todo/#/>

---

## 十一、已知限制

- 没有后端服务，所有数据为本地 Mock 与浏览器存储，刷新或清除站点数据后会复位。
- 登录不校验密码，仅用于演示双账号流程，不能作为真实鉴权方案。
- 活动封面图以 Base64 存入 `localStorage`，单张限制 2MB，过多图片可能触及浏览器存储配额。
- 没有实时通信：申请与审核结果需要刷新页面或切换账号后查看。

---

## 十二、团队分工

| 成员           | 负责模块                               |
| -------------- | -------------------------------------- |
| 蒋姝玥（组长） | 用户系统与应用框架、方案文档、视频录制 |
| 包涵           | 活动发现与搜索                         |
| 张艺可         | 活动发布与详情                         |
| 葛辰宇         | 申请与审核流程                         |
| 窦铭恩         | 个人中心与收藏                         |

详细开发计划见 [`docs/DDL.md`](docs/DDL.md)。
