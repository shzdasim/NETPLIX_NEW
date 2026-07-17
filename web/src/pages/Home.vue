<template>
  <div class="page page--home">
    <!-- Featured Billboard Banner -->
    <div class="hero hero--featured" aria-label="Featured content slider">
      <div class="hero__shade" />

      <!-- Slides Container -->
      <div class="hero__slides" :style="slidesStyle">
        <div
          v-for="(s, idx) in slides"
          :key="`${s.mediaType}-${s.id}-${idx}`"
          class="hero__slide"
          :class="{ 'is-active': idx === activeSlideIndex }"
          :style="getSlideStyle(s)"
        />
      </div>

      <!-- Billboard Content (Lower-aligned, styled precisely like Netflix) -->
      <div class="hero__content">
        <!-- Netflix Brand Badge -->
        <div class="hero__badge">
          <span class="hero__badge-n">N</span>
          <span class="hero__badge-text">{{ featured.mediaType === 'movie' ? 'F I L M' : 'S E R I E S' }}</span>
        </div>

        <h2 class="hero__headline">{{ featured.title }}</h2>
        <p class="hero__sub">{{ featured.overview }}</p>

        <!-- Dynamic Flat Action Buttons with Custom SVGs -->
        <div class="hero__actions">
          <RouterLink class="button--netflix-play" :to="featuredPlayTo">
            <svg viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
            Play
          </RouterLink>

          <button class="button--netflix-info" @click="openFeaturedModal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            More Info
          </button>
        </div>
      </div>

      <!-- Minimal, non-intrusive full-height hover arrows -->
      <button
        class="hero__arrow hero__arrow--left"
        type="button"
        aria-label="Previous slide"
        @click="goPrev"
      >
        ‹
      </button>

      <button
        class="hero__arrow hero__arrow--right"
        type="button"
        aria-label="Next slide"
        @click="goNext"
      >
        ›
      </button>

      <!-- Netflix-style line progress indicators -->
      <div class="hero__progress" aria-label="Slide selector">
        <button
          v-for="(_, idx) in slides"
          :key="idx"
          type="button"
          class="hero__dot"
          :class="{ 'is-active': idx === activeSlideIndex }"
          :aria-label="`Go to slide ${idx + 1}`"
          @click="goTo(idx)"
        />
      </div>
    </div>

    <!-- Rows Section (layered to overlap the bottom of the billboard) -->
    <div class="home__rows">
      <ContentRow
        title="Trending Movies"
        mediaType="movie"
        :loading="rowsState.trendingMovies.loading"
        :items="rowsState.trendingMovies.items"
      />

      <ContentRow
        title="Trending TV Shows"
        mediaType="tv"
        :loading="rowsState.trendingTv.loading"
        :items="rowsState.trendingTv.items"
        :tvSeason="1"
        :tvEpisode="1"
      />

      <ContentRow
        title="Popular Movies"
        mediaType="movie"
        :loading="rowsState.popularMovies.loading"
        :items="rowsState.popularMovies.items"
      />

      <ContentRow
        title="Popular TV Shows"
        mediaType="tv"
        :loading="rowsState.popularTv.loading"
        :items="rowsState.popularTv.items"
        :tvSeason="1"
        :tvEpisode="1"
      />

      <ContentRow
        title="Upcoming Movies"
        mediaType="movie"
        :loading="rowsState.upcomingMovies.loading"
        :items="rowsState.upcomingMovies.items"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, reactive, ref } from 'vue'

import { tmdbClient } from '../services/tmdbClient'
import ContentRow from '../components/ContentRow.vue'
import { modalService } from '../services/modalService'

const posterBase = 'https://image.tmdb.org/t/p/w342'
const backdropBase = 'https://image.tmdb.org/t/p/original'

const rowsState = reactive({
  trendingMovies: { loading: true, items: [] },
  trendingTv: { loading: true, items: [] },
  popularMovies: { loading: true, items: [] },
  popularTv: { loading: true, items: [] },
  upcomingMovies: { loading: true, items: [] },
})

const slides = reactive([])
const activeSlideIndex = ref(0)

const featured = reactive({
  mediaType: 'movie',
  id: null,
  title: 'Loading...',
  overview: '',
  backdropPath: '',
})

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

function mapFeatured(m, mediaType) {
  return {
    mediaType,
    id: m?.id ?? null,
    title: m?.title || m?.name || 'Untitled',
    overview: m?.overview || ' ',
    backdropPath: m?.backdrop_path || m?.poster_path || '',
  }
}

const slidesStyle = computed(() => ({
  transform: `translateX(${-activeSlideIndex.value * 100}%)`,
}))

function getSlideStyle(s) {
  const backdropPath = s?.backdropPath
  if (!backdropPath) return {}
  const url = backdropPath.startsWith('http')
    ? backdropPath
    : `${backdropBase}${backdropPath}`
  return { backgroundImage: `url(${url})` }
}

