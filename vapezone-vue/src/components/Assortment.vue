<!-- src/components/Assortment.vue -->
<template>
  <section class="catalog" id="catalog">
    <div class="container">
      <h2>Ассортимент</h2>
      <div class="catalog__grid">
        <ProductCard
          v-for="item in items"
          :key="item.id"
          v-bind="item"
        />
      </div>
    </div>
  </section>
</template>

<script setup>
import ProductCard from './ProductCard.vue'

defineProps({
  items: Array
})
</script>
