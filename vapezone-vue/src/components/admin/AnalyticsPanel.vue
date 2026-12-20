<template>
  <div class="analytics">

    <!-- ══════════ ПАНЕЛЬ УПРАВЛЕНИЯ ══════════ -->
    <div class="an-toolbar">
      <div class="an-toolbar__title">
        <h2>Аналитика</h2>
        <span class="an-updated" v-if="updatedLabel">
          <span class="an-pulse"></span> Обновлено {{ updatedLabel }}
        </span>
      </div>

      <div class="an-controls">
        <label class="an-field">
          <span>Период</span>
          <select v-model.number="days" :disabled="loading">
            <option :value="7">7 дней</option>
            <option :value="14">14 дней</option>
            <option :value="30">30 дней</option>
          </select>
        </label>

        <label class="an-field">
          <span>Порог остатка</span>
          <select v-model.number="threshold" :disabled="loading">
            <option :value="5">&lt; 5 шт.</option>
            <option :value="10">&lt; 10 шт.</option>
            <option :value="20">&lt; 20 шт.</option>
          </select>
        </label>

        <label class="an-switch" title="Показывать категории без заявок">
          <input type="checkbox" v-model="showEmptyCategories">
          <span class="an-switch__track"><span class="an-switch__thumb"></span></span>
          <span class="an-switch__label">Пустые категории</span>
        </label>

        <button class="an-btn an-btn--ghost" @click="exportCsv" :disabled="!data">
          ⭳ CSV
        </button>
        <button class="an-btn an-btn--primary" @click="load(false)" :disabled="loading">
          <span class="an-spin" v-if="loading"></span>
          {{ loading ? 'Расчёт…' : '↻ Обновить' }}
        </button>
      </div>
    </div>

    <!-- ══════════ ОШИБКА ══════════ -->
    <div v-if="error" class="an-error">
      <div class="an-error__icon">⚠</div>
      <div>
        <strong>Не удалось загрузить аналитику</strong>
        <p>{{ error }}</p>
      </div>
      <button class="an-btn an-btn--primary" @click="load(false)">Повторить</button>
    </div>

    <!-- ══════════ СКЕЛЕТОН ══════════ -->
    <div v-else-if="loading && !data" class="an-skeleton">
      <div class="sk-row">
        <div class="sk-card" v-for="n in 5" :key="n"></div>
      </div>
      <div class="sk-row sk-row--2">
        <div class="sk-block"></div>
        <div class="sk-block"></div>
      </div>
      <div class="sk-block sk-block--wide"></div>
    </div>

    <template v-else-if="data">

      <!-- ══════════ KPI ══════════ -->
      <div class="kpi-grid">
        <article class="kpi" style="--kpi:#4a9eff">
          <div class="kpi__icon">📨</div>
          <div class="kpi__value">{{ fmtInt(animated.totalRequests) }}</div>
          <div class="kpi__label">Всего заявок</div>
          <div class="kpi__foot">
            <span class="kpi__chip">+{{ data.requests.todayCount }} сегодня</span>
            <span class="kpi__dim">≈ {{ data.requests.avgPerDay }}/день</span>
          </div>
        </article>

        <article class="kpi" style="--kpi:#22d3ee">
          <div class="kpi__icon">🆕</div>
          <div class="kpi__value">{{ fmtInt(animated.newRequests) }}</div>
          <div class="kpi__label">Новых, ждут ответа</div>
          <div class="kpi__foot">
            <span class="kpi__chip kpi__chip--warn" v-if="data.requests.byStatus.new > 0">Требуют внимания</span>
            <span class="kpi__dim" v-else>Всё обработано</span>
          </div>
        </article>

        <article class="kpi" style="--kpi:#ffa94d">
          <div class="kpi__icon">📉</div>
          <div class="kpi__value">{{ fmtInt(animated.lowStock) }}</div>
          <div class="kpi__label">Заканчивается (&lt; {{ threshold }})</div>
          <div class="kpi__foot">
            <span class="kpi__chip kpi__chip--danger" v-if="data.inventory.outOfStockCount > 0">
              {{ data.inventory.outOfStockCount }} на нуле
            </span>
            <span class="kpi__dim" v-else>Нулевых нет</span>
          </div>
        </article>

        <article class="kpi" style="--kpi:#a78bfa">
          <div class="kpi__icon">📦</div>
          <div class="kpi__value">{{ fmtInt(animated.totalItems) }}</div>
          <div class="kpi__label">Позиций в каталоге</div>
          <div class="kpi__foot">
            <span class="kpi__dim">{{ fmtInt(data.inventory.totalUnits) }} шт. на складе</span>
          </div>
        </article>

        <article class="kpi" style="--kpi:#22a559">
          <div class="kpi__icon">💰</div>
          <div class="kpi__value kpi__value--sm">{{ fmtMoney(animated.stockValue) }} ₽</div>
          <div class="kpi__label">Стоимость склада</div>
          <div class="kpi__foot">
            <span class="kpi__chip kpi__chip--ok">{{ data.requests.conversion }}% заявок закрыто</span>
          </div>
        </article>
      </div>

      <!-- ══════════ ЛИДЕР + ЗАКУПКА ══════════ -->
      <div class="highlight-grid">
        <article class="hl hl--leader">
          <div class="hl__badge">🏆 Лидер по заявкам</div>
          <template v-if="topCategory">
            <h3 class="hl__name">{{ topCategory.name }}</h3>
            <div class="hl__metrics">
              <div><b>{{ topCategory.request_count }}</b><span>заявок</span></div>
              <div class="hl__sep"></div>
              <div><b>{{ topCategoryShare }}%</b><span>от всех</span></div>
              <div class="hl__sep"></div>
              <div><b>{{ topCategory.item_count }}</b><span>товаров</span></div>
            </div>
            <div class="hl__bar">
              <span :style="{ width: topCategoryShare + '%' }"></span>
            </div>
          </template>
          <p v-else class="hl__empty">Заявок пока нет — лидер не определён.</p>
        </article>

        <article class="hl hl--restock">
          <div class="hl__badge">🛒 Требуют закупки</div>
          <template v-if="data.inventory.lowStockCount > 0">
            <h3 class="hl__name">{{ data.inventory.lowStockCount }} позиц{{ plural(data.inventory.lowStockCount, 'ия','ии','ий') }}</h3>
            <div class="hl__metrics">
              <div><b>{{ restockUnits }}</b><span>шт. докупить</span></div>
              <div class="hl__sep"></div>
              <div><b>{{ fmtMoney(restockCost) }}</b><span>₽ бюджет</span></div>
            </div>
            <p class="hl__note">Расчёт до {{ threshold }} шт. на позицию</p>
          </template>
          <p v-else class="hl__empty">✅ Все позиции выше порога {{ threshold }} шт.</p>
        </article>
      </div>

      <!-- ══════════ ГРАФИКИ ══════════ -->
      <div class="charts-grid">

        <!-- Донат: статусы -->
        <section class="panel">
          <header class="panel__head">
            <h3>Заявки по статусам</h3>
            <span class="panel__hint">{{ statusTotal }} всего</span>
          </header>

          <div class="donut-wrap">
            <div class="donut">
              <svg viewBox="0 0 200 200" class="donut__svg" role="img" aria-label="Распределение заявок по статусам">
                <circle cx="100" cy="100" r="70" fill="none" stroke="#16222f" stroke-width="22" />
                <g transform="rotate(-90 100 100)">
                  <circle
                    v-for="s in donutSegments"
                    :key="s.key"
                    cx="100" cy="100" r="70"
                    fill="none"
                    :stroke="s.color"
                    :stroke-width="hovered === s.key ? 26 : 22"
                    :stroke-dasharray="s.dash"
                    :stroke-dashoffset="s.offset"
                    stroke-linecap="butt"
                    class="donut__seg"
                    :class="{ 'donut__seg--dim': hovered && hovered !== s.key }"
                    @mouseenter="hovered = s.key"
                    @mouseleave="hovered = null"
                  />
                </g>
              </svg>
              <div class="donut__center">
                <template v-if="hoveredSegment">
                  <span class="donut__num" :style="{ color: hoveredSegment.color }">{{ hoveredSegment.count }}</span>
                  <span class="donut__cap">{{ hoveredSegment.label }}</span>
                  <span class="donut__pct">{{ hoveredSegment.percent }}%</span>
                </template>
                <template v-else>
                  <span class="donut__num">{{ statusTotal }}</span>
                  <span class="donut__cap">заявок</span>
                </template>
              </div>
            </div>

            <ul class="legend">
              <li
                v-for="s in statusList"
                :key="s.key"
                class="legend__item"
                :class="{ 'legend__item--on': hovered === s.key }"
                @mouseenter="hovered = s.key"
                @mouseleave="hovered = null"
              >
                <span class="legend__dot" :style="{ background: s.color }"></span>
                <span class="legend__name">{{ s.label }}</span>
                <span class="legend__val">{{ s.count }}</span>
                <span class="legend__pct">{{ s.percent }}%</span>
              </li>
            </ul>
          </div>
        </section>

        <!-- Бары: категории -->
        <section class="panel">
          <header class="panel__head">
            <h3>Популярность категорий</h3>
            <span class="panel__hint">по числу заявок</span>
          </header>

          <div class="bars" v-if="visibleCategories.length">
            <div
              v-for="(c, i) in visibleCategories"
              :key="c.id_category"
              class="bar"
              :class="{ 'bar--top': i === 0 && c.request_count > 0 }"
            >
              <div class="bar__head">
                <span class="bar__name">
                  <span v-if="i === 0 && c.request_count > 0" class="bar__crown">👑</span>
                  {{ c.name }}
                </span>
                <span class="bar__meta">
                  <b>{{ c.request_count }}</b>
                  <i>{{ c.item_count }} тов.</i>
                </span>
              </div>
              <div class="bar__track">
                <span
                  class="bar__fill"
                  :style="{
                    width: barWidth(c.request_count) + '%',
                    background: `linear-gradient(90deg, ${catColor(i)} 0%, ${catColor(i)}bb 100%)`,
                    boxShadow: `0 0 14px ${catColor(i)}44`
                  }"
                ></span>
              </div>
            </div>
          </div>
          <p v-else class="panel__empty">Нет категорий для отображения.</p>
        </section>
      </div>

      <!-- ══════════ ТРЕНД ══════════ -->
      <section class="panel panel--wide">
        <header class="panel__head">
          <h3>Динамика заявок за {{ days }} {{ plural(days, 'день','дня','дней') }}</h3>
          <span class="panel__hint">
            пик: {{ trendMax }} · всего за период: {{ trendSum }}
          </span>
        </header>

        <div class="trend">
          <svg :viewBox="`0 0 ${TW} ${TH}`" class="trend__svg" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="vzTrendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stop-color="#4a9eff" stop-opacity="0.42" />
                <stop offset="100%" stop-color="#4a9eff" stop-opacity="0.02" />
              </linearGradient>
              <linearGradient id="vzTrendLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%"   stop-color="#22d3ee" />
                <stop offset="55%"  stop-color="#4a9eff" />
                <stop offset="100%" stop-color="#a78bfa" />
              </linearGradient>
            </defs>

            <!-- сетка -->
            <g>
              <template v-for="(g, gi) in trendGrid" :key="'g' + gi">
                <line :x1="PL" :y1="g.y" :x2="TW - PR" :y2="g.y" stroke="#22303f" stroke-width="1" />
                <text :x="PL - 10" :y="g.y + 4" text-anchor="end" class="trend__axis">{{ g.v }}</text>
              </template>
            </g>

            <!-- область + линия -->
            <polygon :points="trendArea" fill="url(#vzTrendFill)" />
            <polyline
              :points="trendLine"
              fill="none"
              stroke="url(#vzTrendLine)"
              stroke-width="2.5"
              stroke-linejoin="round"
              stroke-linecap="round"
            />

            <!-- точки + подписи оси X -->
            <g>
              <template v-for="(p, pi) in trendPoints" :key="'p' + pi">
                <line
                  v-if="hoverPoint === pi"
                  :x1="p.x" :y1="PT" :x2="p.x" :y2="TH - PB"
                  stroke="#4a9eff" stroke-width="1" stroke-dasharray="3 3" opacity="0.6"
                />
                <circle
                  :cx="p.x" :cy="p.y"
                  :r="hoverPoint === pi ? 6 : 3.5"
                  :fill="hoverPoint === pi ? '#ffffff' : '#0f1923'"
                  stroke="#4a9eff" stroke-width="2.5"
                  class="trend__dot"
                />
                <rect
                  :x="p.x - trendHit / 2" :y="PT"
                  :width="trendHit" :height="TH - PT - PB"
                  fill="transparent"
                  @mouseenter="hoverPoint = pi"
                  @mouseleave="hoverPoint = null"
                />
                <text
                  v-if="pi % labelStep === 0 || pi === trendPoints.length - 1"
                  :x="p.x" :y="TH - PB + 20"
                  text-anchor="middle" class="trend__axis"
                >{{ shortDate(p.date) }}</text>
              </template>
            </g>

            <!-- тултип -->
            <g v-if="hoverPoint !== null" :transform="`translate(${tipX}, ${tipY})`">
              <rect x="-52" y="-40" width="104" height="34" rx="8" fill="#0b1420" stroke="#2a3a4e" />
              <text x="0" y="-25" text-anchor="middle" class="trend__tip-v">
                {{ trendPoints[hoverPoint].count }} {{ plural(trendPoints[hoverPoint].count, 'заявка','заявки','заявок') }}
              </text>
              <text x="0" y="-12" text-anchor="middle" class="trend__tip-d">
                {{ fullDate(trendPoints[hoverPoint].date) }}
              </text>
            </g>
          </svg>
        </div>
      </section>

      <!-- ══════════ ТАБЛИЦА: ЗАКАНЧИВАЮЩИЕСЯ ТОВАРЫ ══════════ -->
      <section class="panel panel--wide">
        <header class="panel__head">
          <h3>Заканчивающиеся товары</h3>
          <span class="panel__hint">остаток &lt; {{ threshold }} шт.</span>
        </header>

        <div class="low-scroll" v-if="data.inventory.lowStock.length">
          <table class="low-table">
            <thead>
              <tr>
                <th>Товар</th>
                <th>Категория</th>
                <th class="ta-r">Цена</th>
                <th class="ta-c">Остаток</th>
                <th>Состояние</th>
                <th class="ta-r">Докупить</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="it in data.inventory.lowStock" :key="it.id_item">
                <td class="low-name">{{ it.name }}</td>
                <td class="low-cat">{{ it.category_name }}</td>
                <td class="ta-r">{{ fmtMoney(it.price) }} ₽</td>
                <td class="ta-c">
                  <span class="stock-num" :style="{ color: severity(it.stock_balance).color }">
                    {{ it.stock_balance }}
                  </span>
                </td>
                <td>
                  <span class="sev" :style="{ color: severity(it.stock_balance).color, borderColor: severity(it.stock_balance).color + '55', background: severity(it.stock_balance).color + '18' }">
                    {{ severity(it.stock_balance).label }}
                  </span>
                </td>
                <td class="ta-r low-buy">{{ Math.max(threshold - it.stock_balance, 0) }} шт.</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td colspan="5" class="ta-r low-total-label">Итого бюджет закупки</td>
                <td class="ta-r low-total">{{ fmtMoney(restockCost) }} ₽</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div v-else class="panel__empty panel__empty--ok">
          ✅ Товаров с остатком ниже {{ threshold }} шт. нет — склад в порядке.
        </div>
      </section>

    </template>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'

