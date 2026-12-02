<!-- src/views/HomeView.vue -->
<script setup>
import { ref } from 'vue'
import Header from '../components/Header.vue'
import Hero from '../components/Hero.vue'
import Advantages from '../components/Advantages.vue'
import Assortment from '../components/Assortment.vue'
import Steps from '../components/Steps.vue'
import Reviews from '../components/Reviews.vue'
import Gallery from '../components/Gallery.vue'
import FAQ from '../components/FAQ.vue'
import OrderForm from '../components/OrderForm.vue'
import Footer from '../components/Footer.vue'
import Modal from '../components/Modal.vue'
import ScrollTop from '../components/ScrollTop.vue'

// Задание 1: импорт обоих массивов из data.js
import { items, reviews } from '../data.js'

const isModalOpen = ref(false)




const activeItems = items.filter(item => item.isActive)


const sortedItems = [...items].sort((a, b) => b.year - a.year)


const totalCount = items.length

const activeCount = activeItems.length


console.log('Всего элементов:', totalCount)
console.log('Актуальных элементов:', activeCount)
console.log('Отсортированный список (по году):', sortedItems)


const displayItems = sortedItems
const displayReviews = reviews
</script>

<template>
  <div>
    <Header @open-modal="isModalOpen = true" />
    <main>
      <Hero @open-modal="isModalOpen = true" />
      <Advantages />

      <Assortment :items="displayItems" />
      <Steps />

      <Reviews :reviews="displayReviews" />
      <Gallery />
      <FAQ />
      <OrderForm />
    </main>
    <Footer />
    <Modal :is-open="isModalOpen" @close="isModalOpen = false" />
    <ScrollTop />
  </div>
</template>
