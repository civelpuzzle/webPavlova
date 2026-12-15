<!-- src/views/CatalogView.vue -->
<!-- Практическая №16: поиск + 2 фильтра + сортировка + сброс -->
<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import Header from '../components/Header.vue'
import Footer from '../components/Footer.vue'
import CatalogCard from '../components/CatalogCard.vue'
import CatalogStats from '../components/CatalogStats.vue'

const FAVORITES_KEY = 'vapezone_favorites'
const FAVORITE_FILTER = '♥ Избранное'

const items = ref([])
const isLoading = ref(true)
const errorMsg = ref('')
const favorites = ref([])

onMounted(() => {
  const saved = localStorage.getItem(FAVORITES_KEY)
  if (saved) {
    try { favorites.value = JSON.parse(saved) } catch { favorites.value = [] }
  }
  loadItems()
})

watch(favorites, (val) => {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(val))
}, { deep: true })

// ============================================================
//  Задание 3: строка поиска
// ============================================================
const search = ref('')

// ============================================================
//  Задание 2: фильтр по категориям
// ============================================================
const selectedCategory = ref('Все')

// ============================================================
//  Задание 2 (НОВОЕ): второй параметр фильтрации — цена
// ============================================================
const priceFilter = ref('all')

// ============================================================
//  Задание 3 (НОВОЕ): сортировка по 2 критериям
//  Варианты: default, price_asc, price_desc, name_asc, name_desc
// ============================================================
const sortBy = ref('default')

const categories = computed(() => [
  'Все',
  ...new Set(items.value.map(item => item.category_name)),
  FAVORITE_FILTER
])

// ============================================================
//  Задание 4: ОДНОВРЕМЕННАЯ работа поиска, фильтрации и сортировки
// ============================================================
const filteredItems = computed(() => {
  const searchQuery = search.value.trim().toLowerCase()

  // 1. ФИЛЬТРАЦИЯ: категория + избранное
  let result = items.value.filter(item => {
    let matchesCategory
    if (selectedCategory.value === 'Все') {
      matchesCategory = true
    } else if (selectedCategory.value === FAVORITE_FILTER) {
      matchesCategory = favorites.value.includes(item.id_item)
    } else {
      matchesCategory = item.category_name === selectedCategory.value
    }

    // 2. ПОИСК по названию
    const matchesSearch =
      searchQuery === '' || item.name.toLowerCase().includes(searchQuery)

    // 3. ФИЛЬТР ПО ЦЕНЕ (второй параметр)
    let matchesPrice = true
    const price = Number(item.price)
    if (priceFilter.value === 'low') {
      matchesPrice = price <= 500
    } else if (priceFilter.value === 'mid') {
      matchesPrice = price > 500 && price <= 1500
    } else if (priceFilter.value === 'high') {
      matchesPrice = price > 1500
    }

    return matchesCategory && matchesSearch && matchesPrice
  })

  // 4. СОРТИРОВКА — создаём копию, чтобы не мутировать исходный массив
  if (sortBy.value === 'price_asc') {
    result = [...result].sort((a, b) => a.price - b.price)
  } else if (sortBy.value === 'price_desc') {
    result = [...result].sort((a, b) => b.price - a.price)
  } else if (sortBy.value === 'name_asc') {
    result = [...result].sort((a, b) => a.name.localeCompare(b.name, 'ru'))
  } else if (sortBy.value === 'name_desc') {
    result = [...result].sort((a, b) => b.name.localeCompare(a.name, 'ru'))
  }

  return result
})

const favoritesCount = computed(() => favorites.value.length)

// ============================================================
//  Задание 5: проверка наличия активных фильтров для кнопки «Сбросить»
// ============================================================
const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  selectedCategory.value !== 'Все' ||
  priceFilter.value !== 'all' ||
  sortBy.value !== 'default'
)

// ============================================================
//  Задание 5: сброс всех фильтров
// ============================================================
const resetFilters = () => {
  search.value = ''
  selectedCategory.value = 'Все'
  priceFilter.value = 'all'
  sortBy.value = 'default'
}

const toggleFavorite = (id, isFav) => {
  if (isFav) {
    if (!favorites.value.includes(id)) favorites.value.push(id)
  } else {
    favorites.value = favorites.value.filter(fid => fid !== id)
  }
}

