<!-- src/components/ScrollTop.vue -->
<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const isVisible = ref(false)

const handleScroll = () => {
  isVisible.value = window.scrollY > 400
}


const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <button
    class="scroll-top"
    :class="{ 'scroll-top--visible': isVisible }"
    @click="scrollToTop"
    aria-label="Наверх"
  >
    ↑
  </button>
</template>
