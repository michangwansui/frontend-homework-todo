<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthPanel from '@/components/common/AuthPanel.vue'
import { useUserStore } from '@/stores/user'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const { toast } = useToast()

const COLLEGES = [
  '计算机学院',
  '统计与数据科学学院',
  '商学院',
  '经济学院',
  '化学学院',
  '物理科学学院',
  '外国语学院',
  '文学院',
  '历史学院',
  '材料科学与工程学院',
  '环境科学与工程学院',
  '其他学院',
]

const form = reactive({
  name: '',
  studentId: '',
  college: '',
  phone: '',
  password: '',
  confirm: '',
  agree: false,
})
const errors = reactive({
  name: '',
  studentId: '',
  college: '',
  phone: '',
  password: '',
  confirm: '',
  agree: '',
})
const loading = ref(false)

function validate() {
  errors.name = /^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$/.test(form.name.trim())
    ? ''
    : '昵称 2-12 位，支持中英文与数字'
  errors.studentId = /^\d{6,12}$/.test(form.studentId) ? '' : '请输入 6-12 位学号'
  errors.college = form.college ? '' : '请选择所在学院'
  errors.phone = /^1[3-9]\d{9}$/.test(form.phone) ? '' : '请输入有效的手机号'
  errors.password = form.password.length >= 6 ? '' : '密码至少 6 位'
  errors.confirm = form.confirm === form.password && form.confirm ? '' : '两次输入的密码不一致'
  errors.agree = form.agree ? '' : '请先阅读并同意用户协议'
  return Object.values(errors).every((v) => !v)
}

async function submit() {
  if (!validate()) return
  loading.value = true
  try {
    await user.register({ ...form, name: form.name.trim() })
    toast('注册成功，已经开始为你找同路的人', 'success')
    const redirect = String(route.query.redirect || '/')
    router.replace(redirect.startsWith('/') ? redirect : '/')
  } catch (e) {
    errors.name = e.message || '注册失败，请稍后重试'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthPanel title="注册" subtitle="注册后可以申请活动和收藏">
    <form class="form" novalidate @submit.prevent="submit">
      <div class="grid-2">
        <label class="field">
          <span class="field-label">昵称</span>
          <input
            v-model="form.name"
            class="input"
            :class="{ 'input--error': errors.name }"
            placeholder="大家怎么称呼你"
            @input="errors.name = ''"
          />
          <span v-if="errors.name" class="field-error">{{ errors.name }}</span>
        </label>

        <label class="field">
          <span class="field-label">学号</span>
          <input
            v-model="form.studentId"
            class="input"
            :class="{ 'input--error': errors.studentId }"
            inputmode="numeric"
            placeholder="用于校内身份校验"
            @input="errors.studentId = ''"
          />
          <span v-if="errors.studentId" class="field-error">{{ errors.studentId }}</span>
        </label>
      </div>

      <label class="field">
        <span class="field-label">学院</span>
        <select
          v-model="form.college"
          class="input select"
          :class="{ 'input--error': errors.college }"
        >
          <option value="" disabled>请选择所在学院</option>
          <option v-for="c in COLLEGES" :key="c" :value="c">{{ c }}</option>
        </select>
        <span v-if="errors.college" class="field-error">{{ errors.college }}</span>
      </label>

      <label class="field">
        <span class="field-label">手机号</span>
        <input
          v-model="form.phone"
          class="input"
          :class="{ 'input--error': errors.phone }"
          inputmode="tel"
          placeholder="接收审核结果通知"
          @input="errors.phone = ''"
        />
        <span v-if="errors.phone" class="field-error">{{ errors.phone }}</span>
      </label>

      <div class="grid-2">
        <label class="field">
          <span class="field-label">密码</span>
          <input
            v-model="form.password"
            class="input"
            :class="{ 'input--error': errors.password }"
            type="password"
            autocomplete="new-password"
            placeholder="不少于 6 位"
            @input="errors.password = ''"
          />
          <span v-if="errors.password" class="field-error">{{ errors.password }}</span>
        </label>

        <label class="field">
          <span class="field-label">确认密码</span>
          <input
            v-model="form.confirm"
            class="input"
            :class="{ 'input--error': errors.confirm }"
            type="password"
            autocomplete="new-password"
            placeholder="再输入一次"
            @input="errors.confirm = ''"
          />
          <span v-if="errors.confirm" class="field-error">{{ errors.confirm }}</span>
        </label>
      </div>

      <label class="agree">
        <input v-model="form.agree" type="checkbox" @change="errors.agree = ''" />
        <span> 我已阅读并同意《用户协议》与《隐私说明》，承诺发布的活动信息真实有效 </span>
      </label>
      <span v-if="errors.agree" class="field-error">{{ errors.agree }}</span>

      <button class="btn btn--primary btn--lg btn--block" type="submit" :disabled="loading">
        {{ loading ? '注册中…' : '创建账号' }}
      </button>

      <p class="hint">演示环境不会真实发送短信，账号信息仅保存在本机浏览器。</p>
    </form>

    <template #footer>
      已有账号？<RouterLink :to="{ name: 'login', query: route.query }">直接登录</RouterLink>
    </template>
  </AuthPanel>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  margin-top: var(--sp-5);
}
.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-3);
}
.select {
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24'%3E%3Cpath d='M6 9l6 6 6-6' fill='none' stroke='%238a93a5' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 14px center;
  padding-right: 40px;
}
.select:invalid {
  color: var(--ink-400);
}
.agree {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: var(--fs-12);
  line-height: 1.7;
  color: var(--ink-500);
  cursor: pointer;
}
.agree input {
  margin-top: 3px;
  accent-color: var(--brand-600);
}
.hint {
  font-size: var(--fs-11);
  color: var(--ink-400);
}
@media (max-width: 560px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }
}
</style>
