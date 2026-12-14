<!-- src/components/CatalogStats.vue -->

<template>
  <div class="catalog-stats">
    <span class="catalog-stats__badge">
      Всего товаров: <strong>{{ total }}</strong>
    </span>
    <span class="catalog-stats__badge">
      Показано: <strong>{{ filtered }}</strong>
    </span>
    <span class="catalog-stats__badge">
      Избранных: <strong>{{ favorites }}</strong>
    </span>
  </div>
</template>

<script setup>
defineProps({
  total: Number,
  filtered: Number,
  favorites: Number
})
</script>

<style scoped>
.catalog-stats {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 24px;
}
.catalog-stats__badge {
  display: inline-block;
  font-size: 13px;
  color: #5a6480;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid #cdd5ea;
  border-radius: 20px;
  padding: 6px 16px;
}
.catalog-stats__badge strong { color: #2d5a8e; }

:global(body.theme-dark) .catalog-stats__badge {
  color: #9aa7c4;
  background: rgba(27, 41, 71, 0.6);
  border-color: #2b3b5e;
}
:global(body.theme-dark) .catalog-stats__badge strong {
  color: #7eb0f0;
}
</style>
