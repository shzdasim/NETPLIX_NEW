<template>
  <div class="page page--browse">
    <div class="browse-header">
      <h1 class="title">Browse</h1>
      <p class="subtitle">Explore popular movies and series curated for you.</p>
    </div>

    <ContentRow
      title="Trending Movies"
      mediaType="movie"
      :loading="movieRows.loading"
      :items="movieRows.items"
    />

    <ContentRow
      title="Trending TV"
      mediaType="tv"
      :loading="tvRows.loading"
      :items="tvRows.items"
      :tvSeason="1"
      :tvEpisode="1"
    />
  </div>
</template>

<script setup>
import { onMounted, reactive } from 'vue'
import ContentRow from '../components/ContentRow.vue'
import { tmdbClient } from '../services/tmdbClient'

const posterBase = 'https://image.tmdb.org/t/p/w342'

const movieRows = reactive({ loading: true, items: [] })
const tvRows = reactive({ loading: true, items: [] })

function mapMovie(m) {
  return {
    id: m.id,
    title: m.title || m.name,
    poster_url: m.poster_path ? `${posterBase}${m.poster_path}` : '',
    _release_date: m.release_date || m.first_air_date || '',
    _popularity: m.vote_average || m.popularity || 0,
    _backdrop_path: m.backdrop_path || m.poster_path || '',
    _overview: m.overview || '',
  }
}

onMounted(async () => {
  try {
    const [movies, tv] = await Promise.all([
      tmdbClient.trendingMovie(),
      tmdbClient.trendingTv(),
    ])

    movieRows.items = (movies?.results || []).slice(0, 12).map(mapMovie)
    tvRows.items = (tv?.results || []).slice(0, 12).map(mapMovie)
  } catch (e) {
    console.error(e)
  } finally {
    movieRows.loading = false
    tvRows.loading = false
  }
})
</script>

<style scoped>
.page--browse {
  padding-top: 90px;
  min-height: 100vh;
  background-color: #141414;
}

.browse-header {
  max-width: 1200px;
  margin: 0 auto 20px;
  padding: 0 24px;
}
</style>


