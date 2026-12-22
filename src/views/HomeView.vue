<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import SearchBar from '@/components/common/SearchBar.vue'
import ActivityCard from '@/components/activity/ActivityCard.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import ErrorState from '@/components/common/ErrorState.vue'
import { CATEGORIES } from '@/mock/activities'
import { fetchFacets, fetchHomeData } from '@/api/activity'
import { countdown } from '@/utils/format'
import { useTint } from '@/utils/tint'

const router = useRouter()
const tintOf = useTint()

const keyword = ref('')
const counts = ref({})
const state = reactive({
  loading: true,
  error: '',
  recommend: [],
  closing: [],
  stats: { activities: 0, joined: 0, campuses: 0 },
})

const HOT_WORDS = ['数学建模', '考研搭子', '羽毛球', '志愿', '保研', '骑行']

async function load() {
  state.loading = true
  state.error = ''
  try {
    const [data, facets] = await Promise.all([fetchHomeData(), fetchFacets()])
    state.recommend = data.recommend
    state.closing = data.closing
    state.stats = data.stats
    counts.value = facets.counts
  } catch (e) {
    state.error = e.message || '加载失败'
  } finally {
    state.loading = false
  }
}

const emojiOf = (id) => CATEGORIES.find((c) => c.id === id)?.emoji || ''
const countdownText = (deadline) => countdown(deadline).text

function goPlaza(extra = {}) {
  router.push({ name: 'activities', query: extra })
}

function search(value) {
  goPlaza(value ? { kw: value } : {})
}

onMounted(load)
</script>

<template>
  <div class="home">
    <section class="home-hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <h1 class="hero-title">找活动，<span class="hl">也找搭子</span></h1>

          <p class="hero-sub">
            南开园里的竞赛、学习、球局和志愿活动。按类型、校区和时间筛选，看到合适的直接报名。
          </p>

          <div class="hero-search">
            <SearchBar
              v-model="keyword"
              size="lg"
              placeholder="想找什么？试试「数学建模」「羽毛球」"
              @search="search"
            />
          </div>

          <div class="hero-hot">
            <span class="hot-label">热门</span>
            <button
              v-for="w in HOT_WORDS"
              :key="w"
              class="hot-word"
              type="button"
              @click="goPlaza({ kw: w })"
            >
              {{ w }}
            </button>
          </div>

          <dl v-if="!state.loading" class="hero-stats">
            <div>
              <dt>{{ state.stats.activities }}</dt>
              <dd>个活动</dd>
            </div>
            <div>
              <dt>{{ state.stats.joined }}</dt>
              <dd>人已报名</dd>
            </div>
            <div>
              <dt>{{ state.stats.campuses }}</dt>
              <dd>个校区</dd>
            </div>
          </dl>
        </div>

        <div v-if="state.recommend.length" class="hero-visual" aria-hidden="true">
          <div class="visual-main">
            <ActivityCard :activity="state.recommend[0]" compact cover />
          </div>
        </div>
      </div>
    </section>

    <section class="container section">
      <div class="section-head">
        <div>
          <h2 class="section-title">按类型找</h2>
        </div>
        <RouterLink class="more" :to="{ name: 'activities' }">全部活动 ›</RouterLink>
      </div>

      <div class="cats">
        <button
          v-for="c in CATEGORIES"
          :key="c.id"
          class="cat"
          type="button"
          :style="{ background: tintOf(c.from) }"
          @click="goPlaza({ cat: c.id })"
        >
          <span class="cat-icon" :style="{ background: tintOf(c.to) }">{{ c.emoji }}</span>
          <span class="cat-text">
            <strong>{{ c.label }}</strong>
            <small>{{ counts[c.id] || 0 }} 个活动</small>
          </span>
          <span class="cat-arrow">›</span>
        </button>
      </div>
    </section>

    <section class="container section">
      <div class="section-head">
        <div>
          <h2 class="section-title">推荐活动</h2>
        </div>
        <RouterLink class="more" :to="{ name: 'activities', query: { sort: 'recommend' } }">
          更多推荐 ›
        </RouterLink>
      </div>

      <ErrorState v-if="state.error" :message="state.error" @retry="load" />
      <ListSkeleton v-else-if="state.loading" :count="6" />
      <div v-else class="grid-cards">
        <ActivityCard v-for="a in state.recommend" :key="a.id" :activity="a" />
      </div>
    </section>

    <section v-if="!state.loading && !state.error" class="container section">
      <div class="section-head">
        <div>
          <h2 class="section-title">即将截止</h2>
        </div>
        <RouterLink class="more" :to="{ name: 'activities', query: { sort: 'deadline' } }">
          按截止时间看 ›
        </RouterLink>
      </div>

      <div class="closing">
        <RouterLink
          v-for="a in state.closing"
          :key="a.id"
          class="closing-item"
          :to="{ name: 'activity-detail', params: { id: a.id } }"
        >
          <span class="closing-emoji">{{ emojiOf(a.category) }}</span>
          <span class="closing-text">
            <strong>{{ a.title }}</strong>
            <small>{{ a.venue }} · 已报名 {{ a.joined }}/{{ a.capacity }}</small>
          </span>
          <span class="closing-time">{{ countdownText(a.deadline) }}</span>
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home-hero {
  position: relative;
  padding: 52px 0 44px;
  background: var(--surface);
  border-bottom: 1px solid var(--line);
  overflow: hidden;
}
.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 48px;
  align-items: center;
}
.hero-title {
  font-family: var(--font-display);
  font-size: 42px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--ink-900);
}
.hero-sub {
  margin-top: 14px;
  max-width: 480px;
  font-size: var(--fs-14);
  line-height: 1.85;
  color: var(--ink-500);
}
.hero-search {
  max-width: 520px;
  margin-top: var(--sp-6);
}
.hero-hot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 12px;
  font-size: var(--fs-12);
}
.hot-label {
  color: var(--ink-400);
}
.hot-word {
  color: var(--ink-500);
  padding: 0;
}
.hot-word:hover {
  color: var(--brand-600);
  text-decoration: underline;
  text-underline-offset: 4px;
}
.hero-stats {
  display: flex;
  gap: 40px;
  margin-top: 26px;
  padding-top: 22px;
  border-top: 1px solid var(--line);
  max-width: 520px;
}
.hero-stats dt {
  font-family: var(--font-mono);
  font-size: 26px;
  font-weight: 600;
  color: var(--ink-900);
  letter-spacing: -0.02em;
}
.hero-stats dd {
  margin: 2px 0 0;
  font-size: var(--fs-12);
  color: var(--ink-400);
}

