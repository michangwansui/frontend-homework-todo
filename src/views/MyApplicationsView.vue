<script setup>
import { useApplicationStore } from '@/stores/application'
import { applicationStatusLabels, findActivity } from '@/services/applications'
import { useToast } from '@/composables/useToast'

const store = useApplicationStore()
const { toast } = useToast()
store.refresh()

function cancel(id) {
  if (!window.confirm('确认撤回这条申请？')) return
  try {
    store.cancel(id)
    toast('已撤回申请', 'success')
  } catch (error) {
    toast(error.message, 'error')
  }
}
</script>

<template>
  <div class="page">
    <div class="container application-page">
      <h1>我的申请</h1>
      <p>查看申请结果；待审核申请可以撤回。</p>
      <RouterLink class="btn btn--ghost" to="/activities">浏览活动</RouterLink>
      <p v-if="!store.mine.length">还没有申请记录。</p>
      <article v-for="item in store.mine" :key="item.id" class="application-record">
        <RouterLink :to="`/activities/${item.activityId}`"
          ><h2>{{ findActivity(item.activityId)?.title || '活动已移除' }}</h2></RouterLink
        >
        <p>
          {{ applicationStatusLabels[item.status] }} ·
          {{ new Date(item.createdAt).toLocaleString('zh-CN') }}
        </p>
        <p>{{ item.note || '未填写申请说明' }}</p>
        <p v-if="item.reviewedAt">
          审核时间：{{ new Date(item.reviewedAt).toLocaleString('zh-CN') }}
        </p>
        <button v-if="item.status === 'pending'" class="btn btn--ghost" @click="cancel(item.id)">
          撤回申请
        </button>
      </article>
    </div>
  </div>
</template>
