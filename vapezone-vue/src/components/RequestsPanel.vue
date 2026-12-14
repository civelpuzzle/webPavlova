<template>
  <div>
    <div class="dash-toolbar">
      <h2>Заявки</h2>
      <div class="requests-filters">
        <input
          v-model="searchQuery"
          type="text"
          class="requests-search"
          placeholder="Поиск по имени, телефону, email..."
        >
        <select v-model="statusFilter" class="requests-status-filter">
          <option value="all">Все статусы</option>
          <option v-for="s in STATUS_LIST" :key="s" :value="s">{{ STATUS_LABELS[s] }}</option>
        </select>
      </div>
    </div>

    <div class="table-wrapper">
      <table class="items-table">
        <thead>
          <tr>
            <th>ID</th><th>Имя</th><th>Телефон</th><th>Категория</th>
            <th>Статус</th><th>Дата</th><th>Действия</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="isLoading"><td colspan="7" class="loading-cell">Загрузка...</td></tr>
          <tr v-else-if="loadError"><td colspan="7" class="loading-cell error-text">{{ loadError }}</td></tr>
          <tr v-else-if="filteredRequests.length === 0"><td colspan="7" class="loading-cell">Заявок не найдено</td></tr>
          <tr v-else v-for="req in filteredRequests" :key="req.id_application">
            <td>{{ req.id_application }}</td>
            <td class="cell-name">{{ req.first_name }}</td>
            <td>{{ req.phone }}</td>
            <td>{{ req.category_name }}</td>
            <td>
              <select
                :value="req.status"
                @change="changeStatus(req, $event.target.value)"
                class="status-select"
                :class="'status--' + req.status"
              >
                <option v-for="s in STATUS_LIST" :key="s" :value="s">{{ STATUS_LABELS[s] }}</option>
              </select>
            </td>
            <td>{{ formatDate(req.created_at) }}</td>
            <td class="cell-actions">
              <button class="btn btn-small btn-edit" @click="openEdit(req)" title="Редактировать">✏️</button>
              <button class="btn btn-small btn-reject" @click="rejectRequest(req)" title="Отклонить">🚫</button>
              <button class="btn btn-small btn-delete" @click="deleteRequest(req)" title="Удалить">🗑️</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="lastUpdated" class="requests-updated">
      Обновлено: {{ lastUpdated }}
    </div>

    <!-- Модальное окно редактирования -->
    <div v-if="isModalOpen" class="admin-modal" @click.self="isModalOpen = false">
      <div class="admin-modal__overlay"></div>
      <div class="admin-modal__window">
        <button class="admin-modal__close" @click="isModalOpen = false">✕</button>
        <h3>Заявка #{{ editingRequest?.id_application }}</h3>
        <form class="admin-modal-form" @submit.prevent="saveEdit">
          <div class="form-group">
            <label>Имя</label>
            <input type="text" v-model="editForm.first_name" required>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Телефон</label>
              <input type="text" v-model="editForm.phone" required>
            </div>
            <div class="form-group">
              <label>Email</label>
              <input type="email" v-model="editForm.email">
            </div>
          </div>
          <div class="form-group">
            <label>Сообщение</label>
            <textarea v-model="editForm.description" rows="3" class="form-textarea"></textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Статус</label>
              <select v-model="editForm.status">
                <option v-for="s in STATUS_LIST" :key="s" :value="s">{{ STATUS_LABELS[s] }}</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Комментарий администратора / причина отклонения</label>
            <textarea v-model="editForm.admin_comment" rows="2" class="form-textarea"></textarea>
          </div>
          <div class="admin-modal-actions">
            <button type="submit" class="btn btn-primary">Сохранить</button>
            <button type="button" class="btn btn-outline" @click="isModalOpen = false">Отмена</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const props = defineProps({ token: String })
const emit = defineEmits(['show-toast'])

const requests = ref([])
const isLoading = ref(true)
const loadError = ref('')

const searchQuery = ref('')
const statusFilter = ref('all')

const isModalOpen = ref(false)
const editingRequest = ref(null)
const editForm = ref({
  first_name: '', phone: '', email: '', description: '',
  status: 'new', admin_comment: ''
})

// Время последнего обновления (для отображения)
const lastUpdated = ref('')

const STATUS_LABELS = {
  new: 'Новая',
  in_progress: 'В работе',
  accepted: 'Принята',
  rejected: 'Отклонена',
  completed: 'Завершена'
}
const STATUS_LIST = Object.keys(STATUS_LABELS)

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
    emit('show-toast', 'Сессия истекла. Войдите заново.', 'error')
    throw new Error('Unauthorized')
  }
  return res
}

// ============================================================
//  Загрузка заявок (тихая — без показа loading при автообновлении)
// ============================================================
const loadRequests = async (silent = false) => {
  if (!silent) isLoading.value = true
  loadError.value = ''
  try {
    const res = await fetchWithAuth('/api/requests')
    if (!res.ok) { loadError.value = 'Ошибка загрузки'; return }
    requests.value = await res.json()
    lastUpdated.value = new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    })
  } catch (e) {
    if (e.message !== 'Unauthorized') loadError.value = 'Ошибка сети'
  } finally {
    if (!silent) isLoading.value = false
  }
}

