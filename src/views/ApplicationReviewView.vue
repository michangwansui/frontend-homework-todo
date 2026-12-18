<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useApplicationStore } from '@/stores/application'
import { useUserStore } from '@/stores/user'
import { applicationStatusLabels, findActivity, joinedCount } from '@/services/applications'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const user = useUserStore()
const store = useApplicationStore()
const filter = ref('pending')
const activity = computed(() => findActivity(route.params.id))
const authorized = computed(() => activity.value?.organizer.id === user.currentUser?.id)
const records = computed(() =>
  store.received.filter(
    (item) =>
      item.activityId === route.params.id &&
      (filter.value === 'all' || item.status === filter.value),
  ),
)
const { toast } = useToast()
store.refresh()

function review(id, decision) {
  if (
    !window.confirm(decision === 'approved' ? '确认通过申请并占用一个名额？' : '确认拒绝这条申请？')
  )
    return
  try {
    store.review(id, decision)
    toast('审核结果已保存', 'success')
  } catch (error) {
    toast(error.message, 'error')
  }
}
</script>

<template>
  <div class="page">
    <div class="container application-page">
      <h1>申请审核</h1>
      <p v-if="!activity">活动不存在。</p>
      <p v-else-if="!authorized">只有该活动的发起者可以查看和审核申请。</p>
      <template v-else>
        <h2>{{ activity.title }}</h2>
        <p>
          已加入 {{ joinedCount(activity) }} / {{ activity.capacity }} 人，剩余
          {{ Math.max(0, activity.capacity - joinedCount(activity)) }} 个名额。待审核申请不占名额。
        </p>
        <RouterLink class="btn btn--ghost" :to="`/activities/${activity.id}`">返回活动</RouterLink>
        <label class="application-filter"
          >申请状态
          <select v-model="filter" class="input">
            <option value="all">全部</option>
            <option
              v-for="(label, status) in applicationStatusLabels"
              :key="status"
              :value="status"
            >
              {{ label }}
            </option>
          </select>
        </label>
        <p v-if="!records.length">暂无符合条件的申请。</p>
        <article v-for="item in records" :key="item.id" class="application-record">
          <h3>{{ item.applicantName }}</h3>
          <p>
            {{ applicationStatusLabels[item.status] }} ·
            {{ new Date(item.createdAt).toLocaleString('zh-CN') }}
          </p>
          <p>{{ item.note || '未填写申请说明' }}</p>
          <p v-if="item.reviewedAt">
            审核时间：{{ new Date(item.reviewedAt).toLocaleString('zh-CN') }}
          </p>
          <div v-if="item.status === 'pending'" class="application-actions">
            <button class="btn btn--primary" @click="review(item.id, 'approved')">通过</button>
            <button class="btn btn--ghost" @click="review(item.id, 'rejected')">拒绝</button>
          </div>
        </article>
      </template>
    </div>
  </div>
</template>