/* 右侧：单张主推卡 */
.hero-visual {
  position: relative;
  padding: 6px 0;
}
.visual-main {
  border-radius: var(--r-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  background: var(--surface);
}

/* 分类 */
.cats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.cat {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  text-align: left;
  transition: all 0.16s var(--ease);
}
.cat:hover {
  border-color: var(--brand-300);
  transform: translateY(-2px);
  box-shadow: var(--shadow-sm);
}
.cat-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  font-size: 17px;
  flex: none;
}
.cat-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}
.cat-text strong {
  font-size: var(--fs-13);
  font-weight: 600;
  color: var(--ink-800);
}
.cat-text small {
  font-size: var(--fs-11);
  color: var(--ink-400);
}
.cat-arrow {
  color: var(--ink-300);
  font-size: 16px;
}

.more {
  font-size: var(--fs-13);
  color: var(--ink-400);
}
.more:hover {
  color: var(--brand-600);
}

.closing {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.closing-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-md);
}
.closing-item:hover {
  border-color: var(--brand-300);
}
.closing-emoji {
  font-size: 18px;
}
.closing-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}
.closing-text strong {
  font-size: var(--fs-13);
  font-weight: 500;
  color: var(--ink-800);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.closing-text small {
  font-size: var(--fs-11);
  color: var(--ink-400);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.closing-time {
  flex: none;
  font-size: var(--fs-11);
  color: var(--accent-600);
  font-family: var(--font-mono);
}

@media (max-width: 1024px) {
  .hero-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 28px;
  }
  .hero-visual {
    display: none;
  }
  .cats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 720px) {
  .home-hero {
    padding: 32px 0;
  }
  .hero-title {
    font-size: 32px;
  }
  .hero-stats {
    gap: 24px;
    margin-top: 20px;
  }
  .hero-stats dt {
    font-size: 22px;
  }
  .closing {
    grid-template-columns: 1fr;
  }
}

/* ---------- 活泼化：荧光笔标题、贴纸热门词、彩色分类块 ---------- */
.hl {
  display: inline-block;
  padding: 0 8px;
  margin: 0 -3px;
  background: linear-gradient(180deg, transparent 52%, var(--marker) 52%);
  border-radius: 8px;
}
.home-hero {
  background: transparent;
  border-bottom: 1px dashed var(--line-strong);
}
.hero-hot {
  gap: 8px;
  margin-top: 14px;
}
.hot-word {
  padding: 3px 12px;
  border-radius: var(--r-pill);
  background: var(--surface);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-xs);
  transition:
    transform 0.18s var(--ease),
    background 0.18s var(--ease),
    color 0.18s var(--ease);
}
.hot-word:hover {
  background: var(--brand-50);
  color: var(--brand-700);
  transform: translateY(-1px);
  text-decoration: none;
}
.hero-stats dt {
  font-size: 30px;
}
.hero-stats div:nth-child(1) dt {
  color: var(--brand-600);
}
.hero-stats div:nth-child(2) dt {
  color: var(--accent-600);
}
.hero-stats div:nth-child(3) dt {
  color: var(--ok-500);
}
.cat {
  border: 1px solid transparent;
  box-shadow: var(--shadow-xs);
}
.cat:hover {
  border-color: transparent;
  transform: translateY(-3px);
  box-shadow: var(--shadow-sm);
}
.cat-icon {
  background: rgba(255, 255, 255, 0.72);
  transition: transform 0.2s var(--ease);
}
.cat:hover .cat-icon {
  transform: scale(1.08);
}
.more {
  color: var(--brand-600);
  font-weight: 500;
}
</style>