const props = defineProps({ token: String })
const emit = defineEmits(['show-toast'])

/* ───────── состояние ───────── */
const data = ref(null)
const loading = ref(true)
const error = ref('')
const updatedLabel = ref('')

const days = ref(7)
const threshold = ref(5)
const showEmptyCategories = ref(true)

const hovered = ref(null)
const hoverPoint = ref(null)

/* ───────── палитры ───────── */
const STATUS_META = [
  { key: 'new',         label: 'Новая',      color: '#4a9eff' },
  { key: 'in_progress', label: 'В работе',   color: '#ffa94d' },
  { key: 'accepted',    label: 'Принята',    color: '#22a559' },
  { key: 'rejected',    label: 'Отклонена',  color: '#ff6b6b' },
  { key: 'completed',   label: 'Завершена',  color: '#a78bfa' }
]
const CAT_COLORS = ['#4a9eff', '#a78bfa', '#22d3ee', '#22a559', '#ffa94d', '#f472b6', '#facc15', '#fb7185']
const catColor = i => CAT_COLORS[i % CAT_COLORS.length]

/* ───────── авторизованный запрос ───────── */
const fetchWithAuth = async (url) => {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${props.token}` }
  })
  if (res.status === 401) {
    emit('show-toast', 'Сессия истекла. Войдите заново.', 'error')
    throw new Error('Unauthorized')
  }
  return res
}

/* ───────── загрузка ───────── */
const load = async (silent = true) => {
  if (!silent) loading.value = true
  error.value = ''
  try {
    const res = await fetchWithAuth(`/api/analytics?days=${days.value}&threshold=${threshold.value}`)
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      throw new Error(body.message || `HTTP ${res.status}`)
    }
    data.value = await res.json()
    updatedLabel.value = new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    })
    hoverPoint.value = null
    hovered.value = null
    runCountUp()
  } catch (e) {
    if (e.message !== 'Unauthorized') error.value = e.message || 'Ошибка сети'
  } finally {
    loading.value = false
  }
}

watch([days, threshold], () => load(false))

/* ───────── анимация чисел ───────── */
const animated = reactive({ totalRequests: 0, newRequests: 0, lowStock: 0, totalItems: 0, stockValue: 0 })
let rafId = null

const runCountUp = () => {
  if (!data.value) return
  const target = {
    totalRequests: data.value.requests.total,
    newRequests:   data.value.requests.byStatus.new,
    lowStock:      data.value.inventory.lowStockCount,
    totalItems:    data.value.inventory.totalItems,
    stockValue:    data.value.inventory.stockValue
  }
  if (rafId) cancelAnimationFrame(rafId)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    Object.assign(animated, target); return
  }
  const from = { ...animated }
  const t0 = performance.now()
  const dur = 850
  const tick = now => {
    const t = Math.min(1, (now - t0) / dur)
    const e = 1 - Math.pow(1 - t, 3)
    for (const k in target) animated[k] = from[k] + (target[k] - from[k]) * e
    if (t < 1) rafId = requestAnimationFrame(tick)
    else { Object.assign(animated, target); rafId = null }
  }
  rafId = requestAnimationFrame(tick)
}

/* ───────── производные данные ───────── */
const statusTotal = computed(() =>
  data.value ? STATUS_META.reduce((s, m) => s + (data.value.requests.byStatus[m.key] || 0), 0) : 0
)

const statusList = computed(() => {
  const total = statusTotal.value
  return STATUS_META.map(m => {
    const count = data.value?.requests.byStatus[m.key] || 0
    return { ...m, count, percent: total ? Math.round((count / total) * 100) : 0 }
  })
})

const donutSegments = computed(() => {
  const total = statusTotal.value
  if (!total) return []
  const C = 2 * Math.PI * 70
  let acc = 0
  const out = []
  for (const s of statusList.value) {
    if (s.count <= 0) continue
    const len = (s.count / total) * C
    const gap = Math.min(3, len * 0.18)
    const draw = Math.max(len - gap, 0.6)
    out.push({ ...s, dash: `${draw} ${C - draw}`, offset: -acc })
    acc += len
  }
  return out
})

const hoveredSegment = computed(() =>
  hovered.value ? statusList.value.find(s => s.key === hovered.value) : null
)

const visibleCategories = computed(() => {
  if (!data.value) return []
  const list = data.value.categories
  return showEmptyCategories.value ? list : list.filter(c => c.request_count > 0)
})

const maxCatCount = computed(() =>
  visibleCategories.value.reduce((m, c) => Math.max(m, c.request_count), 0)
)
const barWidth = n => (maxCatCount.value ? Math.max((n / maxCatCount.value) * 100, n > 0 ? 4 : 0) : 0)

const topCategory = computed(() => {
  if (!data.value) return null
  const t = data.value.categories.find(c => c.request_count > 0)
  return t || null
})
const topCategoryShare = computed(() => {
  const total = data.value?.requests.total || 0
  if (!topCategory.value || !total) return 0
  return Math.round((topCategory.value.request_count / total) * 100)
})

const restockUnits = computed(() => {
  if (!data.value) return 0
  return data.value.inventory.lowStock.reduce((s, i) => s + Math.max(threshold.value - i.stock_balance, 0), 0)
})
const restockCost = computed(() => {
  if (!data.value) return 0
  return data.value.inventory.lowStock.reduce(
    (s, i) => s + Math.max(threshold.value - i.stock_balance, 0) * Number(i.price), 0
  )
})

const severity = n => {
  if (n === 0) return { label: 'Нет в наличии', color: '#ff6b6b' }
  if (n <= 2)  return { label: 'Критично',      color: '#fb923c' }
  return { label: 'Заканчивается', color: '#facc15' }
}

/* ───────── геометрия тренда ───────── */
const TW = 760, TH = 230, PL = 46, PR = 18, PT = 18, PB = 34
const IW = TW - PL - PR, IH = TH - PT - PB

const trendPoints = computed(() => {
  const tr = data.value?.requests.trend || []
  const n = tr.length
  if (!n) return []
  const rawMax = tr.reduce((m, p) => Math.max(m, p.count), 0)
  const nice = Math.max(4, Math.ceil(rawMax / 4) * 4)
  const step = n > 1 ? IW / (n - 1) : 0
  return tr.map((p, i) => ({
    ...p,
    x: PL + (n > 1 ? i * step : IW / 2),
    y: PT + IH - (p.count / nice) * IH
  }))
})

const trendNiceMax = computed(() => {
  const tr = data.value?.requests.trend || []
  return Math.max(4, Math.ceil(tr.reduce((m, p) => Math.max(m, p.count), 0) / 4) * 4)
})

const trendGrid = computed(() =>
  [0, 1, 2, 3, 4].map(i => ({
    v: Math.round((trendNiceMax.value / 4) * (4 - i)),
    y: PT + (IH / 4) * i
  }))
)

const trendLine = computed(() => trendPoints.value.map(p => `${p.x},${p.y}`).join(' '))
const trendArea = computed(() => {
  const pts = trendPoints.value
  if (!pts.length) return ''
  return `${pts[0].x},${PT + IH} ${pts.map(p => `${p.x},${p.y}`).join(' ')} ${pts[pts.length - 1].x},${PT + IH}`
})

const trendHit = computed(() => {
  const n = trendPoints.value.length
  return n > 1 ? Math.max(IW / (n - 1), 12) : IW
})
const labelStep = computed(() => Math.max(1, Math.ceil(trendPoints.value.length / 8)))
const trendMax = computed(() => (data.value?.requests.trend || []).reduce((m, p) => Math.max(m, p.count), 0))
const trendSum = computed(() => (data.value?.requests.trend || []).reduce((s, p) => s + p.count, 0))

const tipX = computed(() => {
  if (hoverPoint.value === null) return 0
  return Math.min(Math.max(trendPoints.value[hoverPoint.value].x, PL + 52), TW - PR - 52)
})
const tipY = computed(() => {
  if (hoverPoint.value === null) return 0
  return Math.max(trendPoints.value[hoverPoint.value].y - 6, PT + 44)
})

/* ───────── форматирование ───────── */
const nf = new Intl.NumberFormat('ru-RU')
const fmtInt = v => nf.format(Math.round(v || 0))
const fmtMoney = v => nf.format(Math.round(v || 0))
const plural = (n, a, b, c) => {
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return a
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return b
  return c
}
const shortDate = s => {
  const d = new Date(s + 'T00:00:00')
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
}
const fullDate = s => {
  const d = new Date(s + 'T00:00:00')
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'long' })
}

/* ───────── экспорт CSV ───────── */
const exportCsv = () => {
  if (!data.value) return
  const rows = []
  rows.push(['VAPEZONE — АНАЛИТИКА', new Date().toLocaleString('ru-RU')])
  rows.push(['Период (дней)', days.value, 'Порог остатка', threshold.value])
  rows.push([])
  rows.push(['ПОКАЗАТЕЛЬ', 'ЗНАЧЕНИЕ'])
  rows.push(['Всего заявок', data.value.requests.total])
  rows.push(['Заявок сегодня', data.value.requests.todayCount])
  rows.push(['Среднее в день', data.value.requests.avgPerDay])
  rows.push(['Доля закрытых, %', data.value.requests.conversion])
  rows.push(['Позиций в каталоге', data.value.inventory.totalItems])
  rows.push(['Единиц на складе', data.value.inventory.totalUnits])
  rows.push(['Стоимость склада, ₽', data.value.inventory.stockValue])
  rows.push(['Заканчивается', data.value.inventory.lowStockCount])
  rows.push(['Нет в наличии', data.value.inventory.outOfStockCount])
  rows.push([])
  rows.push(['СТАТУС', 'КОЛИЧЕСТВО'])
  statusList.value.forEach(s => rows.push([s.label, s.count]))
  rows.push([])
  rows.push(['КАТЕГОРИЯ', 'ЗАЯВОК', 'ТОВАРОВ'])
  data.value.categories.forEach(c => rows.push([c.name, c.request_count, c.item_count]))
  rows.push([])
  rows.push(['ДАТА', 'ЗАЯВОК'])
  data.value.requests.trend.forEach(p => rows.push([p.date, p.count]))
  rows.push([])
  rows.push(['ТОВАР', 'КАТЕГОРИЯ', 'ЦЕНА', 'ОСТАТОК', 'ДОКУПИТЬ'])
  data.value.inventory.lowStock.forEach(i =>
    rows.push([i.name, i.category_name, i.price, i.stock_balance, Math.max(threshold.value - i.stock_balance, 0)])
  )

  const csv = rows
    .map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';'))
    .join('\r\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `vapezone-analytics-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  emit('show-toast', 'Отчёт CSV выгружен')
}

