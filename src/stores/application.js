import { computed } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from './user.js'
import {
  applicationRecords,
  submitApplication,
  cancelApplication,
  reviewApplication,
  refreshApplications,
  findActivity,
} from '../services/applications.js'

export const useApplicationStore = defineStore('application', () => {
  const user = useUserStore()
  const mine = computed(() =>
    applicationRecords.value.filter((item) => item.applicantId === user.currentUser?.id),
  )
  const received = computed(() =>
    applicationRecords.value.filter(
      (item) => findActivity(item.activityId)?.organizer.id === user.currentUser?.id,
    ),
  )
  const applicationOf = (activityId) =>
    mine.value.find(
      (item) => item.activityId === activityId && ['pending', 'approved'].includes(item.status),
    ) ||
    mine.value.find((item) => item.activityId === activityId) ||
    null

  return {
    mine,
    received,
    applicationOf,
    refresh: refreshApplications,
    submit: (activityId, note) => submitApplication(user.currentUser, activityId, note),
    cancel: (id) => cancelApplication(user.currentUser, id),
    review: (id, decision) => reviewApplication(user.currentUser, id, decision),
  }
})
