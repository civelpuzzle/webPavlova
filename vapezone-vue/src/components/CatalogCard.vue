<!-- src/components/CatalogCard.vue -->
<template>
  <article class="product-card catalog-card">
    <div class="catalog-img-wrapper">
      <img
        :src="item.photo || '/logo.jpg'"
        :alt="item.name"
        class="catalog-img"
        @error="(e) => e.target.src = '/logo.jpg'"
      >
    </div>

    <span class="catalog-card__category">{{ item.category_name }}</span>
    <h3 class="product-card__title">{{ item.name }}</h3>
    <p class="catalog-card__price">{{ Number(item.price).toFixed(2) }} ₽</p>

    <div class="catalog-card__actions">
      <FavoriteButton
        :item-id="item.id_item"
        :initial-favorite="isFavorite"
        @toggle="onToggleFavorite"
      />
      <button class="button button--outline button--small" @click="isOpen = !isOpen">
        {{ isOpen ? 'Скрыть' : 'Подробнее' }}
      </button>
    </div>

    <div v-if="isOpen" class="catalog-card__details">
      <p><strong>Категория:</strong> {{ item.category_name }}</p>
      <p><strong>Цена:</strong> {{ Number(item.price).toFixed(2) }} ₽</p>
      <p><strong>ID товара:</strong> {{ item.id_item }}</p>
    </div>
  </article>
</template>

<script setup>
import { ref } from 'vue'
import FavoriteButton from './FavoriteButton.vue'

const props = defineProps({
  item: Object,
  isFavorite: Boolean
})

const emit = defineEmits(['toggle-favorite'])
const isOpen = ref(false)

const onToggleFavorite = (id, val) => {
  emit('toggle-favorite', id, val)
}
</script>

<style scoped>
.catalog-card {
  gap: 12px;
}
.catalog-card__category {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #2d5a8e;
  background: rgba(45, 90, 142, 0.1);
  padding: 3px 10px;
  border-radius: 20px;
  align-self: flex-start;
}
.catalog-card__price {
  font-size: 18px;
  font-weight: 700;
  color: #1c2340;
}

.catalog-card__actions {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.catalog-card__details {
  background: #f4f6fb;
  border-radius: 8px;
  padding: 12px 14px;
  font-size: 13px;
  color: #5a6480;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.catalog-card__details p { margin: 0; }
.catalog-card__details strong { color: #1c2340; }

:global(body.theme-dark) .catalog-card__category {
  color: #7eb0f0;
  background: rgba(126, 176, 240, 0.12);
}
:global(body.theme-dark) .catalog-card__price {
  color: #e8edf7;
}
:global(body.theme-dark) .catalog-card__details {
  background: #16233f;
  color: #9aa7c4;
}
:global(body.theme-dark) .catalog-card__details strong {
  color: #e8edf7;
}
</style>