const loadItems = async () => {
  isLoading.value = true
  errorMsg.value = ''
  try {
    const res = await fetch('/items')
    if (!res.ok) throw new Error('Ошибка сети')
    const data = await res.json()
    items.value = data || []
    const existingIds = new Set(items.value.map(item => item.id_item))
    favorites.value = favorites.value.filter(id => existingIds.has(id))
  } catch {
    errorMsg.value = 'Не удалось загрузить товары. Проверьте, запущен ли сервер.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="page-wrapper">
    <Header />
    <main>
      <section class="catalog">
        <div class="container">
          <h2>Каталог товаров</h2>

          <div v-if="isLoading" class="catalog-status">Загрузка товаров...</div>
          <div v-else-if="errorMsg" class="catalog-status catalog-status--error">{{ errorMsg }}</div>

          <template v-else>
            <!-- Задание 5: статистика -->
            <CatalogStats
              :total="items.length"
              :filtered="filteredItems.length"
              :favorites="favoritesCount"
            />

            <!-- Задание 3: поисковая строка -->
            <div class="catalog-controls">
              <input
                v-model="search"
                type="text"
                class="form__input catalog-search"
                placeholder="Поиск по названию..."
              >
            </div>

            <!-- Задание 2: фильтр по категориям и избранному -->
            <div class="category-filters">
              <button
                v-for="cat in categories"
                :key="cat"
                class="button button--outline category-btn"
                :class="{ 'active-category': selectedCategory === cat }"
                @click="selectedCategory = cat"
              >
                {{ cat }}
              </button>
            </div>

            <!-- Задание 2+3: НОВЫЙ блок — цена и сортировка -->
            <div class="catalog-sorting">
              <select v-model="priceFilter" class="catalog-select">
                <option value="all">💰 Все цены</option>
                <option value="low">💰 До 500 ₽</option>
                <option value="mid">💰 500–1500 ₽</option>
                <option value="high">💰 От 1500 ₽</option>
              </select>

              <select v-model="sortBy" class="catalog-select">
                <option value="default">↕ Сортировка: по умолчанию</option>
                <option value="price_asc">💰 Цена: по возрастанию</option>
                <option value="price_desc">💰 Цена: по убыванию</option>
                <option value="name_asc">🔤 Название: А–Я</option>
                <option value="name_desc">🔤 Название: Я–А</option>
              </select>

              <!-- Задание 5: кнопка сброса (показывается только при активных фильтрах) -->
              <button
                v-if="hasActiveFilters"
                class="reset-btn"
                @click="resetFilters"
                title="Сбросить все фильтры и сортировку"
              >
                ✕ Сбросить
              </button>
            </div>

            <!-- Задание 6: список карточек или сообщение «не найдено» -->
            <div v-if="filteredItems.length > 0" class="catalog__grid catalog-grid--fixed">
              <CatalogCard
                v-for="item in filteredItems"
                :key="item.id_item"
                :item="item"
                :is-favorite="favorites.includes(item.id_item)"
                @toggle-favorite="toggleFavorite"
              />
            </div>
            <p v-else class="catalog-empty">
              По вашему запросу ничего не найдено.
              <button v-if="hasActiveFilters" class="reset-btn reset-btn--inline" @click="resetFilters">
                Сбросить фильтры
              </button>
            </p>
          </template>
        </div>
      </section>
    </main>
    <Footer />
  </div>
</template>

<style scoped>
.page-wrapper {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.page-wrapper main { flex: 1; }

.catalog-controls {
  max-width: 480px;
  margin: 0 auto 20px;
}
.catalog-search {
  width: 100%;
  text-align: center;
}

/* ===== НОВОЕ: блок сортировки и фильтра по цене ===== */
.catalog-sorting {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
  margin-bottom: 28px;
  align-items: center;
}
.catalog-select {
  padding: 10px 14px;
  border: 1px solid #cdd5ea;
  border-radius: 8px;
  background: #ffffff;
  color: #1c2340;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
  transition: border-color 0.2s ease;
  min-width: 220px;
}
.catalog-select:hover { border-color: #2d5a8e; }
.catalog-select:focus {
  outline: none;
  border-color: #2d5a8e;
  box-shadow: 0 0 0 2px rgba(45, 90, 142, 0.15);
}

/* Кнопка «Сбросить» */
.reset-btn {
  padding: 10px 18px;
  border: 1px solid #d94848;
  border-radius: 8px;
  background: transparent;
  color: #d94848;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.25s ease, color 0.25s ease;
}
.reset-btn:hover {
  background: #d94848;
  color: #ffffff;
}
.reset-btn--inline {
  display: inline-block;
  margin-top: 12px;
  font-size: 13px;
  padding: 6px 14px;
}

/* Существующие стили */
.catalog-status {
  text-align: center;
  padding: 40px 0;
  color: #5a6480;
  font-size: 16px;
}
.catalog-status--error { color: #d94848; }
.catalog-empty {
  text-align: center;
  padding: 40px 0;
  color: #5a6480;
  font-size: 16px;
}

/* ===== Тёмная тема ===== */
:global(body.theme-dark) .catalog-select {
  background: #16233f;
  border-color: #2b3b5e;
  color: #e8edf7;
}
:global(body.theme-dark) .catalog-select:hover { border-color: #7eb0f0; }
:global(body.theme-dark) .catalog-select:focus {
  border-color: #7eb0f0;
  box-shadow: 0 0 0 2px rgba(126, 176, 240, 0.15);
}
:global(body.theme-dark) .reset-btn {
  border-color: #ff6b6b;
  color: #ff6b6b;
}
:global(body.theme-dark) .reset-btn:hover {
  background: #ff6b6b;
  color: #101a33;
}
:global(body.theme-dark) .catalog-status,
:global(body.theme-dark) .catalog-empty { color: #9aa7c4; }
:global(body.theme-dark) .catalog-status--error { color: #ff6b6b; }

/* ===== ПРАВКА 1: адаптивные отступы каталога ===== */
@media (max-width: 600px) {
  .catalog-controls { max-width: 100%; }
  .catalog-sorting { flex-direction: column; align-items: stretch; }
  .catalog-select,
  .reset-btn { width: 100%; min-width: 0; }
  .category-filters { gap: 8px; }
  .category-btn { font-size: 13px; padding: 8px 14px; }
}
</style>
