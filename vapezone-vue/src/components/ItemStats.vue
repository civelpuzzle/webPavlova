<template>
  <div class="item-stats">
    <span class="item-stats__badge">
      Всего отзывов: <strong>{{ items.length }}</strong>
    </span>
    <span class="item-stats__badge">
      Актуальных: <strong>{{ activeCount }}</strong>
    </span>
    <span class="item-stats__badge">
      Категорий: <strong>{{ categoryCount }}</strong>
    </span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  items: Array
})


const activeCount = computed(() =>
  props.items.filter(item => item.isActive).length
)


const categoryCount = computed(() =>
  new Set(props.items.map(item => item.category)).size
)
</script>

<style scoped>
.item-stats {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 28px;
}
.item-stats__badge {
  display: inline-block;
  font-size: 13px;
  color: #5a6480;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid #cdd5ea;
  border-radius: 20px;
  padding: 6px 16px;
}
.item-stats__badge strong {
  color: #2d5a8e;
}


:global(body.theme-dark) .item-stats__badge {
  color: #9aa7c4;
  background: rgba(27, 41, 71, 0.6);
  border-color: #2b3b5e;
}
:global(body.theme-dark) .item-stats__badge strong {
  color: #7eb0f0;
}
</style>
