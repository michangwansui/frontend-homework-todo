<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const canvasRef = ref(null)
const stageRef = ref(null)
const shown = ref(false)
const reduced = ref(false)

let raf = 0
let t0 = 0
let parts = []
let ambient = []
let dims = { w: 0, h: 0, dpr: 1 }
let glyphBox = { x: 0, y: 0, w: 0, h: 0 }
let pointer = { x: 0, y: 0 }

const FORM_START = 950
const FORM_DUR = 2200
const REVEAL_AT = FORM_START + FORM_DUR + 400

const COLOR = '#6B4E9B'
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const clamp01 = (v) => Math.min(1, Math.max(0, v))

/** 量 DOM 里标题的位置，再把字栅格化成 3px 网点，粒子落点和真实排版完全对齐 */
function collectTargets(stageRect) {
  const wm = document.querySelector('.wordmark').getBoundingClientRect()
  const targets = []

  const box = {
    x: wm.left - stageRect.left,
    y: wm.top - stageRect.top,
    w: wm.width,
    h: wm.height,
  }
  glyphBox = box

  const off = document.createElement('canvas')
  off.width = Math.ceil(box.w)
  off.height = Math.ceil(box.h)
  const o = off.getContext('2d')
  const size = box.h
  o.font = `700 ${size}px "KaiTi", "STKaiti", "PingFang SC", serif`
  o.textAlign = 'center'
  o.textBaseline = 'middle'
  o.fillStyle = '#000'
  ;['同', '路'].forEach((ch, i) => {
    o.fillText(ch, box.w / 2 + (i - 0.5) * size * 1.1, box.h / 2)
  })

  const img = o.getImageData(0, 0, off.width, off.height).data
  const step = 3
  const half = step / 2
  for (let y = 0; y < box.h; y += step) {
    for (let x = 0; x < box.w; x += step) {
      if (img[(y * off.width + x) * 4 + 3] > 100) {
        targets.push({ x: box.x + x + half, y: box.y + y + half })
      }
    }
  }
  return targets
}

function build() {
  const canvas = canvasRef.value
  const stage = stageRef.value
  if (!canvas || !stage) return
  const rect = stage.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  dims = { w: rect.width, h: rect.height, dpr }
  canvas.width = Math.round(rect.width * dpr)
  canvas.height = Math.round(rect.height * dpr)
  canvas.style.width = `${rect.width}px`
  canvas.style.height = `${rect.height}px`
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const targets = collectTargets(rect)
  const cx = rect.width / 2
  const cy = rect.height / 2
  const maxR = Math.hypot(rect.width, rect.height) * 0.5

  parts = targets.map((t) => {
    const tx = t.x - cx
    const ty = t.y - cy
    return {
      // 起点极坐标：半径按 sqrt 取，面积上均匀，中心也有粒子
      angle: Math.random() * Math.PI * 2,
      radius: maxR * Math.sqrt(Math.random()) * 1.15,
      spin: 0.5 + Math.random() * 0.9,
      // 落点极坐标，逐帧不用再算
      ta: Math.atan2(ty, tx),
      tr: Math.hypot(tx, ty),
      // 从左往右依次落位，像字被一笔一笔写出来
      delay: clamp01((t.x - glyphBox.x) / Math.max(1, glyphBox.w)) * 260 + Math.random() * 90,
      phase: Math.random() * Math.PI * 2,
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      seen: false,
    }
  })

  ambient = Array.from({ length: 220 }, () => ({
    x: Math.random() * rect.width,
    y: Math.random() * rect.height,
    r: 0.8 + Math.random() * 1.2,
    a: 0.12 + Math.random() * 0.22,
    vy: 0.05 + Math.random() * 0.12,
    sway: Math.random() * Math.PI * 2,
  }))

  t0 = 0
}