/* ───────── жизненный цикл + автообновление ───────── */
let timer = null
const onVisible = () => { if (!document.hidden) load(true) }

onMounted(() => {
  load(false)
  timer = setInterval(() => { if (!document.hidden) load(true) }, 60000)
  document.addEventListener('visibilitychange', onVisible)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
  if (rafId) cancelAnimationFrame(rafId)
  document.removeEventListener('visibilitychange', onVisible)
})
</script>

<style scoped>
.analytics {
  --bg: #0f1923;
  --surface: #1a2634;
  --surface-2: #16222f;
  --line: #2a3a4e;
  --text: #e0e6ed;
  --muted: #8899aa;
  --primary: #4a9eff;
  color: var(--text);
}

/* ══════ ТУЛБАР ══════ */
.an-toolbar {
  display: flex; align-items: flex-end; justify-content: space-between;
  gap: 18px; flex-wrap: wrap; margin-bottom: 22px;
}
.an-toolbar__title h2 { font-size: 22px; color: #fff; margin: 0 0 4px; }
.an-updated {
  display: inline-flex; align-items: center; gap: 7px;
  font-size: 12px; color: var(--muted);
}
.an-pulse {
  width: 7px; height: 7px; border-radius: 50%; background: #22a559;
  box-shadow: 0 0 0 0 rgba(34,165,89,.6); animation: pulse 2.4s infinite;
}
@keyframes pulse {
  0%   { box-shadow: 0 0 0 0 rgba(34,165,89,.55); }
  70%  { box-shadow: 0 0 0 7px rgba(34,165,89,0); }
  100% { box-shadow: 0 0 0 0 rgba(34,165,89,0); }
}

.an-controls { display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
.an-field { display: flex; flex-direction: column; gap: 5px; }
.an-field > span {
  font-size: 10px; font-weight: 700; letter-spacing: .7px;
  text-transform: uppercase; color: var(--muted);
}
.an-field select {
  padding: 9px 12px; border: 1px solid var(--line); border-radius: 8px;
  background: var(--bg); color: var(--text); font: inherit; font-size: 13px;
  cursor: pointer; transition: border-color .2s, box-shadow .2s;
}
.an-field select:hover:not(:disabled) { border-color: var(--primary); }
.an-field select:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(74,158,255,.15); }
.an-field select:disabled { opacity: .55; cursor: wait; }

.an-switch { display: inline-flex; align-items: center; gap: 9px; cursor: pointer; user-select: none; padding-bottom: 8px; }
.an-switch input { position: absolute; opacity: 0; width: 0; height: 0; }
.an-switch__track {
  width: 38px; height: 21px; border-radius: 11px; background: #22303f;
  border: 1px solid var(--line); position: relative; transition: background .22s, border-color .22s;
}
.an-switch__thumb {
  position: absolute; top: 2px; left: 2px; width: 15px; height: 15px;
  border-radius: 50%; background: var(--muted); transition: transform .22s, background .22s;
}
.an-switch input:checked + .an-switch__track { background: rgba(74,158,255,.24); border-color: var(--primary); }
.an-switch input:checked + .an-switch__track .an-switch__thumb { transform: translateX(17px); background: var(--primary); }
.an-switch input:focus-visible + .an-switch__track { box-shadow: 0 0 0 3px rgba(74,158,255,.2); }
.an-switch__label { font-size: 12.5px; color: var(--muted); }

.an-btn {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 10px 16px; border-radius: 8px; border: 1px solid transparent;
  font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap;
  transition: background .2s, border-color .2s, color .2s, transform .12s;
}
.an-btn:active:not(:disabled) { transform: translateY(1px); }
.an-btn:disabled { opacity: .55; cursor: not-allowed; }
.an-btn--primary { background: var(--primary); color: #08131f; }
.an-btn--primary:hover:not(:disabled) { background: #6bb2ff; box-shadow: 0 4px 16px rgba(74,158,255,.3); }
.an-btn--ghost { background: transparent; border-color: var(--line); color: var(--muted); }
.an-btn--ghost:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }

.an-spin {
  width: 12px; height: 12px; border-radius: 50%;
  border: 2px solid rgba(8,19,31,.35); border-top-color: #08131f;
  animation: spin .7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* ══════ ОШИБКА / СКЕЛЕТОН ══════ */
.an-error {
  display: flex; align-items: center; gap: 16px;
  padding: 20px 22px; border-radius: 12px;
  background: rgba(217,72,72,.08); border: 1px solid rgba(217,72,72,.3);
}
.an-error__icon { font-size: 26px; color: #ff6b6b; }
.an-error strong { display: block; color: #ffb4b4; font-size: 15px; }
.an-error p { margin: 3px 0 0; font-size: 13px; color: var(--muted); }
.an-error .an-btn { margin-left: auto; }

.an-skeleton { display: flex; flex-direction: column; gap: 18px; }
.sk-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
.sk-row--2 { grid-template-columns: 1fr 1fr; }
.sk-card, .sk-block {
  border-radius: 12px; border: 1px solid var(--line);
  background: linear-gradient(100deg, #16222f 30%, #1e2c3c 50%, #16222f 70%);
  background-size: 220% 100%; animation: shimmer 1.35s infinite linear;
}
.sk-card { height: 118px; }
.sk-block { height: 260px; }
.sk-block--wide { height: 200px; }
@keyframes shimmer { from { background-position: 180% 0; } to { background-position: -80% 0; } }

/* ══════ KPI ══════ */
.kpi-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(196px, 1fr));
  gap: 14px; margin-bottom: 18px;
}
.kpi {
  position: relative; overflow: hidden;
  background: var(--surface); border: 1px solid var(--line);
  border-radius: 14px; padding: 18px 18px 15px;
  animation: rise .45s cubic-bezier(.2,.7,.3,1) backwards;
}
.kpi:nth-child(1) { animation-delay: .02s; }
.kpi:nth-child(2) { animation-delay: .07s; }
.kpi:nth-child(3) { animation-delay: .12s; }
.kpi:nth-child(4) { animation-delay: .17s; }
.kpi:nth-child(5) { animation-delay: .22s; }
@keyframes rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.kpi::before {
  content: ''; position: absolute; inset: 0 auto 0 0; width: 3px;
  background: var(--kpi); box-shadow: 0 0 18px var(--kpi);
}
.kpi::after {
  content: ''; position: absolute; top: -46px; right: -46px;
  width: 120px; height: 120px; border-radius: 50%;
  background: var(--kpi); opacity: .07; pointer-events: none;
}
.kpi__icon { font-size: 19px; margin-bottom: 8px; }
.kpi__value {
  font-size: 30px; font-weight: 800; line-height: 1.05;
  color: #fff; font-variant-numeric: tabular-nums; letter-spacing: -.5px;
}
.kpi__value--sm { font-size: 23px; }
.kpi__label { font-size: 12.5px; color: var(--muted); margin-top: 5px; }
.kpi__foot { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 11px; }
.kpi__chip {
  font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 20px;
  background: rgba(74,158,255,.14); color: var(--primary);
}
.kpi__chip--ok    { background: rgba(34,165,89,.15);  color: #4ade80; }
.kpi__chip--warn  { background: rgba(255,169,77,.15); color: #ffa94d; }
.kpi__chip--danger{ background: rgba(255,107,107,.15);color: #ff6b6b; }
.kpi__dim { font-size: 11.5px; color: #6b7c8f; }

/* ══════ ЛИДЕР / ЗАКУПКА ══════ */
.highlight-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; }
.hl {
  position: relative; overflow: hidden;
  border-radius: 14px; padding: 20px 22px; border: 1px solid var(--line);
}
.hl--leader {
  background:
    radial-gradient(120% 140% at 100% 0%, rgba(167,139,250,.18) 0%, transparent 60%),
    linear-gradient(135deg, #1c2a3d 0%, #1a2634 100%);
  border-color: rgba(167,139,250,.32);
}
.hl--restock {
  background:
    radial-gradient(120% 140% at 0% 0%, rgba(255,169,77,.16) 0%, transparent 60%),
    linear-gradient(135deg, #23293a 0%, #1a2634 100%);
  border-color: rgba(255,169,77,.3);
}
.hl__badge {
  display: inline-block; font-size: 10.5px; font-weight: 800;
  letter-spacing: .8px; text-transform: uppercase;
  padding: 4px 11px; border-radius: 20px; margin-bottom: 11px;
  background: rgba(255,255,255,.06); color: #cbd5e1;
}
.hl__name { font-size: 21px; color: #fff; margin: 0 0 13px; line-height: 1.2; }
.hl__metrics { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.hl__metrics > div { display: flex; flex-direction: column; }
.hl__metrics b { font-size: 19px; color: #fff; font-variant-numeric: tabular-nums; }
.hl__metrics span { font-size: 11px; color: var(--muted); }
.hl__sep { width: 1px; height: 26px; background: var(--line); }
.hl__bar { height: 5px; border-radius: 3px; background: #16222f; margin-top: 14px; overflow: hidden; }
.hl__bar > span {
  display: block; height: 100%; border-radius: 3px;
  background: linear-gradient(90deg, #a78bfa, #4a9eff);
  box-shadow: 0 0 12px rgba(167,139,250,.5);
  transition: width .8s cubic-bezier(.2,.7,.3,1);
}
.hl__note { margin: 12px 0 0; font-size: 11.5px; color: #6b7c8f; }
.hl__empty { margin: 6px 0 0; font-size: 13.5px; color: var(--muted); }

/* ══════ ПАНЕЛИ ══════ */
.charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; }
.panel {
  background: var(--surface); border: 1px solid var(--line);
  border-radius: 14px; padding: 20px 22px;
}
.panel--wide { margin-bottom: 18px; }
.panel__head {
  display: flex; align-items: baseline; justify-content: space-between;
  gap: 12px; margin-bottom: 18px; flex-wrap: wrap;
}
.panel__head h3 { font-size: 15.5px; color: #fff; margin: 0; }
.panel__hint { font-size: 11.5px; color: var(--muted); }
.panel__empty { text-align: center; padding: 30px 10px; font-size: 13.5px; color: var(--muted); margin: 0; }
.panel__empty--ok { color: #4ade80; }

/* ══════ ДОНАТ ══════ */
.donut-wrap { display: flex; align-items: center; gap: 22px; flex-wrap: wrap; }
.donut { position: relative; width: 190px; height: 190px; flex-shrink: 0; margin: 0 auto; }
.donut__svg { width: 100%; height: 100%; display: block; }
.donut__seg { cursor: pointer; transition: stroke-width .2s ease, opacity .2s ease; }
.donut__seg--dim { opacity: .3; }
.donut__center {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; pointer-events: none; text-align: center;
}
.donut__num { font-size: 33px; font-weight: 800; color: #fff; line-height: 1; font-variant-numeric: tabular-nums; }
.donut__cap { font-size: 11.5px; color: var(--muted); margin-top: 5px; max-width: 100px; }
.donut__pct { font-size: 12px; font-weight: 700; color: var(--primary); margin-top: 3px; }

.legend { list-style: none; margin: 0; padding: 0; flex: 1; min-width: 190px; display: flex; flex-direction: column; gap: 3px; }
.legend__item {
  display: grid; grid-template-columns: 12px 1fr auto auto;
  align-items: center; gap: 10px;
  padding: 7px 10px; border-radius: 8px; cursor: default;
  border: 1px solid transparent; transition: background .18s, border-color .18s;
}
.legend__item--on { background: rgba(74,158,255,.07); border-color: var(--line); }
.legend__dot { width: 10px; height: 10px; border-radius: 3px; }
.legend__name { font-size: 13px; color: #cbd5e1; }
.legend__val { font-size: 13.5px; font-weight: 700; color: #fff; font-variant-numeric: tabular-nums; }
.legend__pct { font-size: 11px; color: var(--muted); min-width: 32px; text-align: right; }

/* ══════ БАРЫ ══════ */
.bars { display: flex; flex-direction: column; gap: 13px; max-height: 268px; overflow-y: auto; padding-right: 6px; }
.bar--top .bar__name { color: #fff; font-weight: 700; }
.bar__head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
.bar__name { font-size: 13px; color: #cbd5e1; display: inline-flex; align-items: center; gap: 6px; }
.bar__crown { font-size: 12px; }
.bar__meta { display: inline-flex; align-items: baseline; gap: 8px; white-space: nowrap; }
.bar__meta b { font-size: 13.5px; color: #fff; font-variant-numeric: tabular-nums; }
.bar__meta i { font-size: 10.5px; font-style: normal; color: #6b7c8f; }
.bar__track { height: 9px; border-radius: 5px; background: var(--surface-2); overflow: hidden; }
.bar__fill { display: block; height: 100%; border-radius: 5px; transition: width .75s cubic-bezier(.2,.7,.3,1); }

/* ══════ ТРЕНД ══════ */
.trend { width: 100%; }
.trend__svg { width: 100%; height: auto; display: block; overflow: visible; }
.trend__axis { font-size: 10.5px; fill: #6b7c8f; font-family: inherit; }
.trend__dot { transition: r .16s ease, fill .16s ease; }
.trend__tip-v { font-size: 12px; font-weight: 700; fill: #fff; font-family: inherit; }
.trend__tip-d { font-size: 10px; fill: #8899aa; font-family: inherit; }

/* ══════ ТАБЛИЦА ══════ */
.low-scroll {
  max-height: 340px; overflow: auto;
  border: 1px solid var(--line); border-radius: 10px; background: var(--surface-2);
}
.low-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.low-table thead th {
  position: sticky; top: 0; z-index: 2;
  padding: 11px 14px; text-align: left; white-space: nowrap;
  font-size: 10.5px; font-weight: 700; letter-spacing: .6px; text-transform: uppercase;
  color: var(--muted); background: #131e2a; border-bottom: 1px solid var(--line);
}
.low-table td { padding: 11px 14px; border-bottom: 1px solid #1f2f40; vertical-align: middle; }
.low-table tbody tr { transition: background .16s; }
.low-table tbody tr:hover { background: rgba(74,158,255,.05); }
.low-name { font-weight: 600; color: #fff; max-width: 260px; }
.low-cat { color: var(--muted); font-size: 12.5px; }
.stock-num { font-weight: 800; font-size: 15px; font-variant-numeric: tabular-nums; }
.sev { display: inline-block; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 20px; border: 1px solid; white-space: nowrap; }
.low-buy { color: #ffa94d; font-weight: 600; white-space: nowrap; }
.ta-r { text-align: right; }
.ta-c { text-align: center; }
.low-table tfoot td { background: #131e2a; border-top: 1px solid var(--line); border-bottom: none; padding: 13px 14px; }
.low-total-label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: .5px; }
.low-total { font-size: 16px; font-weight: 800; color: #4ade80; white-space: nowrap; }

/* ══════ СКРОЛЛБАРЫ ══════ */
.bars::-webkit-scrollbar, .low-scroll::-webkit-scrollbar { width: 9px; height: 9px; }
.bars::-webkit-scrollbar-track, .low-scroll::-webkit-scrollbar-track { background: #101b26; border-radius: 6px; }
.bars::-webkit-scrollbar-thumb, .low-scroll::-webkit-scrollbar-thumb {
  background: #2a3a4e; border-radius: 6px; border: 2px solid #101b26;
}
.bars::-webkit-scrollbar-thumb:hover, .low-scroll::-webkit-scrollbar-thumb:hover { background: var(--primary); }
.bars, .low-scroll { scrollbar-width: thin; scrollbar-color: #2a3a4e #101b26; }

/* ══════ АДАПТИВ ══════ */
@media (max-width: 1080px) {
  .sk-row { grid-template-columns: repeat(3, 1fr); }
  .charts-grid { grid-template-columns: 1fr; }
}
@media (max-width: 820px) {
  .highlight-grid { grid-template-columns: 1fr; }
  .an-toolbar { align-items: stretch; }
  .an-controls { width: 100%; }
  .an-field { flex: 1; min-width: 130px; }
  .an-field select { width: 100%; }
}
@media (max-width: 600px) {
  .kpi-grid { grid-template-columns: repeat(2, 1fr); }
  .sk-row { grid-template-columns: repeat(2, 1fr); }
  .sk-row--2 { grid-template-columns: 1fr; }
  .panel { padding: 16px 14px; }
  .hl { padding: 16px 16px; }
  .an-btn { flex: 1; justify-content: center; }
  .an-switch { width: 100%; padding-bottom: 0; }
  .kpi__value { font-size: 25px; }
  .kpi__value--sm { font-size: 19px; }
  .donut { width: 168px; height: 168px; }
}
@media (prefers-reduced-motion: reduce) {
  .kpi, .an-pulse, .sk-card, .sk-block { animation: none !important; }
  .bar__fill, .hl__bar > span, .donut__seg, .trend__dot { transition: none !important; }
}
</style>
