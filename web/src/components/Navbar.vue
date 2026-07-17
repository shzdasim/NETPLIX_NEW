<template>
  <header class="navbar" :class="{ 'navbar--scrolled': isScrolled }">
    <div class="navbar__inner">
      <div class="navbar__left">
        <RouterLink class="brand" to="/">NETPLIX</RouterLink>
        <nav class="nav">
          <RouterLink class="nav__link" to="/">Home</RouterLink>
          <RouterLink class="nav__link" to="/movies">Movies</RouterLink>
          <RouterLink class="nav__link" to="/series">Series</RouterLink>
          <RouterLink class="nav__link" to="/browse">Browse</RouterLink>
        </nav>
      </div>

      <div class="navbar__right">
        <!-- Netflix Expandable Search Bar -->
        <div class="search-bar-wrapper" :class="{ 'is-open': isSearchOpen }">
          <button class="search-btn" @click="toggleSearch" aria-label="Search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="icon-search">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
          
          <input
            ref="searchInput"
            v-model="searchQuery"
            type="text"
            class="search-input"
            placeholder="Titles, genres, keywords"
            @blur="onSearchBlur"
            @input="onSearchInput"
            @keydown.esc="closeSearch"
          />

          <button v-if="searchQuery" class="clear-btn" @click="clearSearch" aria-label="Clear search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <!-- Profile Avatar -->
        <div class="profile-avatar">
          <img src="https://upload.wikimedia.org/wikipedia/commons/0/0b/Netflix-avatar.png" alt="Profile" />
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()

const isScrolled = ref(false)
const isSearchOpen = ref(false)
const searchQuery = ref('')
const searchInput = ref(null)

function handleScroll() {
  isScrolled.value = window.scrollY > 10
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
  // Sync on initial load
  if (route.query.q) {
    searchQuery.value = route.query.q
    isSearchOpen.value = true
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
})

// Sync search query when route query changes
watch(() => route.query.q, (newQ) => {
  if (newQ !== undefined) {
    searchQuery.value = newQ
    if (newQ && !isSearchOpen.value) {
      isSearchOpen.value = true
    }
  } else {
    searchQuery.value = ''
  }
})

function toggleSearch() {
  if (!isSearchOpen.value) {
    isSearchOpen.value = true
    nextTick(() => {
      searchInput.value?.focus()
    })
  } else if (!searchQuery.value) {
    isSearchOpen.value = false
  }
}

function onSearchBlur() {
  if (!searchQuery.value) {
    isSearchOpen.value = false
  }
}

function onSearchInput() {
  const queryStr = searchQuery.value.trim()
  if (queryStr) {
    router.push({ path: '/search', query: { q: searchQuery.value } })
  } else {
    router.push({ path: '/search', query: {} })
  }
}

function clearSearch() {
  searchQuery.value = ''
  router.push({ path: '/search', query: {} })
  nextTick(() => {
    searchInput.value?.focus()
  })
}

function closeSearch() {
  isSearchOpen.value = false
  searchQuery.value = ''
  if (route.path === '/search') {
    router.push('/')
  }
}
</script>
