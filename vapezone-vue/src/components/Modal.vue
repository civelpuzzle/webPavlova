<!-- src/components/Modal.vue -->
<script setup>
import { ref } from 'vue'

const props = defineProps({ isOpen: Boolean })
const emit = defineEmits(['close'])

const form = ref({ name: '', phone: '' })
const isSubmitted = ref(false)
const error = ref('')

const submitForm = async () => {
  error.value = ''
  if (!form.value.name.trim() || !form.value.phone.trim()) {
    error.value = 'Заполните все поля'
    return
  }
  try {
    const phoneDigits = form.value.phone.replace(/\D/g, '')
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        first_name: form.value.name.trim(),
        phone: phoneDigits.length === 11 ? phoneDigits : form.value.phone,
        id_category: 1
      })
    })
    const data = await res.json()
    if (!res.ok) { error.value = data.message || 'Ошибка'; return }
    isSubmitted.value = true
    setTimeout(() => {
      emit('close')
      isSubmitted.value = false
      form.value = { name: '', phone: '' }
    }, 2500)
  } catch {
    error.value = 'Ошибка сети'
  }
}

const close = () => {
  emit('close')
  isSubmitted.value = false
  error.value = ''
  form.value = { name: '', phone: '' }
}
</script>

<template>
  <div class="modal" :class="{ 'modal--open': isOpen }" @click.self="close">
    <div class="modal__overlay"></div>
    <div class="modal__window">
      <button class="modal__close" @click="close">✕</button>
      <template v-if="!isSubmitted">
        <h3 class="modal__title">Оставить заявку</h3>
        <p class="modal__text">Оставьте контакты — мы перезвоним и ответим на все вопросы.</p>
        <form class="modal__form" @submit.prevent="submitForm">
          <label class="modal__label">Имя *
            <input type="text" class="modal__input" v-model="form.name" required>
          </label>
          <label class="modal__label">Телефон *
            <input type="tel" class="modal__input" v-model="form.phone" required>
          </label>
          <div v-if="error" style="color:#d94848;font-size:13px;text-align:center;">{{ error }}</div>
          <button type="submit" class="button button--primary">Отправить</button>
        </form>
      </template>
      <div v-else class="modal__success">
        Спасибо! Заявка отправлена.<br>Мы свяжемся с вами в ближайшее время.
      </div>
    </div>
  </div>
</template>
