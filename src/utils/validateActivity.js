/* ============================================================
   活动表单校验规则（成员 C）
   - 纯函数，不依赖组件和 DOM，发布页与编辑页共用同一套规则；
   - 返回 { 字段名: 错误文案 }，没有错误时返回空对象；
   - 字段顺序 FIELD_ORDER 决定「提交时跳到第一个错误」的顺序；
   - 文案写给人看：说清哪里错、怎么改，不只提示「必填」。
   ============================================================ */

export const LIMITS = {
  titleMin: 4,
  titleMax: 40,
  summaryMin: 10,
  summaryMax: 60,
  descriptionMin: 20,
  venueMin: 2,
  venueMax: 30,
  capacityMin: 2,
  capacityMax: 200,
  tagMax: 5,
  tagLength: 10,
  contactMin: 3,
  contactMax: 40,
  feeMax: 30,
  durationMax: 7 * 86400000,
  cover: 2 * 1024 * 1024,
}

/** 表单从上到下的字段顺序：用来定位第一个错误并滚动过去 */
export const FIELD_ORDER = [
  'title',
  'category',
  'campus',
  'venue',
  'fee',
  'startTime',
  'endTime',
  'deadline',
  'capacity',
  'tags',
  'cover',
  'summary',
  'description',
  'requirements',
  'contact',
]

export const FIELD_LABELS = {
  title: '活动标题',
  category: '活动类型',
  campus: '所在校区',
  venue: '活动地点',
  fee: '费用说明',
  startTime: '开始时间',
  endTime: '结束时间',
  deadline: '报名截止',
  capacity: '人数上限',
  tags: '标签',
  cover: '封面图',
  summary: '一句话简介',
  description: '活动介绍',
  requirements: '报名要求',
  contact: '联系方式',
}

const text = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim())
const time = (v) => new Date(v).getTime()
const isTime = (v) => Number.isFinite(time(v))

/**
 * 校验整张表单。
 * @param {object} draft 表单草稿（时间字段是 datetime-local 的本地时间字符串）
 * @param {object} options
 * @param {'create'|'edit'} options.mode 新建时要求时间都在未来；编辑时允许保留已开始的活动
 * @param {number} options.joined 已报名人数：人数上限不能改到比它更小
 * @param {number} options.now 便于测试注入当前时间
 * @returns {Record<string, string>}
 */
export function validateDraft(draft = {}, { mode = 'create', joined = 0, now = Date.now() } = {}) {
  const errors = {}
  const isCreate = mode === 'create'

  /* ---------- 标题 ---------- */
  const title = text(draft.title)
  if (!title) errors.title = '请填写活动标题'
  else if (title.length < LIMITS.titleMin) {
    errors.title = `标题至少 ${LIMITS.titleMin} 个字，例如「数学建模国赛缺一名编程队友」`
  } else if (title.length > LIMITS.titleMax) {
    errors.title = `标题最多 ${LIMITS.titleMax} 个字，现在是 ${title.length} 个字`
  }

  /* ---------- 类型 / 校区 / 场地 / 费用 ---------- */
  if (!text(draft.category)) errors.category = '请选择活动类型'
  if (!text(draft.campus)) errors.campus = '请选择所在校区'

  const venue = text(draft.venue)
  if (!venue) errors.venue = '请填写具体场地，例如「体育馆 3 号场地」'
  else if (venue.length < LIMITS.venueMin) errors.venue = '场地写具体一点，方便同学找得到'
  else if (venue.length > LIMITS.venueMax) errors.venue = `地点最多 ${LIMITS.venueMax} 个字`

  if (text(draft.fee).length > LIMITS.feeMax) {
    errors.fee = `费用说明最多 ${LIMITS.feeMax} 个字，写清是否 AA 即可`
  }

  /* ---------- 时间 ---------- */
  const start = draft.startTime
  const end = draft.endTime
  const deadline = draft.deadline

  if (!start || !isTime(start)) errors.startTime = '请选择开始时间'
  else if (isCreate && time(start) < now) errors.startTime = '开始时间需要晚于当前时间'

  if (!end || !isTime(end)) errors.endTime = '请选择结束时间'
  else if (isTime(start) && time(end) <= time(start)) {
    errors.endTime = '结束时间需要晚于开始时间'
  } else if (isTime(start) && time(end) - time(start) > LIMITS.durationMax) {
    errors.endTime = '单个活动时长不要超过 7 天，长期招募可以拆成多个活动'
  }

  if (!deadline || !isTime(deadline)) errors.deadline = '请选择报名截止时间'
  else if (isTime(start) && time(deadline) >= time(start)) {
    errors.deadline = '报名截止时间要早于活动开始时间'
  } else if (isCreate && time(deadline) < now) {
    errors.deadline = '报名截止时间已经过去，请重新选择'
  }

  /* ---------- 人数 ---------- */
  const capacityText = text(draft.capacity)
  const capacity = Number(capacityText)
  if (!capacityText) errors.capacity = '请填写人数上限'
  else if (
    !Number.isInteger(capacity) ||
    capacity < LIMITS.capacityMin ||
    capacity > LIMITS.capacityMax
  ) {
    errors.capacity = `人数上限需要是 ${LIMITS.capacityMin}-${LIMITS.capacityMax} 之间的整数`
  } else if (capacity < joined) {
    errors.capacity = `已经有人报名（${joined} 人），人数上限不能小于它`
  }

  /* ---------- 标签 ---------- */
  const tags = Array.isArray(draft.tags) ? draft.tags : []
  if (tags.length === 0) errors.tags = '至少添加 1 个标签，方便别人搜到'
  else if (tags.length > LIMITS.tagMax) errors.tags = `最多添加 ${LIMITS.tagMax} 个标签`
  else if (tags.some((t) => text(t).length > LIMITS.tagLength)) {
    errors.tags = `单个标签最多 ${LIMITS.tagLength} 个字`
  } else if (new Set(tags.map(text)).size !== tags.length) {
    errors.tags = '标签不要重复'
  }

  /* ---------- 封面 ---------- */
  if (draft.cover && String(draft.cover).length > LIMITS.cover * 1.4) {
    errors.cover = '封面图片不要超过 2MB，换一张小一点的吧'
  }

  /* ---------- 简介 / 介绍 ---------- */
  const summary = text(draft.summary)
  if (!summary) errors.summary = '请写一句活动简介，会显示在活动卡片上'
  else if (summary.length < LIMITS.summaryMin) {
    errors.summary = `简介至少 ${LIMITS.summaryMin} 个字，说明和谁、做什么`
  } else if (summary.length > LIMITS.summaryMax) {
    errors.summary = `简介最多 ${LIMITS.summaryMax} 个字，现在是 ${summary.length} 个字`
  }

  const description = text(draft.description)
  if (!description) errors.description = '请填写活动介绍'
  else if (description.length < LIMITS.descriptionMin) {
    errors.description = `活动介绍至少 ${LIMITS.descriptionMin} 个字，写清安排、集合方式等信息`
  }

  /* ---------- 联系方式 ---------- */
  const contact = text(draft.contact)
  if (!contact) errors.contact = '请填写联系方式，申请人需要能联系到你'
  else if (contact.length < LIMITS.contactMin) errors.contact = '联系方式太短了，写清微信或站内私信'
  else if (contact.length > LIMITS.contactMax) {
    errors.contact = `联系方式最多 ${LIMITS.contactMax} 个字`
  }

  return errors
}

/** 找到第一个出错的字段名，供页面滚动定位 */
export function firstErrorField(errors) {
  return FIELD_ORDER.find((key) => errors[key]) || ''
}