function draw(now) {
  const canvas = canvasRef.value
  const ctx = canvas?.getContext('2d')
  if (!ctx) return
  if (!t0) t0 = now
  const t = now - t0

  ctx.clearRect(0, 0, dims.w, dims.h)
  ctx.globalAlpha = 1

  const intro = clamp01(t / 420)
  const formed = clamp01((t - REVEAL_AT + 150) / 900)
  const ox = pointer.x * 12 * formed
  const oy = pointer.y * 12 * formed

  // 成字后标题背后一层极淡的墨晕，字才不像浮在纸上
  if (formed > 0) {
    const gx = glyphBox.x + glyphBox.w / 2
    const gy = glyphBox.y + glyphBox.h / 2
    const R = glyphBox.w * 0.62
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, R)
    g.addColorStop(0, `rgba(107, 78, 155, ${0.15 * formed})`)
    g.addColorStop(0.5, `rgba(107, 78, 155, ${0.06 * formed})`)
    g.addColorStop(1, 'rgba(107, 78, 155, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(gx, gy, R, 0, Math.PI * 2)
    ctx.fill()
  }

  // 背景尘埃：缓慢上浮，落在纸面上的浮尘
  const dustFade = clamp01(1 - t / (REVEAL_AT + 260)) * intro
  if (dustFade > 0) {
    ctx.fillStyle = '#8B6BC4'
    for (const d of ambient) {
      d.y -= d.vy
      if (d.y < 0) d.y = dims.h
      const sway = Math.sin(now / 2600 + d.sway) * 10
      ctx.globalAlpha = d.a * dustFade
      ctx.beginPath()
      ctx.arc(d.x + sway, d.y, d.r, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // 一层拖影：飞行中的粒子补一个上一帧的淡影，运动才连续
  ctx.fillStyle = COLOR
  for (const p of parts) {
    const k = clamp01((t - FORM_START - p.delay) / FORM_DUR)
    if (k <= 0 || k >= 1 || !p.seen) continue
    ctx.globalAlpha = 0.2 * intro * (1 - k * 0.4)
    ctx.beginPath()
    ctx.arc(p.px, p.py, 1.55 * 1.25, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const p of parts) {
    p.px = p.x
    p.py = p.y
    p.seen = true

    const k = clamp01((t - FORM_START - p.delay) / FORM_DUR)
    const e = easeInOut(k)

    // 涡旋角速度按指数衰减，不会在某个时刻突然停住
    const swirl = p.spin * 1.7 * (1 - Math.exp(-t / 950))
    const startAngle = p.angle + swirl + p.spin * 1.05 * (1 - e)

    const angle = startAngle + (p.ta - startAngle) * e
    const radius = p.radius + (p.tr - p.radius) * e

    p.x = dims.w / 2 + Math.cos(angle) * radius + ox
    p.y = dims.h / 2 + Math.sin(angle) * radius * 0.92 + oy

    // 落位后只做极轻的亮度呼吸，位置不再动
    const shimmer = e >= 1 ? 0.94 + Math.sin(now / 1600 + p.phase) * 0.06 : 1
    let alpha = (0.32 + 0.68 * e) * shimmer * intro
    let r = 1.55

    // 落位瞬间轻轻亮一下、胀一点，再收回去
    const landAge = t - (FORM_START + p.delay + FORM_DUR)
    if (landAge >= 0 && landAge < 230) {
      const f = 1 - landAge / 230
      alpha = Math.min(1, alpha + 0.42 * f)
      r *= 1 + 0.34 * f
    }

    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  if (t > REVEAL_AT && !shown.value) shown.value = true

  raf = requestAnimationFrame(draw)
}

function enter() {
  router.push({ name: 'home' })
}

function onPointer(e) {
  pointer.x = e.clientX / window.innerWidth - 0.5
  pointer.y = e.clientY / window.innerHeight - 0.5
}

onMounted(() => {
  reduced.value = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  window.addEventListener('resize', build)
  window.addEventListener('pointermove', onPointer)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') enter()
  })

  const start = () => {
    build()
    if (reduced.value) {
      shown.value = true
      return
    }
    raf = requestAnimationFrame(draw)
  }

  // 字体没加载完时量出来的位置会偏，等一下再采样
  if (document.fonts?.ready) document.fonts.ready.then(start)
  else window.setTimeout(start, 60)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('resize', build)
  window.removeEventListener('pointermove', onPointer)
})
</script>

<template>
  <main class="entry">
    <div class="bg" aria-hidden="true" />

    <div ref="stageRef" class="stage">
      <canvas ref="canvasRef" class="dots" aria-hidden="true" />

      <div class="content" :class="{ 'content--in': shown }">
        <h1 class="wordmark">同路</h1>
        <p class="latin">CampusLink</p>
        <p class="lede">散在几十个群里的组队信息，在这里聚成一个圈子</p>
        <button class="cta" type="button" @click="enter">
          点击进入校园搭子系统
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
            <path
              d="M5 12h13M13 6l6 6-6 6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>

    <div class="topline">
      <span>NANKAI UNIVERSITY</span>
      <span>2026 AUTUMN</span>
    </div>
    <div class="bottom">
      <span>前端开发实训 · 2026 秋</span>
      <span>把散落的人聚起来</span>
    </div>
  </main>
</template>

<style scoped>
.entry {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  background: var(--bg);
}
.bg {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(55% 45% at 68% 24%, rgba(214, 196, 255, 0.32), transparent 70%),
    radial-gradient(45% 40% at 22% 80%, rgba(255, 226, 190, 0.3), transparent 72%),
    linear-gradient(180deg, #fdfbff 0%, #f9f5ef 100%);
}

.stage {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 100vh;
}
.dots {
  position: absolute;
  z-index: 3;
  inset: 0;
  pointer-events: none;
}

.content {
  position: relative;
  z-index: 2;
  text-align: center;
}
.wordmark {
  font-family: var(--font-kai);
  font-size: clamp(64px, 9vw, 132px);
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.06em;
  color: transparent;
  user-select: none;
}
.latin,
.lede {
  opacity: 0;
  transform: translateY(10px);
  transition:
    opacity 0.7s var(--ease),
    transform 0.7s var(--ease);
}
.content--in .latin {
  opacity: 1;
  transform: none;
}
.content--in .lede {
  opacity: 1;
  transform: none;
  transition-delay: 0.1s;
}
.latin {
  margin-top: 8px;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.5em;
  color: var(--brand-600);
}
.lede {
  margin-top: 18px;
  font-size: 13px;
  letter-spacing: 0.04em;
  color: var(--ink-500);
}
.cta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-top: 22px;
  padding: 13px 24px;
  border-radius: var(--r-pill);
  background: var(--brand-600);
  color: #fff;
  font-size: 13.5px;
  letter-spacing: 0.04em;
  box-shadow: var(--shadow-brand);
  opacity: 0;
  transition:
    opacity 0.6s var(--ease),
    transform 0.25s var(--ease),
    background 0.25s var(--ease),
    box-shadow 0.25s var(--ease);
}
.content--in .cta {
  opacity: 1;
  transition-delay: 0.2s;
}
.cta:hover {
  transform: translateY(-2px);
  background: var(--brand-500);
  box-shadow: var(--shadow-md);
}
.cta svg {
  transition: transform 0.2s var(--ease);
}
.cta:hover svg {
  transform: translateX(3px);
}

.topline,
.bottom {
  position: absolute;
  z-index: 3;
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.28em;
  color: var(--ink-300);
}
.topline {
  top: 26px;
  right: 30px;
  left: 30px;
}
.bottom {
  right: 30px;
  bottom: 24px;
  left: 30px;
}

@media (max-width: 720px) {
  .bottom span:last-child,
  .topline span:last-child {
    display: none;
  }
  .lede {
    font-size: 12px;
  }
}
</style>
