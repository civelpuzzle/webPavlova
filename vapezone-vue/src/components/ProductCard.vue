<template>
  <article class="product-card" :class="{ 'product-card--inactive': !isActive }">
    <img :src="image" :alt="title" class="product-card__image">
    <span class="product-card__category">{{ category }}</span>
    <h3 class="product-card__title">{{ title }}</h3>
    <p class="product-card__description">{{ description }}</p>


    <p class="product-card__year">В ассортименте с {{ year }} г.</p>

    <span v-if="isActive" class="product-card__status product-card__status--active">Актуально</span>
    <span v-else class="product-card__status product-card__status--inactive">Неактуально</span>

    <RouterLink v-if="isActive" to="/catalog" class="button button--outline button--small">
      Подробнее
    </RouterLink>
    <span v-else class="button button--outline button--small product-card__link-disabled">
      Подробнее
    </span>
  </article>
</template>

<script setup>
import { RouterLink } from 'vue-router'

defineProps({
  title: String,
  description: String,
  category: String,
  image: String,
  isActive: Boolean,
  year: Number
})
</script>

<style scoped>
.product-card__category {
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
.product-card__year {
  font-size: 13px;
  color: #5a6480;
}
.product-card__status {
  display: inline-block;
  font-size: 12px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 20px;
  align-self: flex-start;
}
.product-card__status--active {
  background: rgba(34, 165, 89, 0.12);
  color: #22a559;
}
.product-card__status--inactive {
  background: rgba(217, 72, 72, 0.1);
  color: #d94848;
}
.product-card--inactive {
  opacity: 0.6;
}


.product-card__link-disabled,
.product-card__link-disabled:hover {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
  background: transparent;
  color: #2d5a8e;
  border-color: #2d5a8e;
}


:global(body.theme-dark) .product-card__category {
  color: #7eb0f0;
  background: rgba(126, 176, 240, 0.12);
}
:global(body.theme-dark) .product-card__year {
  color: #9aa7c4;
}
:global(body.theme-dark) .product-card__link-disabled,
:global(body.theme-dark) .product-card__link-disabled:hover {
  color: #7eb0f0;
  border-color: #7eb0f0;
}
</style>
