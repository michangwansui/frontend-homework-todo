<script setup>
/* ============================================================
   活动表单（成员 C）
   - 发布页与编辑页共用同一个组件，靠 mode 区分；
   - 校验规则来自 utils/validateActivity.js，本组件只负责展示与交互；
   - 右侧实时预览，改一处表单立刻能看到卡片效果。
   ============================================================ */
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { CATEGORIES, CAMPUSES, campusMap, categoryMap } from '@/mock/activities'
import { FIELD_ORDER, LIMITS, firstErrorField, validateDraft } from '@/utils/validateActivity'
import { formatRange } from '@/utils/format'
import { useToast } from '@/composables/useToast'

const props = defineProps({
  /** create：新建；edit：编辑已有活动 */
  mode: { type: String, default: 'create' },
  /** 编辑时传入的原始活动，用于数据回填 */
  initial: { type: Object, default: null },
  submitting: { type: Boolean, default: false },
  serverError: { type: String, default: '' },
})

const emit = defineEmits(['submit', 'cancel'])
const { toast } = useToast()

const DRAFT_KEY = 'campuslink:publish-draft'
const isCreate = computed(() => props.mode === 'create')

const blank = () => ({
  title: '',
  category: '',
  campus: 'jinnan',
  venue: '',
  fee: '',
  startTime: '',
  endTime: '',
  deadline: '',
  capacity: '',
  tags: [],
  summary: '',
  description: '',
  requirements: '',
  contact: '',
  cover: '',
})

const draft = reactive(blank())
const errors = reactive({})
const tagInput = ref('')
const fileInput = ref(null)

/* ---------- 时间字符串互转 ---------- */
const pad = (n) => String(n).padStart(2, '0')

/** Date → datetime-local 需要的 'YYYY-MM-DDTHH:mm' */
function toLocalInput(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 新建时给一组合理的默认时间：明天 19:00 开始，2 小时后结束，提前 1 小时截止 */
function defaultTimes() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 19, 0)
  const end = new Date(start.getTime() + 2 * 3600000)
  const deadline = new Date(start.getTime() - 3600000)
  return {
    startTime: toLocalInput(start),
    endTime: toLocalInput(end),
    deadline: toLocalInput(deadline),
  }
}

