<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
})

const POINTS = [
  '按类型、时间、校区筛选活动',
  '在详情页申请加入，等发起者审核',
  '收藏活动，随时回来看报名进度',
]
</script>

<template>
  <div class="auth">
    <div class="auth-card">
      <!-- 左侧品牌区 -->
      <aside class="brand-panel">
        <RouterLink class="brand" :to="{ name: 'home' }">
          <span class="brand-mark">同</span>
          <span class="brand-name">同路 <small>CampusLink</small></span>
        </RouterLink>

        <div class="brand-copy">
          <h2>校园活动<br />都在这里</h2>
          <p>按类型、校区、时间找活动，申请、审核和收藏进度也在这里看。</p>
        </div>

        <ul class="brand-points">
          <li v-for="p in POINTS" :key="p">
            {{ p }}
          </li>
        </ul>

        <p class="brand-note">南开大学 · 2026 秋季学期 前端开发实训</p>
      </aside>

      <!-- 右侧表单区 -->
      <section class="form-panel">
        <header class="form-head">
          <h1>{{ title }}</h1>
          <p v-if="subtitle">{{ subtitle }}</p>
        </header>

        <slot />

        <footer v-if="$slots.footer" class="form-foot">
          <slot name="footer" />
        </footer>
      </section>
    </div>
  </div>
</template>

<style scoped>
.auth {
  padding: var(--sp-10) 0 var(--sp-16);
}
.auth-card {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
  background: var(--surface);
  border: none;
  border-radius: 22px;
  box-shadow: var(--shadow-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}
.brand-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: var(--sp-8);
  color: #fff;
  background: var(--brand-700);
  overflow: hidden;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  position: relative;
}
.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.28);
  font-weight: 700;
}
.brand-name {
  font-size: var(--fs-15);
  font-weight: 600;
}
.brand-name small {
  font-size: var(--fs-11);
  letter-spacing: 0.08em;
  opacity: 0.7;
  margin-left: 4px;
}
.brand-copy {
  position: relative;
  margin-top: var(--sp-10);
}
.brand-copy h2 {
  font-size: 30px;
  line-height: 1.35;
  letter-spacing: -0.01em;
  font-weight: 700;
}
.brand-copy p {
  margin-top: var(--sp-3);
  font-size: var(--fs-13);
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.72);
  max-width: 300px;
}
.brand-points {
  position: relative;
  margin-top: var(--sp-6);
  display: grid;
  gap: var(--sp-3);
}
.brand-points li {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: var(--fs-13);
  color: rgba(255, 255, 255, 0.86);
}
.brand-points li::before {
  content: '';
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.55);
  flex: none;
}
.brand-note {
  margin-top: auto;
  padding-top: var(--sp-8);
  font-size: var(--fs-11);
  color: rgba(255, 255, 255, 0.42);
  letter-spacing: 0.02em;
}
.form-panel {
  padding: var(--sp-10) var(--sp-8);
}
.form-head h1 {
  font-size: var(--fs-28);
  letter-spacing: -0.02em;
  font-weight: 800;
  color: var(--ink-900);
}
.form-head p {
  margin-top: 6px;
  font-size: var(--fs-13);
  color: var(--ink-400);
}
.form-foot {
  margin-top: var(--sp-5);
  padding-top: var(--sp-4);
  border-top: 1px solid var(--line);
  font-size: var(--fs-13);
  color: var(--ink-500);
  text-align: center;
}
.form-foot :deep(a) {
  color: var(--brand-600);
  font-weight: 600;
}
@media (max-width: 860px) {
  .auth-card {
    grid-template-columns: minmax(0, 1fr);
    max-width: 520px;
  }
  .brand-panel {
    display: none;
  }
  .form-panel {
    padding: var(--sp-6);
  }
}

/* ---------- 贴纸风：紫色面板加点阵、标志转一点 ---------- */
.brand-panel {
  background-color: var(--brand-700);
  background-image: radial-gradient(rgba(255, 255, 255, 0.13) 1.2px, transparent 1.3px);
  background-size: 20px 20px;
}
</style>