function goPrev() {
  if (!slides.length) return
  activeSlideIndex.value = (activeSlideIndex.value - 1 + slides.length) % slides.length
  Object.assign(featured, slides[activeSlideIndex.value])
}

function goNext() {
  if (!slides.length) return
  activeSlideIndex.value = (activeSlideIndex.value + 1) % slides.length
  Object.assign(featured, slides[activeSlideIndex.value])
}

function goTo(idx) {
  if (!slides.length) return
  const next = ((idx % slides.length) + slides.length) % slides.length
  activeSlideIndex.value = next
  Object.assign(featured, slides[activeSlideIndex.value])
}

const featuredPlayTo = computed(() => {
  if (!featured.id) return ''
  if (featured.mediaType === 'movie') {
    return `/watch/movie/${featured.id}?autoplay=true&colour=00ff9d`
  }
  return `/watch/tv/${featured.id}?season=1&episode=1&autoplay=true&colour=00ff9d`
})

function openFeaturedModal() {
  if (featured.id) {
    modalService.open(featured.id, featured.mediaType)
  }
}

onMounted(async () => {
  try {
    const [trendingM, trendingT, popularM, popularT, upcomingM] = await Promise.all([
      tmdbClient.trendingMovie(),
      tmdbClient.trendingTv(),
      tmdbClient.popularMovies(),
      tmdbClient.popularTv(),
      tmdbClient.upcomingMovies(),
    ])

    const trendMResults = trendingM?.results || []
    const trendTResults = trendingT?.results || []
    const popMResults = popularM?.results || []
    const popTResults = popularT?.results || []
    const upMResults = upcomingM?.results || []

    rowsState.trendingMovies.items = trendMResults.slice(0, 12).map(mapMovie)
    rowsState.trendingTv.items = trendTResults.slice(0, 12).map(mapMovie)
    rowsState.popularMovies.items = popMResults.slice(0, 12).map(mapMovie)
    rowsState.popularTv.items = popTResults.slice(0, 12).map(mapMovie)
    rowsState.upcomingMovies.items = upMResults.slice(0, 12).map(mapMovie)

    // Build a curated slide deck mixing top trending Movies & TV
    const deck = []
    for (const m of trendMResults.slice(0, 3)) deck.push(mapFeatured(m, 'movie'))
    for (const t of trendTResults.slice(0, 2)) deck.push(mapFeatured(t, 'tv'))

    slides.splice(0, slides.length, ...deck)

    if (slides.length) {
      Object.assign(featured, slides[0])
    }

    // Auto-rotate the billboard content
    const interval = setInterval(() => {
      if (!slides.length) return
      activeSlideIndex.value = (activeSlideIndex.value + 1) % slides.length
      Object.assign(featured, slides[activeSlideIndex.value])
    }, 8000)

    onBeforeUnmount(() => clearInterval(interval))

  } catch (e) {
    console.error('Error fetching Home page TMDb rows:', e)
  } finally {
    rowsState.trendingMovies.loading = false
    rowsState.trendingTv.loading = false
    rowsState.popularMovies.loading = false
    rowsState.popularTv.loading = false
    rowsState.upcomingMovies.loading = false
  }
})
</script>

<style scoped>
.page--home {
  background-color: #141414;
  min-height: 100vh;
}

.home__rows {
  position: relative;
  margin-top: -110px;
  z-index: 10;
  padding-bottom: 60px;
  background: linear-gradient(to bottom, rgba(20, 20, 20, 0) 0%, #141414 70px);
}

@media (max-width: 768px) {
  .home__rows {
    margin-top: -50px;
  }
}

/* Custom Netflix Action Buttons */
.button--netflix-play {
  background-color: #ffffff;
  color: #000000;
  border: none;
  font-weight: 700;
  font-size: clamp(13px, 1.2vw, 16px);
  padding: 10px clamp(18px, 1.8vw, 26px);
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.15s ease;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
  text-decoration: none;
}

.button--netflix-play:hover {
  background-color: rgba(255, 255, 255, 0.75);
  transform: scale(1.02);
}

.button--netflix-play:active {
  transform: scale(0.98);
}

.button--netflix-play svg {
  width: clamp(16px, 1.5vw, 22px);
  height: clamp(16px, 1.5vw, 22px);
  fill: currentColor;
}

.button--netflix-info {
  background-color: rgba(109, 109, 110, 0.7);
  color: #ffffff;
  border: none;
  font-weight: 700;
  font-size: clamp(13px, 1.2vw, 16px);
  padding: 10px clamp(18px, 1.8vw, 26px);
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.15s ease;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
}

.button--netflix-info:hover {
  background-color: rgba(109, 109, 110, 0.4);
  transform: scale(1.02);
}

.button--netflix-info:active {
  transform: scale(0.98);
}

.button--netflix-info svg {
  width: clamp(16px, 1.5vw, 22px);
  height: clamp(16px, 1.5vw, 22px);
  stroke: currentColor;
}
</style>