const todayLocal = computed(() => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}`
})

/* ---------- 数据回填 ---------- */
function fillFrom(activity) {
  Object.assign(draft, blank(), {
    title: activity.title || '',
    category: activity.category || '',
    campus: activity.campus || 'jinnan',
    venue: activity.venue || '',
    fee: activity.fee && activity.fee !== '免费' ? activity.fee : '',
    startTime: toLocalInput(activity.startTime),
    endTime: toLocalInput(activity.endTime),
    deadline: toLocalInput(activity.deadline),
    capacity: activity.capacity ? String(activity.capacity) : '',
    tags: [...(activity.tags || [])],
    summary: activity.summary || '',
    description: (activity.description || []).join('\n'),
    requirements: (activity.requirements || []).join('\n'),
    contact: activity.contact || '',
    cover: activity.cover || '',
  })
}

/* ---------- 草稿自动保存：只对「新建」生效，刷新不丢已填内容 ---------- */
function readDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

let saveTimer = null
watch(
  draft,
  () => {
    if (!isCreate.value) return
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
      } catch {
        /* 隐私模式写入失败时忽略 */
      }
    }, 300)
  },
  { deep: true },
)

onMounted(() => {
  if (props.initial) {
    fillFrom(props.initial)
    return
  }
  const saved = isCreate.value ? readDraft() : null
  if (saved && (saved.title || saved.summary)) {
    Object.assign(draft, blank(), saved)
    toast('已恢复上次没提交的草稿')
    return
  }
  Object.assign(draft, defaultTimes())
})

/* ---------- 校验 ---------- */
const ctx = () => ({ mode: props.mode, joined: props.initial?.joined || 0 })

function checkField(key) {
  const all = validateDraft(draft, ctx())
  errors[key] = all[key] || ''
}

/* 选择类字段：点一下就同时清掉旧错误，不用等提交 */
function selectCategory(id) {
  draft.category = id
  checkField('category')
}

function selectCampus(id) {
  draft.campus = id
  checkField('campus')
}

function setCapacity(value) {
  draft.capacity = String(value)
  checkField('capacity')
}

function validateAll() {
  const all = validateDraft(draft, ctx())
  for (const key of Object.keys(errors)) delete errors[key]
  Object.assign(errors, all)
  return Object.keys(all).length === 0
}

const errorFields = computed(() => FIELD_ORDER.filter((key) => errors[key]))

function focusFirstError() {
  const key = firstErrorField(errors)
  if (!key) return
  const el = document.getElementById(`field-${key}`)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const control = el.querySelector('input, textarea, select')
  if (control) control.focus({ preventScroll: true })
}

/* ---------- 标签 ---------- */
function addTag() {
  const value = tagInput.value.trim().replace(/^#+/, '')
  if (!value) return
  if (draft.tags.length >= LIMITS.tagMax) {
    errors.tags = `最多添加 ${LIMITS.tagMax} 个标签`
    return
  }
  if (draft.tags.includes(value)) {
    errors.tags = '这个标签已经加过了'
    return
  }
  if (value.length > LIMITS.tagLength) {
    errors.tags = `单个标签最多 ${LIMITS.tagLength} 个字`
    return
  }
  draft.tags.push(value)
  tagInput.value = ''
  errors.tags = ''
}

function removeTag(index) {
  draft.tags.splice(index, 1)
  errors.tags = draft.tags.length ? '' : '至少添加 1 个标签，方便别人搜到'
}

function onTagKeydown(event) {
  if (event.key === 'Enter' || event.key === ',' || event.key === '，') {
    event.preventDefault()
    addTag()
    return
  }
  if (event.key === 'Backspace' && !tagInput.value && draft.tags.length) {
    draft.tags.pop()
  }
}

/* ---------- 封面图：本地选择 + 预览 ---------- */
function pickCover(event) {
  const file = event.target.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) {
    errors.cover = '请选择图片文件（jpg / png / webp）'
    return
  }
  if (file.size > LIMITS.cover) {
    errors.cover = '图片不要超过 2MB，换一张小一点的吧'
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    draft.cover = String(reader.result)
    errors.cover = ''
  }
  reader.onerror = () => {
    errors.cover = '图片读取失败，请换一张试试'
  }
  reader.readAsDataURL(file)
}

function clearCover() {
  draft.cover = ''
  errors.cover = ''
  if (fileInput.value) fileInput.value.value = ''
}

/* ---------- 提交 ---------- */
const iso = (value) => new Date(value).toISOString()
const lines = (value) =>
  String(value || '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)

function buildPayload() {
  return {
    title: draft.title.trim(),
    summary: draft.summary.trim(),
    category: draft.category,
    campus: draft.campus,
    venue: draft.venue.trim(),
    fee: draft.fee.trim() || '免费',
    startTime: iso(draft.startTime),
    endTime: iso(draft.endTime),
    deadline: iso(draft.deadline),
    capacity: Number(draft.capacity),
    tags: [...draft.tags],
    description: lines(draft.description),
    requirements: lines(draft.requirements),
    contact: draft.contact.trim(),
    cover: draft.cover,
  }
}

function handleSubmit() {
  if (props.submitting) return
  if (!validateAll()) {
    focusFirstError()
    return
  }
  emit('submit', buildPayload())
}

/** 提交成功后由页面调用：清空表单与草稿 */
function resetDraft() {
  Object.assign(draft, blank(), defaultTimes())
  for (const key of Object.keys(errors)) delete errors[key]
  tagInput.value = ''
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch {
    /* 忽略 */
  }
}

defineExpose({ resetDraft })

/* ---------- 右侧实时预览 ---------- */
const preview = computed(() => {
  const cat = categoryMap[draft.category]
  const validTime =
    draft.startTime && draft.endTime && new Date(draft.endTime) > new Date(draft.startTime)
  return {
    emoji: cat?.emoji || '🎯',
    gradient: cat
      ? `linear-gradient(150deg, ${cat.from} 0%, ${cat.to} 100%)`
      : 'linear-gradient(150deg, #f2eef9 0%, #e6e0f2 100%)',
    title: draft.title.trim() || '活动标题会显示在这里',
    summary: draft.summary.trim() || '一句话简介，告诉同学这次要做什么',
    time: validTime ? formatRange(iso(draft.startTime), iso(draft.endTime)) : '时间还没填完整',
    place:
      [campusMap[draft.campus]?.label, draft.venue.trim()].filter(Boolean).join(' · ') ||
      '地点还没填',
    capacity: Number(draft.capacity) >= LIMITS.capacityMin ? `${draft.capacity} 人` : '人数待定',
    tags: draft.tags.slice(0, 3),
    cover: draft.cover,
  }
})

const charCount = (value) => String(value || '').length
</script>

<template>
  <div class="editor">
    <form class="form" novalidate @submit.prevent="handleSubmit">
      <!-- 服务端反馈：发布失败 / 保存失败 -->
      <p v-if="serverError" class="alert" role="alert">
        <span class="alert-icon">!</span>
        {{ serverError }}
      </p>

      <!-- 校验汇总：提交时才显示，避免一进页面就报错 -->
      <p v-if="errorFields.length" class="alert alert--soft" role="alert">
        还有 {{ errorFields.length }} 项需要修改，已定位到第一项。
      </p>

      <section class="card">
        <header class="card-head">
          <h2 class="card-title">基本信息</h2>
          <span class="card-sub">这些内容会显示在活动卡片上</span>
        </header>

        <label id="field-title" class="field">
          <span class="field-label">活动标题 <em class="req">*</em></span>
          <input
            v-model="draft.title"
            class="input"
            :class="{ 'input--error': errors.title }"
            type="text"
            maxlength="60"
            placeholder="例如：数学建模国赛队友招募，缺一名会编程的"
            @blur="checkField('title')"
          />
          <span class="field-foot">
            <span v-if="errors.title" class="field-error">{{ errors.title }}</span>
            <span v-else class="field-hint">写清楚「做什么 + 缺几个人」，通过率更高</span>
            <span
              class="counter"
              :class="{ 'counter--over': charCount(draft.title) > LIMITS.titleMax }"
            >
              {{ charCount(draft.title) }}/{{ LIMITS.titleMax }}
            </span>
          </span>
        </label>

        <div id="field-category" class="field">
          <span class="field-label">活动类型 <em class="req">*</em></span>
          <div class="type-grid">
            <button
              v-for="item in CATEGORIES"
              :key="item.id"
              class="chip type-chip"
              :class="{ 'chip--active': draft.category === item.id }"
              type="button"
              :aria-pressed="draft.category === item.id"
              @click="selectCategory(item.id)"
            >
              <span class="type-emoji">{{ item.emoji }}</span>
              {{ item.label }}
            </button>
          </div>
          <span v-if="errors.category" class="field-error">{{ errors.category }}</span>
        </div>

        <div class="grid-2">
          <div id="field-campus" class="field">
            <span class="field-label">所在校区 <em class="req">*</em></span>
            <div class="campus-grid">
              <button
                v-for="item in CAMPUSES"
                :key="item.id"
                class="chip"
                :class="{ 'chip--active': draft.campus === item.id }"
                type="button"
                :aria-pressed="draft.campus === item.id"
                @click="selectCampus(item.id)"
              >
                {{ item.label }}
              </button>
            </div>
            <span v-if="errors.campus" class="field-error">{{ errors.campus }}</span>
          </div>

          <label id="field-venue" class="field">
            <span class="field-label">活动地点 <em class="req">*</em></span>
            <input
              v-model="draft.venue"
              class="input"
              :class="{ 'input--error': errors.venue }"
              type="text"
              maxlength="40"
              placeholder="例如：体育馆 3 号场地"
              @blur="checkField('venue')"
            />
            <span v-if="errors.venue" class="field-error">{{ errors.venue }}</span>
          </label>
        </div>

        <label id="field-fee" class="field">
          <span class="field-label">费用说明</span>
          <input
            v-model="draft.fee"
            class="input"
            :class="{ 'input--error': errors.fee }"
            type="text"
            maxlength="40"
            placeholder="不填默认免费，例如：AA 场地费 15 元/人"
            @blur="checkField('fee')"
          />
          <span v-if="errors.fee" class="field-error">{{ errors.fee }}</span>
        </label>
      </section>

      <section class="card">
        <header class="card-head">
          <h2 class="card-title">时间安排</h2>
          <span class="card-sub">报名截止要早于活动开始</span>
        </header>

        <div class="grid-2">
          <label id="field-startTime" class="field">
            <span class="field-label">开始时间 <em class="req">*</em></span>
            <input
              v-model="draft.startTime"
              class="input"
              :class="{ 'input--error': errors.startTime }"
              type="datetime-local"
              :min="isCreate ? todayLocal : undefined"
              @change="checkField('startTime')"
            />
            <span v-if="errors.startTime" class="field-error">{{ errors.startTime }}</span>
          </label>

          <label id="field-endTime" class="field">
            <span class="field-label">结束时间 <em class="req">*</em></span>
            <input
              v-model="draft.endTime"
              class="input"
              :class="{ 'input--error': errors.endTime }"
              type="datetime-local"
              :min="draft.startTime || undefined"
              @change="checkField('endTime')"
            />
            <span v-if="errors.endTime" class="field-error">{{ errors.endTime }}</span>
          </label>
        </div>

        <label id="field-deadline" class="field">
          <span class="field-label">报名截止时间 <em class="req">*</em></span>
          <input
            v-model="draft.deadline"
            class="input"
            :class="{ 'input--error': errors.deadline }"
            type="datetime-local"
            @change="checkField('deadline')"
          />
          <span v-if="errors.deadline" class="field-error">{{ errors.deadline }}</span>
          <span v-else class="field-hint">到点后报名入口会自动关闭，状态变为「报名已截止」</span>
        </label>
      </section>

      <section class="card">
        <header class="card-head">
          <h2 class="card-title">招募设置</h2>
          <span class="card-sub">人数满了会自动显示「已满员」</span>
        </header>

        <label id="field-capacity" class="field">
          <span class="field-label">人数上限 <em class="req">*</em></span>
          <div class="capacity-row">
            <input
              v-model="draft.capacity"
              class="input capacity-input"
              :class="{ 'input--error': errors.capacity }"
              type="number"
              min="2"
              max="200"
              step="1"
              placeholder="例如 8"
              @blur="checkField('capacity')"
            />
            <div class="capacity-quick">
              <button
                v-for="n in [4, 6, 8, 12, 20]"
                :key="n"
                class="chip"
                type="button"
                @click="setCapacity(n)"
              >
                {{ n }} 人
              </button>
            </div>
          </div>
          <span v-if="errors.capacity" class="field-error">{{ errors.capacity }}</span>
          <span v-else class="field-hint">包含发起者本人在内，建议写真实可容纳人数</span>
        </label>

        <div id="field-tags" class="field">
          <span class="field-label">
            标签 <em class="req">*</em>
            <small class="label-note">{{ draft.tags.length }}/{{ LIMITS.tagMax }}</small>
          </span>
          <div class="tag-box" :class="{ 'tag-box--error': errors.tags }">
            <span v-for="(tag, index) in draft.tags" :key="tag" class="tag tag--edit">
              {{ tag }}
              <button
                class="tag-remove"
                type="button"
                :aria-label="`删除标签 ${tag}`"
                @click="removeTag(index)"
              >
                ×
              </button>
            </span>
            <input
              v-model="tagInput"
              class="tag-input"
              type="text"
              maxlength="12"
              :placeholder="draft.tags.length ? '继续添加…' : '输入后按回车，例如「羽毛球」'"
              @keydown="onTagKeydown"
              @blur="addTag"
            />
          </div>
          <span v-if="errors.tags" class="field-error">{{ errors.tags }}</span>
          <span v-else class="field-hint">最多 5 个，关键词搜索会匹配到标签</span>
        </div>

        <div id="field-cover" class="field">
          <span class="field-label">封面图</span>
          <div class="cover-row">
            <div class="cover-preview" :class="{ 'cover-preview--empty': !draft.cover }">
              <img v-if="draft.cover" :src="draft.cover" alt="活动封面预览" />
              <span v-else>暂无封面<br />用类型色块代替</span>
            </div>
            <div class="cover-actions">
              <input
                ref="fileInput"
                class="visually-hidden"
                type="file"
                accept="image/*"
                @change="pickCover"
              />
              <button class="btn btn--ghost btn--sm" type="button" @click="fileInput?.click()">
                选择图片
              </button>
              <button
                v-if="draft.cover"
                class="btn btn--ghost btn--sm"
                type="button"
                @click="clearCover"
              >
                移除
              </button>
              <span class="field-hint">支持 jpg / png，2MB 以内，选填</span>
              <span v-if="errors.cover" class="field-error">{{ errors.cover }}</span>
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <header class="card-head">
          <h2 class="card-title">活动内容</h2>
          <span class="card-sub">写得越具体，申请的人越合适</span>
        </header>

        <label id="field-summary" class="field">
          <span class="field-label">一句话简介 <em class="req">*</em></span>
          <input
            v-model="draft.summary"
            class="input"
            :class="{ 'input--error': errors.summary }"
            type="text"
            maxlength="80"
            placeholder="一句话说清这次活动要做什么"
            @blur="checkField('summary')"
          />
          <span class="field-foot">
            <span v-if="errors.summary" class="field-error">{{ errors.summary }}</span>
            <span v-else class="field-hint">显示在活动卡片上，10-60 字最合适</span>
            <span
              class="counter"
              :class="{ 'counter--over': charCount(draft.summary) > LIMITS.summaryMax }"
            >
              {{ charCount(draft.summary) }}/{{ LIMITS.summaryMax }}
            </span>
          </span>
        </label>

        <label id="field-description" class="field">
          <span class="field-label">活动介绍 <em class="req">*</em></span>
          <textarea
            v-model="draft.description"
            class="input textarea"
            :class="{ 'input--error': errors.description }"
            rows="6"
            placeholder="分段写：活动背景、具体安排、集合方式、需要带什么。每行会显示成一个段落。"
            @blur="checkField('description')"
          />
          <span v-if="errors.description" class="field-error">{{ errors.description }}</span>
          <span v-else class="field-hint">至少 20 字，每行一段，详情页按段落展示</span>
        </label>

        <label id="field-requirements" class="field">
          <span class="field-label">报名要求</span>
          <textarea
            v-model="draft.requirements"
            class="input textarea"
            rows="3"
            placeholder="每行一条，例如：能坚持 6 周以上 / 自带电脑 / 大二及以上优先"
            @blur="checkField('requirements')"
          />
          <span class="field-hint">选填，会显示在详情页「报名前确认这几条」</span>
        </label>

        <label id="field-contact" class="field">
          <span class="field-label">联系方式 <em class="req">*</em></span>
          <input
            v-model="draft.contact"
            class="input"
            :class="{ 'input--error': errors.contact }"
            type="text"
            maxlength="60"
            placeholder="例如：站内私信 / 微信 lizy_stat"
            @blur="checkField('contact')"
          />
          <span v-if="errors.contact" class="field-error">{{ errors.contact }}</span>
          <span v-else class="field-hint">只有登录用户能看到，不会公开在列表页</span>
        </label>
      </section>

      <div class="actions">
        <button class="btn btn--ghost" type="button" :disabled="submitting" @click="emit('cancel')">
          取消
        </button>
        <button class="btn btn--primary btn--lg" type="submit" :disabled="submitting">
          {{ submitting ? '保存中…' : isCreate ? '发布活动' : '保存修改' }}
        </button>
      </div>
    </form>

    <!-- 右侧实时预览 -->
    <aside class="preview-col">
      <div class="preview-card">
        <span class="preview-label">卡片预览</span>
        <div class="preview-cover" :style="{ background: preview.gradient }">
          <img v-if="preview.cover" :src="preview.cover" alt="" />
          <span v-else class="preview-emoji">{{ preview.emoji }}</span>
          <span class="preview-badge">招募中</span>
        </div>
        <div class="preview-body">
          <h3 class="preview-title">{{ preview.title }}</h3>
          <p class="preview-summary">{{ preview.summary }}</p>
          <p class="preview-meta">{{ preview.time }}</p>
          <p class="preview-meta">{{ preview.place }} · {{ preview.capacity }}</p>
          <div v-if="preview.tags.length" class="preview-tags">
            <span v-for="tag in preview.tags" :key="tag" class="tag">{{ tag }}</span>
          </div>
        </div>
      </div>
      <p class="preview-tip">
        预览只用于检查文案长度，真实卡片的状态、名额和倒计时由列表页实时计算。
      </p>
    </aside>
  </div>
</template>

<style scoped>
.editor {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: var(--sp-6);
  align-items: start;
}
.form {
  display: flex;
  flex-direction: column;
  gap: var(--sp-5);
  min-width: 0;
}
.card {
  padding: var(--sp-5);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
.card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-3);
  padding-bottom: var(--sp-3);
  border-bottom: 1px dashed var(--line);
}
.card-title {
  font-family: var(--font-display);
  font-size: var(--fs-16);
  font-weight: 700;
  color: var(--ink-900);
}
.card-sub {
  font-size: var(--fs-12);
  color: var(--ink-400);
}
.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-4);
}
.req {
  font-style: normal;
  color: var(--danger-500);
  margin-left: 2px;
}
.label-note {
  margin-left: 6px;
  font-size: var(--fs-11);
  font-weight: 500;
  color: var(--ink-400);
}
.field-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  min-height: 18px;
}
.field-hint {
  font-size: var(--fs-11);
  color: var(--ink-400);
}
.counter {
  flex: none;
  font-size: var(--fs-11);
  color: var(--ink-400);
  font-variant-numeric: tabular-nums;
}
.counter--over {
  color: var(--danger-500);
  font-weight: 600;
}
.alert {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: 12px var(--sp-4);
  border-radius: var(--r-md);
  background: var(--danger-50);
  color: var(--danger-500);
  font-size: var(--fs-13);
  font-weight: 500;
}
.alert--soft {
  background: var(--warn-50);
  color: var(--warn-500);
}
.alert-icon {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  flex: none;
  border-radius: 50%;
  background: currentColor;
  color: var(--surface);
  font-size: 11px;
  font-weight: 700;
}
.type-grid {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
}
.type-chip {
  gap: 6px;
}
.type-emoji {
  font-size: 14px;
}
.campus-grid {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
}
.tag-box {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 6px var(--sp-3);
  border-radius: var(--r-md);
  border: 1px solid var(--line-strong);
  background: var(--surface);
  transition: border-color 0.18s var(--ease);
}
.tag-box:focus-within {
  border-color: var(--brand-500);
  box-shadow: 0 0 0 3px var(--brand-50);
}
.tag-box--error {
  border-color: var(--danger-500);
}
.tag--edit {
  gap: 4px;
  height: 24px;
}
.tag-remove {
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  color: var(--ink-400);
  font-size: 13px;
  line-height: 1;
}
.tag-remove:hover {
  background: var(--surface);
  color: var(--danger-500);
}
.tag-input {
  flex: 1;
  min-width: 140px;
  height: 30px;
  border: 0;
  background: transparent;
  font-size: var(--fs-13);
}
.tag-input:focus {
  outline: none;
}
.capacity-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  flex-wrap: wrap;
}
.capacity-input {
  width: 120px;
}
.capacity-quick {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.cover-row {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-4);
}
.cover-preview {
  width: 160px;
  height: 100px;
  flex: none;
  border-radius: var(--r-md);
  overflow: hidden;
  border: 1px solid var(--line);
  background: var(--surface-2);
}
.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.cover-preview--empty {
  display: grid;
  place-items: center;
  text-align: center;
  font-size: var(--fs-11);
  line-height: 1.6;
  color: var(--ink-400);
  border-style: dashed;
}
.cover-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
}
.textarea {
  height: auto;
  padding: 10px var(--sp-4);
  line-height: 1.75;
  resize: vertical;
  font-family: inherit;
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-3);
  padding: var(--sp-2) 0 var(--sp-4);
}
.preview-col {
  position: sticky;
  top: calc(var(--header-h) + 16px);
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.preview-card {
  padding: var(--sp-4);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-sm);
}
.preview-label {
  display: block;
  margin-bottom: var(--sp-3);
  font-size: var(--fs-11);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--ink-400);
}
.preview-cover {
  position: relative;
  display: grid;
  place-items: center;
  height: 96px;
  border-radius: var(--r-md);
  overflow: hidden;
}
.preview-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.preview-emoji {
  font-size: 30px;
}
.preview-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 3px 8px;
  border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--surface) 86%, transparent);
  color: var(--ok-500);
  font-size: 10px;
  font-weight: 600;
}
.preview-body {
  padding-top: var(--sp-3);
}
.preview-title {
  font-size: var(--fs-14);
  font-weight: 700;
  line-height: 1.5;
  color: var(--ink-900);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.preview-summary {
  margin-top: 6px;
  font-size: var(--fs-12);
  line-height: 1.6;
  color: var(--ink-500);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.preview-meta {
  margin-top: 6px;
  font-size: var(--fs-11);
  color: var(--ink-400);
}
.preview-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: var(--sp-2);
}
.preview-tip {
  font-size: var(--fs-11);
  line-height: 1.7;
  color: var(--ink-400);
  padding: 0 var(--sp-1);
}
@media (max-width: 1024px) {
  .editor {
    grid-template-columns: minmax(0, 1fr);
  }
  .preview-col {
    position: static;
    order: -1;
  }
}
@media (max-width: 720px) {
  .grid-2 {
    grid-template-columns: minmax(0, 1fr);
  }
  .card {
    padding: var(--sp-4);
  }
  .cover-row {
    flex-direction: column;
  }
  .cover-preview {
    width: 100%;
    height: 140px;
  }
  .actions {
    flex-direction: column-reverse;
  }
  .actions .btn {
    width: 100%;
  }
}
</style>
