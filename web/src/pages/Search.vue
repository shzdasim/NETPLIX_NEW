<template>
  <div class="page search-page">
    <div class="search-container">
      <div class="search-header">
        <h1 class="title">Search Results</h1>
        <p v-if="query" class="subtitle">
          Showing results for "<span class="query-text">{{ query }}</span>"
        </p>
        <p v-else class="subtitle">
          Type in the search bar above to discover movies and TV series.
        </p>
      </div>

      <!-- Loading State -->
      <div v-if="isLoading" class="loading-container">
        <div class="spinner"></div>
        <p>Searching NetPlix catalogue...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="query && results.length === 0" class="empty-results">
        <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
        <h3>No results found for "{{ query }}"</h3>
        <p>Try checking your spelling or looking for alternative keywords.</p>
      </div>

      <!-- Results Grid -->
      <div v-else-if="results.length > 0" class="cards-grid">
        <MediaCard
          v-for="item in results"
          :key="`${item.mediaType}-${item.id}`"
          :mediaType="item.mediaType"
          :id="item.id"
          :title="item.title"
          :posterUrl="item.poster_url"
          :releaseDate="item._release_date"
          :overview="item._overview"
          :rating="item._popularity"
          :backdropUrl="item._backdrop_path ? `https://image.tmdb.org/t/p/w780${item._backdrop_path}` : ''"
          class="cards-grid__item"
        />
      </div>

      <!-- Suggest popular titles if empty / no query -->
      <div v-if="!query || results.length === 0" class="recommendations-section">
        <h2 class="recommendations-title">Popular Choices on NetPlix</h2>
        <div v-if="popularLoading" class="loading-container">
          <div class="spinner spinner-small"></div>
        </div>
        <div v-else class="cards-grid">
          <MediaCard
            v-for="item in popularSuggestions"
            :key="`popular-${item.mediaType}-${item.id}`"
            :mediaType="item.mediaType"
            :id="item.id"
            :title="item.title"
            :posterUrl="item.poster_url"
            :releaseDate="item._release_date"
            :overview="item._overview"
            :rating="item._popularity"
            :backdropUrl="item._backdrop_path ? `https://image.tmdb.org/t/p/w780${item._backdrop_path}` : ''"
            class="cards-grid__item"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { tmdbClient } from '../services/tmdbClient'
import MediaCard from '../components/MediaCard.vue'

const route = useRoute()
const posterBase = 'https://image.tmdb.org/t/p/w342'

const query = computed(() => route.query.q || '')
const isLoading = ref(false)
const results = ref([])

const popularLoading = ref(false)
const popularSuggestions = ref([])

function mapItem(item, type) {
  return {
    id: item.id,
    mediaType: type,
    title: item.title || item.name || 'Untitled',
    poster_url: item.poster_path ? `${posterBase}${item.poster_path}` : '',
    _release_date: item.release_date || item.first_air_date || '',
    _popularity: item.vote_average || item.popularity || 0,
    _backdrop_path: item.backdrop_path || item.poster_path || '',
    _overview: item.overview || '',
  }
}

async function performSearch() {
  const qStr = query.value.trim()
  if (!qStr) {
    results.value = []
    return
  }

  isLoading.value = true
  try {
    const [movieRes, tvRes] = await Promise.allSettled([
      tmdbClient.searchMovie({ q: qStr }),
      tmdbClient.searchTv({ q: qStr })
    ])

    const movies = movieRes.status === 'fulfilled' ? (movieRes.value.results || []).map(m => mapItem(m, 'movie')) : []
    const tvs = tvRes.status === 'fulfilled' ? (tvRes.value.results || []).map(t => mapItem(t, 'tv')) : []

    // Merge and sort by popularity/vote average combined metric (or raw popularity)
    const combined = [...movies, ...tvs]
    combined.sort((a, b) => b._popularity - a._popularity)

    results.value = combined
  } catch (err) {
    console.error('Error performing search:', err)
  } finally {
    isLoading.value = false
  }
}

async function loadPopularSuggestions() {
  popularLoading.value = true
  try {
    const [movieRes, tvRes] = await Promise.allSettled([
      tmdbClient.popularMovies(),
      tmdbClient.popularTv()
    ])

    const movies = movieRes.status === 'fulfilled' ? (movieRes.value.results || []).slice(0, 5).map(m => mapItem(m, 'movie')) : []
    const tvs = tvRes.status === 'fulfilled' ? (tvRes.value.results || []).slice(0, 5).map(t => mapItem(t, 'tv')) : []

    const combined = [...movies, ...tvs]
    combined.sort(() => Math.random() - 0.5) // Shuffle a bit for interest
    popularSuggestions.value = combined.slice(0, 10)
  } catch (err) {
    console.error('Error loading suggestions:', err)
  } finally {
    popularLoading.value = false
  }
}

watch(query, () => {
  performSearch()
})

onMounted(() => {
  performSearch()
  loadPopularSuggestions()
})
</script>

<style scoped>
.search-page {
  min-height: 100vh;
  background-color: #141414;
  color: #fff;
  padding-top: 100px; /* Spacer for fixed header */
}

.search-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px 40px;
}

.search-header {
  margin-bottom: 30px;
}

.query-text {
  color: #00ff9d;
  font-weight: 700;
}

.loading-container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 60px 0;
  gap: 16px;
  color: #aaaaaa;
  font-size: 14px;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(255, 255, 255, 0.1);
  border-left-color: #00ff9d;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.spinner-small {
  width: 30px;
  height: 30px;
  border-width: 3px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-results {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 60px 20px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  margin-bottom: 40px;
}

.empty-icon {
  width: 64px;
  height: 64px;
  color: #555;
  margin-bottom: 16px;
}

.empty-results h3 {
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 8px;
}

.empty-results p {
  font-size: 14px;
  color: #aaaaaa;
  margin: 0;
  max-width: 400px;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 16px;
}

.cards-grid__item {
  width: 100%;
}

.recommendations-section {
  margin-top: 60px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 40px;
}

.recommendations-title {
  font-size: 22px;
  font-weight: 800;
  margin: 0 0 24px;
  color: #ffffff;
}

@media (max-width: 1100px) {
  .cards-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .cards-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
