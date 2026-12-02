<template>
  <section class="reviews" id="reviews">
    <div class="container">
      <h2>Отзывы</h2>


      <ItemStats :items="reviews" />


      <div class="reviews__grid">
        <div
          v-for="review in visibleReviews"
          :key="review.id"
          class="review"
          :class="{ 'review--wide': review.isWide }"
        >
          <p class="review__text">«{{ review.text }}»</p>
          <div class="review__author">— {{ review.name }}</div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import ItemStats from './ItemStats.vue'

const props = defineProps({
  reviews: Array
})


const visibleReviews = computed(() =>
  props.reviews.filter(review => review.isActive)
)
</script>
