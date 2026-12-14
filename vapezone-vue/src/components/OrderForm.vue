<!-- src/components/OrderForm.vue -->
<script setup>
import { ref, onMounted } from 'vue'

const categories = ref([])
const isSubmitting = ref(false)
const isSubmitted = ref(false)

const form = ref({
  name: '',
  phone: '',
  email: '',
  category: '',
  message: '',
  agree: false
})

const errors = ref({})

// ===== Загрузка категорий для формы =====
onMounted(async () => {
  try {
    const res = await fetch('/api/categories')
    if (res.ok) categories.value = await res.json()
  } catch (e) {
    console.error('Ошибка загрузки категорий:', e)
  }
})

// ===== Задание 2: Маска телефона +7 (999) 123-45-67 =====
const formatPhone = (value) => {
  const digits = value.replace(/\D/g, '')
  if (!digits) return ''
  let d = digits
  if (d[0] === '8' || d[0] === '7') d = d.substring(1)
  d = d.substring(0, 10)
  let result = '+7'
  if (d.length > 0) result += ' (' + d.substring(0, 3)
  if (d.length >= 3) result += ')'
  if (d.length > 3) result += ' ' + d.substring(3, 6)
  if (d.length > 6) result += '-' + d.substring(6, 8)
  if (d.length > 8) result += '-' + d.substring(8, 10)
  return result
}

const onPhoneInput = (event) => {
  form.value.phone = formatPhone(event.target.value)
}

// ===== Задание 2: Клиентская валидация =====
const validate = () => {
  const e = {}

  if (!form.value.name.trim()) {
    e.name = 'Имя обязательно'
  } else if (form.value.name.trim().length > 25) {
    e.name = 'Имя не должно превышать 25 символов'
  }

  const phoneDigits = form.value.phone.replace(/\D/g, '')
  if (!phoneDigits) {
    e.phone = 'Телефон обязателен'
  } else if (phoneDigits.length !== 11) {
    e.phone = 'Введите полный номер телефона'
  }

  if (form.value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email)) {
    e.email = 'Некорректный формат email'
  }

  if (!form.value.category) {
    e.category = 'Выберите категорию'
  }

  if (form.value.message && form.value.message.length > 500) {
    e.message = 'Сообщение не должно превышать 500 символов'
  }

  if (!form.value.agree) {
    e.agree = 'Необходимо согласие на обработку данных'
  }

  errors.value = e
  return Object.keys(e).length === 0
}

// ===== Отправка формы на сервер (Задание 4) =====
const submitForm = async () => {
  if (!validate()) return
  isSubmitting.value = true
  errors.value = {}

  try {
    const phoneDigits = form.value.phone.replace(/\D/g, '')
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        first_name: form.value.name.trim(),
        phone: phoneDigits,
        email: form.value.email.trim() || null,
        id_category: form.value.category,
        description: form.value.message.trim() || null
      })
    })
    const data = await res.json()
    if (!res.ok) {
      errors.value.submit = data.message || 'Ошибка отправки'
      return
    }
    isSubmitted.value = true
    setTimeout(() => {
      isSubmitted.value = false
      form.value = { name: '', phone: '', email: '', category: '', message: '', agree: false }
    }, 4000)
  } catch {
    errors.value.submit = 'Ошибка сети. Проверьте сервер.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <section class="order" id="order">
    <div class="container">
      <h2 class="order__title">Заявка</h2>
      <p class="order__subtitle">Оставьте контакты — мы перезвоним и ответим на все вопросы.</p>

      <div v-if="isSubmitted" class="order__success">
        ✅ Спасибо! Заявка отправлена. Мы свяжемся с вами в ближайшее время.
      </div>

      <form v-else class="form" @submit.prevent="submitForm" novalidate>
        <div class="form__row">
          <div class="form__field">
            <label class="form__label">Имя *</label>
            <input type="text" class="form__input" :class="{ 'form__input--error': errors.name }" v-model="form.name">
            <span v-if="errors.name" class="form__error">{{ errors.name }}</span>
          </div>
          <div class="form__field">
            <label class="form__label">Телефон *</label>
            <input type="tel" class="form__input" :class="{ 'form__input--error': errors.phone }"
                   v-model="form.phone" @input="onPhoneInput" placeholder="+7 (___) ___-__-__">
            <span v-if="errors.phone" class="form__error">{{ errors.phone }}</span>
          </div>
        </div>

        <div class="form__row">
          <div class="form__field">
            <label class="form__label">E-mail</label>
            <input type="email" class="form__input" :class="{ 'form__input--error': errors.email }" v-model="form.email">
            <span v-if="errors.email" class="form__error">{{ errors.email }}</span>
          </div>
          <div class="form__field">
            <label class="form__label">Категория *</label>
            <select class="form__select" :class="{ 'form__input--error': errors.category }" v-model="form.category">
              <option value="" disabled>Выберите категорию</option>
              <option v-for="cat in categories" :key="cat.id_category" :value="cat.id_category">
                {{ cat.name }}
              </option>
            </select>
            <span v-if="errors.category" class="form__error">{{ errors.category }}</span>
          </div>
        </div>

        <div class="form__field">
          <label class="form__label">Комментарий</label>
          <textarea class="form__textarea" :class="{ 'form__input--error': errors.message }"
                    v-model="form.message" placeholder="Опишите ваш вопрос (макс. 500 символов)"></textarea>
          <span v-if="errors.message" class="form__error">{{ errors.message }}</span>
        </div>

        <label class="form__agree">
          <input type="checkbox" class="form__checkbox" v-model="form.agree">
          Согласен на обработку персональных данных *
        </label>
        <span v-if="errors.agree" class="form__error">{{ errors.agree }}</span>

        <div v-if="errors.submit" class="form__error form__error--center">{{ errors.submit }}</div>

        <button type="submit" class="button button--primary form__submit" :disabled="isSubmitting">
          {{ isSubmitting ? 'Отправка...' : 'Отправить заявку' }}
        </button>
      </form>
    </div>
  </section>
</template>

<style scoped>
.form__error {
  display: block;
  color: #d94848;
  font-size: 12px;
  margin-top: 4px;
}
.form__error--center {
  text-align: center;
  font-size: 14px;
}
.form__input--error {
  border-color: #d94848 !important;
}
.order__success {
  text-align: center;
  font-size: 18px;
  color: #22a559;
  padding: 40px 0;
}
:global(body.theme-dark) .order__success {
  color: #4ade80;
}
</style>
