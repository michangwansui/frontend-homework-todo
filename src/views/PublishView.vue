<script setup>
/* ============================================================
   发布 / 编辑活动页（成员 C）
   - /publish            新建活动
   - /publish?id=xxx     编辑活动（查询参数，刷新也不丢）
   - /activities/:id/edit 同一页面，走路由参数（组长加上路由即可）
   两种模式共用 ActivityForm，页面只负责取数、权限、提交反馈和跳转。
   ============================================================ */
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ActivityForm from '@/components/activity/ActivityForm.vue'
import ErrorState from '@/components/common/ErrorState.vue'
import { fetchActivityById } from '@/api/activity'
import { createActivity, isOwner, updateActivity } from '@/api/myActivities'
import { useUserStore } from '@/stores/user'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const { toast } = useToast()

/** 路由参数优先（/activities/:id/edit），其次查询参数（/publish?id=） */
const editingId = computed(() => String(route.params.id || route.query.id || ''))
const isEdit = computed(() => Boolean(editingId.value))

const loading = ref(false)
const loadError = ref('')
const activity = ref(null)
const submitting = ref(false)
const submitError = ref('')
const formRef = ref(null)

const tips = computed(() =>
  isEdit.value
    ? [
        '改完保存后，活动广场和详情页会立刻更新',
        '已有人报名时，人数上限不能调小到低于已报名人数',
        '取消勾选内容后请检查时间，避免出现结束早于开始',
      ]
    : [
        '发布后会立刻出现在活动广场，可在「个人中心 → 我的发布」再次编辑',
        '时间、人数、地点写得越具体，申请的人越合适',
        '填一半刷新也不会丢，草稿会自动保存在本机',
      ],
)

onMounted(async () => {
  if (!isEdit.value) return
  loading.value = true
  try {
    const found = await fetchActivityById(editingId.value)
    if (!isOwner(found, user.currentUser?.id)) {
      loadError.value = '只有活动发起者可以编辑这个活动，换回自己的账号再试'
      return
    }
    if (found.cancelledAt) {
      loadError.value = '这个活动已经被取消，不能再编辑了'
      return
    }
    activity.value = found
  } catch (e) {
    loadError.value = e.message || '活动加载失败'
  } finally {
    loading.value = false
  }
})

async function onSubmit(payload) {
  if (submitting.value) return
  submitting.value = true
  submitError.value = ''
  try {
    if (isEdit.value) {
      await updateActivity(editingId.value, payload)
      toast('修改已保存', 'success')
      router.replace({ name: 'activity-detail', params: { id: editingId.value } })
    } else {
      const created = await createActivity(payload, user.currentUser)
      formRef.value?.resetDraft()
      toast('发布成功，去活动广场看看吧', 'success')
      router.replace({ name: 'activity-detail', params: { id: created.id } })
    }
  } catch (e) {
    submitError.value = e.message || '保存失败，请稍后重试'
    toast(submitError.value, 'error')
  } finally {
    submitting.value = false
  }
}

function onCancel() {
  if (isEdit.value) {
    router.push({ name: 'activity-detail', params: { id: editingId.value } })
    return
  }
  if (window.history.length > 1) router.back()
  else router.push({ name: 'activities' })
}
</script>

<template>
  <div class="page publish-page">
    <div class="container">
      <nav class="crumb" aria-label="面包屑">
        <RouterLink :to="{ name: 'home' }">首页</RouterLink>
        <span>/</span>
        <RouterLink :to="{ name: 'activities' }">活动广场</RouterLink>
        <span>/</span>
        <em>{{ isEdit ? '编辑活动' : '发布活动' }}</em>
      </nav>

      <header class="page-head">
        <div class="head-main">
          <h1 class="page-title">{{ isEdit ? '编辑活动' : '发布一个活动' }}</h1>
          <p class="page-sub">
            {{
              isEdit
                ? '活动信息和报名设置都可以改，保存后详情页同步更新。'
                : '把时间、地点、人数写清楚，感兴趣的同学才能顺利找到你。'
            }}
          </p>
        </div>
        <ul class="tips">
          <li v-for="tip in tips" :key="tip">{{ tip }}</li>
        </ul>
      </header>

      <div v-if="loading" class="loading">
        <div class="skeleton" style="height: 420px; border-radius: 16px" />
      </div>

      <ErrorState v-else-if="loadError" :message="loadError" @retry="() => $router.back()" />

      <ActivityForm
        v-else
        ref="formRef"
        :mode="isEdit ? 'edit' : 'create'"
        :initial="activity"
        :submitting="submitting"
        :server-error="submitError"
        @submit="onSubmit"
        @cancel="onCancel"
      />
    </div>
  </div>
</template>

<style scoped>
.crumb {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: var(--sp-4);
  font-size: var(--fs-12);
  color: var(--ink-400);
}
.crumb a:hover {
  color: var(--brand-600);
}
.crumb em {
  font-style: normal;
  color: var(--ink-700);
}
.page-head {
  margin-bottom: var(--sp-5);
}
.page-title {
  font-family: var(--font-display);
  font-size: var(--fs-28);
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--ink-900);
}
.page-sub {
  margin-top: var(--sp-2);
  font-size: var(--fs-14);
  color: var(--ink-500);
}
.tips {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--sp-2) var(--sp-5);
  margin-top: var(--sp-4);
  padding: var(--sp-3) var(--sp-4);
  border-radius: var(--r-md);
  background: var(--brand-50);
  border: 1px solid color-mix(in srgb, var(--brand-500) 22%, transparent);
}
.tips li {
  position: relative;
  padding-left: 14px;
  font-size: var(--fs-12);
  line-height: 1.7;
  color: var(--brand-700);
}
.tips li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 8px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--brand-500);
}
.loading {
  padding: var(--sp-2) 0;
}
@media (max-width: 720px) {
  .page-title {
    font-size: var(--fs-22);
  }
  .tips {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
