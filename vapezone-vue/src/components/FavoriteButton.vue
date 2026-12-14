<!-- src/components/FavoriteButton.vue -->

<template>
  <button
    class="favorite-btn"
    :class="{ 'favorite-btn--active': isFavorite }"
    @click="toggle"
  >
    {{ isFavorite ? '♥ В избранном' : '♡ В избранное' }}
  </button>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  itemId: Number,

  initialFavorite: { type: Boolean, default: false }
})

const emit = defineEmits(['toggle'])

const isFavorite = ref(props.initialFavorite)

watch(() => props.initialFavorite, (val) => {
  isFavorite.value = val
})

const toggle = () => {
  isFavorite.value = !isFavorite.value
  emit('toggle', props.itemId, isFavorite.value)
}
</script>

<style scoped>
.favorite-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid #cdd5ea;
  border-radius: 8px;
  background: transparent;
  color: #5a6480;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
  align-self: flex-start;
}
.favorite-btn:hover {
  border-color: #e74c3c;
  color: #e74c3c;
}
.favorite-btn--active {
  background: rgba(231, 76, 60, 0.1);
  border-color: #e74c3c;
  color: #e74c3c;
}

:global(body.theme-dark) .favorite-btn {
  border-color: #2b3b5e;
  color: #9aa7c4;
}
:global(body.theme-dark) .favorite-btn:hover,
:global(body.theme-dark) .favorite-btn--active {
  border-color: #ff6b6b;
  color: #ff6b6b;
}
:global(body.theme-dark) .favorite-btn--active {
  background: rgba(255, 107, 107, 0.12);
}
</style>
