<!-- src/views/CatalogView.vue -->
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

const selectedCategory = ref('Все')
const search = ref('')

const categories = computed(() => [
  'Все',
  ...new Set(items.value.map(item => item.category_name)),
  FAVORITE_FILTER
])

const filteredItems = computed(() => {
  const searchQuery = search.value.trim().toLowerCase()

  return items.value.filter(item => {
    let matchesCategory

    if (selectedCategory.value === 'Все') {
      matchesCategory = true
    } else if (selectedCategory.value === FAVORITE_FILTER) {
      matchesCategory = favorites.value.includes(item.id_item)
    } else {
      matchesCategory = item.category_name === selectedCategory.value
    }

    const matchesSearch =
      searchQuery === '' || item.name.toLowerCase().includes(searchQuery)

    return matchesCategory && matchesSearch
  })
})

const favoritesCount = computed(() => favorites.value.length)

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
            <CatalogStats
              :total="items.length"
              :filtered="filteredItems.length"
              :favorites="favoritesCount"
            />

            <div class="catalog-controls">
              <input
                v-model="search"
                type="text"
                class="form__input catalog-search"
                placeholder="Поиск по названию..."
              >
            </div>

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
.page-wrapper main {
  flex: 1;
}

.catalog-controls {
  max-width: 480px;
  margin: 0 auto 20px;
}
.catalog-search {
  width: 100%;
  text-align: center;
}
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

:global(body.theme-dark) .catalog-status,
:global(body.theme-dark) .catalog-empty {
  color: #9aa7c4;
}
:global(body.theme-dark) .catalog-status--error {
  color: #ff6b6b;
}
</style>
