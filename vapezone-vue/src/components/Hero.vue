<!-- src/components/Hero.vue -->
<script setup>
const emit = defineEmits(['open-modal'])

const scrollToCatalog = () => {
  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <section class="hero">
    <!-- ПРАВКА 2: .container и .hero__inner разделены на два элемента -->
    <div class="container">
      <div class="hero__inner">
        <div class="hero__content">
          <h1 class="hero__title">Культура пара, которой доверяют</h1>
          <p class="hero__text">
            Устройства, жидкости и аксессуары от проверенных брендов.
            Поможем подобрать то, что подходит именно вам, и доставим по городу за 24 часа.
            Мы за ЗОЖ!
          </p>
          <div class="hero__buttons">
            <a href="#catalog" class="button button--light" @click.prevent="scrollToCatalog">Ассортимент</a>
            <button class="button button--outline" style="border-color:#fff;color:#fff;" @click="emit('open-modal')">
              Оставить заявку
            </button>
          </div>
        </div>
        <img src="/logo.jpg" alt="VapeZone" class="hero__image">
      </div>
    </div>
  </section>
</template>
