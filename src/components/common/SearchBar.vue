<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '搜活动、搜搭子、搜主办方……' },
  size: { type: String, default: 'md' },
  debounce: { type: Number, default: 350 },
})

const emit = defineEmits(['update:modelValue', 'search'])
const text = ref(props.modelValue)
let timer = null

watch(
  () => props.modelValue,
  (v) => {
    if (v !== text.value) text.value = v
  },
)

function onInput(e) {
  text.value = e.target.value
  emit('update:modelValue', text.value)
  clearTimeout(timer)
  timer = setTimeout(() => emit('search', text.value.trim()), props.debounce)
}

function submit() {
  clearTimeout(timer)
  emit('search', text.value.trim())
}

function clear() {
  text.value = ''
  emit('update:modelValue', '')
  emit('search', '')
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <form class="search" :class="`search--${size}`" role="search" @submit.prevent="submit">
    <svg class="search-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8" />
      <path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
    </svg>

    <input
      class="search-input"
      type="search"
      :value="text"
      :placeholder="placeholder"
      aria-label="搜索活动"
      @input="onInput"
      @keydown.enter.prevent="submit"
    />

    <button v-if="text" class="search-clear" type="button" aria-label="清空搜索" @click="clear">
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
        <path
          d="M6 6l12 12M18 6L6 18"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
        />
      </svg>
    </button>

    <button class="search-btn" type="submit">搜索</button>
  </form>
</template>

<style scoped>
.search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 48px;
  padding: 0 5px 0 16px;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--r-pill);
  box-shadow: var(--shadow-xs);
  transition:
    border-color 0.18s var(--ease),
    box-shadow 0.18s var(--ease);
}
.search:focus-within {
  border-color: var(--brand-500);
  box-shadow: 0 0 0 4px var(--brand-50);
}
.search--lg {
  height: 58px;
  padding-left: 20px;
}
.search-icon {
  flex: none;
  color: var(--ink-400);
}
.search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none;
  background: none;
  font-size: var(--fs-14);
  outline: none;
}
.search--lg .search-input {
  font-size: var(--fs-15);
}
.search-input::placeholder {
  color: var(--ink-400);
}
.search-input::-webkit-search-cancel-button {
  display: none;
}
.search-clear {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: 50%;
  color: var(--ink-400);
  background: var(--surface-2);
}
.search-clear:hover {
  color: var(--ink-700);
  background: var(--line);
}
.search-btn {
  flex: none;
  height: calc(100% - 10px);
  padding: 0 22px;
  border-radius: var(--r-pill);
  background: var(--brand-600);
  color: #fff;
  font-size: var(--fs-14);
  font-weight: 600;
  transition: background 0.18s var(--ease);
}
.search-btn:hover {
  background: var(--brand-700);
}
.search--lg .search-btn {
  padding: 0 30px;
}
@media (max-width: 560px) {
  .search-btn {
    padding: 0 16px;
  }
}
</style>
