<template>
  <div>
    <header class="dash-header">
      <div class="dash-logo">🔐 <span>VapeZone</span> Admin</div>
      <div class="dash-header__right">
        <span class="admin-name">👤 {{ adminName }}</span>
        <button class="btn btn-outline btn-small" @click="emit('logout')">Выйти</button>
      </div>
    </header>

    <div class="dash-tabs">
      <button class="dash-tab" :class="{ 'dash-tab--active': activeTab === 'items' }" @click="activeTab = 'items'">
        📦 Товары
      </button>
      <button class="dash-tab" :class="{ 'dash-tab--active': activeTab === 'requests' }" @click="activeTab = 'requests'">
        📋 Заявки
      </button>
      <button class="dash-tab" :class="{ 'dash-tab--active': activeTab === 'analytics' }" @click="activeTab = 'analytics'">
        📊 Аналитика
      </button>
    </div>

    <div class="dash-content">

      <!-- ═════ ТОВАРЫ ═════ -->
      <template v-if="activeTab === 'items'">
        <div class="dash-toolbar">
          <h2>Каталог товаров</h2>
          <button class="btn btn-primary" @click="openAdd">+ Добавить товар</button>
        </div>
        <div class="table-wrapper">
          <table class="items-table">
            <thead>
              <tr>
                <th>ID</th><th>Фото</th><th>Название</th><th>Цена</th>
                <th>Остаток</th><th>Категория</th><th>Поставщик</th><th>Действия</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="isLoading"><td colspan="8" class="loading-cell">Загрузка...</td></tr>
              <tr v-else-if="loadError"><td colspan="8" class="loading-cell error-text">{{ loadError }}</td></tr>
              <tr v-else-if="items.length === 0"><td colspan="8" class="loading-cell">Товаров пока нет</td></tr>
              <tr v-else v-for="item in items" :key="item.id_item">
                <td>{{ item.id_item }}</td>
                <td>
                  <div class="table-img-wrapper">
                    <img :src="item.photo || '/logo.jpg'" :alt="item.name" @error="(e) => e.target.src = '/logo.jpg'">
                  </div>
                </td>
                <td class="cell-name">{{ item.name }}</td>
                <td>{{ Number(item.price).toFixed(2) }} ₽</td>
                <td>{{ item.stock_balance }}</td>
                <td>{{ item.category_name || '—' }}</td>
                <td>{{ item.supplier_name || '—' }}</td>
                <td class="cell-actions">
                  <button class="btn btn-small btn-edit" @click="openEdit(item)">✏️</button>
                  <button class="btn btn-small btn-delete" @click="deleteItem(item)">🗑️</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ItemModal
          v-if="isModalOpen"
          :key="modalMode + '-' + (editingItem?.id_item || 'new')"
          :mode="modalMode"
          :item="editingItem"
          :categories="categories"
          :suppliers="suppliers"
          @close="isModalOpen = false"
          @save="handleSave"
        />
      </template>

      <!-- ═════ ЗАЯВКИ ═════ -->
      <RequestsPanel
        v-else-if="activeTab === 'requests'"
        :token="token"
        @show-toast="(msg, type) => emit('showToast', msg, type)"
      />

      <!-- ═════ АНАЛИТИКА ═════ -->
      <AnalyticsPanel
        v-else
        :token="token"
        @show-toast="(msg, type) => emit('showToast', msg, type)"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import ItemModal from './ItemModal.vue'
import AnalyticsPanel from './AnalyticsPanel.vue'
import RequestsPanel from '../RequestsPanel.vue'

const props = defineProps({ token: String, adminName: String })
const emit = defineEmits(['logout', 'showToast'])

const activeTab = ref('items')

const items = ref([])
const categories = ref([])
const suppliers = ref([])
const isLoading = ref(true)
const loadError = ref('')
const isModalOpen = ref(false)
const modalMode = ref('add')
const editingItem = ref(null)

const fetchWithAuth = async (url, options = {}) => {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${props.token}`,
      ...(options.headers || {})
    }
  })
  if (res.status === 401) {
    emit('logout')
    throw new Error('Unauthorized')
  }
  return res
}

const loadAll = async () => {
  try {
    const [catRes, supRes] = await Promise.all([
      fetchWithAuth('/admin/categories'),
      fetchWithAuth('/admin/suppliers')
    ])
    categories.value = await catRes.json()
    suppliers.value = await supRes.json()
    await loadItems()
  } catch (e) {
    if (e.message !== 'Unauthorized') emit('showToast', 'Ошибка загрузки данных', 'error')
  }
}

const loadItems = async () => {
  isLoading.value = true
  loadError.value = ''
  try {
    const res = await fetchWithAuth('/admin/items')
    if (!res.ok) { loadError.value = 'Ошибка загрузки'; return }
    items.value = await res.json()
  } catch (e) {
    if (e.message !== 'Unauthorized') loadError.value = 'Ошибка сети'
  } finally {
    isLoading.value = false
  }
}

const openAdd = () => { modalMode.value = 'add'; editingItem.value = null; isModalOpen.value = true }
const openEdit = (item) => { modalMode.value = 'edit'; editingItem.value = { ...item }; isModalOpen.value = true }

const deleteItem = async (item) => {
  if (!confirm(`Удалить товар «${item.name}»?`)) return
  try {
    const res = await fetchWithAuth(`/admin/items/${item.id_item}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) { emit('showToast', data.message || 'Ошибка удаления', 'error'); return }
    emit('showToast', 'Товар удалён')
    await loadItems()
  } catch (e) {
    if (e.message !== 'Unauthorized') emit('showToast', 'Ошибка сети', 'error')
  }
}

const handleSave = async (payload) => {
  try {
    let res
    if (modalMode.value === 'edit' && editingItem.value) {
      res = await fetchWithAuth(`/admin/items/${editingItem.value.id_item}`, { method: 'PUT', body: JSON.stringify(payload) })
    } else {
      res = await fetchWithAuth('/admin/items', { method: 'POST', body: JSON.stringify(payload) })
    }
    const data = await res.json()
    if (!res.ok) { emit('showToast', data.message || 'Ошибка сохранения', 'error'); return }
    emit('showToast', data.message || 'Сохранено')
    isModalOpen.value = false
    await loadItems()
  } catch (e) {
    if (e.message !== 'Unauthorized') emit('showToast', 'Ошибка сети', 'error')
  }
}

onMounted(loadAll)
</script>

<style scoped>
.dash-tabs {
  display: flex;
  gap: 0;
  background: #1a2634;
  border-bottom: 1px solid #2a3a4e;
  padding: 0 28px;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: #2a3a4e #1a2634;
}
.dash-tabs::-webkit-scrollbar { height: 5px; }
.dash-tabs::-webkit-scrollbar-track { background: #1a2634; }
.dash-tabs::-webkit-scrollbar-thumb { background: #2a3a4e; border-radius: 3px; }
.dash-tabs::-webkit-scrollbar-thumb:hover { background: #4a9eff; }

.dash-tab {
  padding: 12px 24px;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  color: #8899aa;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.2s, border-color 0.2s;
}
.dash-tab:hover { color: #e0e6ed; }
.dash-tab--active {
  color: #4a9eff;
  border-bottom-color: #4a9eff;
}

@media (max-width: 600px) {
  .dash-tabs { padding: 0 12px; }
  .dash-tab { padding: 11px 14px; font-size: 13px; }
}
</style>