const filteredRequests = computed(() => {
  return requests.value.filter(r => {
    const matchesStatus = statusFilter.value === 'all' || r.status === statusFilter.value
    const q = searchQuery.value.trim().toLowerCase()
    const matchesSearch = q === '' ||
      r.first_name.toLowerCase().includes(q) ||
      r.phone.includes(q) ||
      (r.email && r.email.toLowerCase().includes(q))
    return matchesStatus && matchesSearch
  })
})

const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

const changeStatus = async (request, newStatus) => {
  try {
    const res = await fetchWithAuth(`/api/requests/${request.id_application}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus })
    })
    const data = await res.json()
    if (!res.ok) { emit('show-toast', data.message || 'Ошибка', 'error'); return }
    request.status = newStatus
    emit('show-toast', 'Статус обновлён')
  } catch (e) {
    if (e.message !== 'Unauthorized') emit('show-toast', 'Ошибка сети', 'error')
  }
}

const openEdit = (request) => {
  editingRequest.value = request
  editForm.value = {
    first_name: request.first_name,
    phone: request.phone,
    email: request.email || '',
    description: request.description || '',
    status: request.status,
    admin_comment: request.admin_comment || ''
  }
  isModalOpen.value = true
}

const saveEdit = async () => {
  try {
    const res = await fetchWithAuth(`/api/requests/${editingRequest.value.id_application}`, {
      method: 'PUT',
      body: JSON.stringify(editForm.value)
    })
    const data = await res.json()
    if (!res.ok) { emit('show-toast', data.message || 'Ошибка', 'error'); return }
    emit('show-toast', 'Заявка обновлена')
    isModalOpen.value = false
    await loadRequests()
  } catch (e) {
    if (e.message !== 'Unauthorized') emit('show-toast', 'Ошибка сети', 'error')
  }
}

const rejectRequest = (request) => {
  openEdit(request)
  editForm.value.status = 'rejected'
}

const deleteRequest = async (request) => {
  if (!confirm(`Удалить заявку от «${request.first_name}»?`)) return
  try {
    const res = await fetchWithAuth(`/api/requests/${request.id_application}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) { emit('show-toast', data.message || 'Ошибка', 'error'); return }
    emit('show-toast', 'Заявка удалена')
    await loadRequests()
  } catch (e) {
    if (e.message !== 'Unauthorized') emit('show-toast', 'Ошибка сети', 'error')
  }
}


let pollingTimer = null

const handleVisibilityChange = () => {
  // При возврате на вкладку — обновляем список
  if (!document.hidden) {
    loadRequests(true)
  }
}

onMounted(() => {
  loadRequests()

  // Polling каждые 30 секунд (тихое обновление, без спиннера)
  pollingTimer = setInterval(() => {
    if (!document.hidden) {
      loadRequests(true)
    }
  }, 30000)

  // Обновление при переключении на вкладку
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  // Очистка при уходе со страницы
  if (pollingTimer) clearInterval(pollingTimer)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<style scoped>
.requests-filters {
  display: flex;
  gap: 12px;
  align-items: center;
}
.requests-search {
  padding: 10px 14px;
  border: 1px solid #2a3a4e;
  border-radius: 8px;
  background: #0f1923;
  color: #e0e6ed;
  font: inherit;
  font-size: 14px;
  min-width: 220px;
}
.requests-status-filter {
  padding: 10px 14px;
  border: 1px solid #2a3a4e;
  border-radius: 8px;
  background: #0f1923;
  color: #e0e6ed;
  font: inherit;
  font-size: 14px;
}
.status-select {
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #2a3a4e;
  background: #0f1923;
  color: #e0e6ed;
  font-size: 13px;
  cursor: pointer;
}
.status--new         { border-color: #4a9eff; color: #4a9eff; }
.status--in_progress { border-color: #ffa94d; color: #ffa94d; }
.status--accepted    { border-color: #22a559; color: #22a559; }
.status--rejected    { border-color: #d94848; color: #d94848; }
.status--completed   { border-color: #8899aa; color: #8899aa; }

.btn-reject {
  background: rgba(255, 169, 77, 0.12);
  color: #ffa94d;
  border: 1px solid rgba(255, 169, 77, 0.25);
}
.btn-reject:hover { background: rgba(255, 169, 77, 0.25); }

.form-textarea {
  padding: 12px 14px;
  border: 1px solid #2a3a4e;
  border-radius: 8px;
  background: #0f1923;
  color: #e0e6ed;
  font: inherit;
  resize: vertical;
  width: 100%;
}

/* Метка времени обновления */
.requests-updated {
  text-align: right;
  margin-top: 12px;
  font-size: 12px;
  color: #8899aa;
}
</style>
