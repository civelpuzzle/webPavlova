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
    </div>
  </article>
</template>

<script setup>
import FavoriteButton from './FavoriteButton.vue'

const props = defineProps({
  item: Object,
  isFavorite: Boolean
})

const emit = defineEmits(['toggle-favorite'])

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
/* Правила тёмной темы перенесены в main.css — см. ниже */
</style>
