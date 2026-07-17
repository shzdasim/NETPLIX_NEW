<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Navbar from './components/Navbar.vue'
import DetailModal from './components/DetailModal.vue'

const route = useRoute()
const isWatchPage = computed(() => route.path.startsWith('/watch'))
</script>

<template>
  <div class="app">
    <Navbar v-if="!isWatchPage" />
    <RouterView />
    <DetailModal />
  </div>
</template>

