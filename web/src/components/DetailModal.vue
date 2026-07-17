<template>
  <div
    v-if="modalService.state.isOpen"
    class="modal-overlay"
    @click="closeModal"
  >
    <div class="modal-container" @click.stop>
      <!-- Close Button -->
      <button class="modal-close-btn" @click="closeModal" aria-label="Close modal">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      <!-- Loading State -->
      <div v-if="isLoading" class="modal-loading">
        <div class="spinner"></div>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="modal-error">
        <p>Could not load details: {{ error }}</p>
        <button class="btn btn--retry" @click="fetchDetails">Retry</button>
      </div>

      <!-- Content -->
      <div v-else-if="details" class="modal-content">
        <!-- Hero/Banner Section -->
        <div class="modal-hero">
          <!-- Trailer or Backdrop -->
          <div class="modal-media-wrapper">
            <iframe
              v-if="trailerUrl && isPlayingTrailer"
              :src="trailerUrl"
              class="modal-trailer-iframe"
              allow="autoplay; encrypted-media"
              frameborder="0"
              allowfullscreen
            ></iframe>
            <img
              v-else
              :src="backdropUrl"
              :alt="title"
              class="modal-hero-img"
            />
            <div class="modal-hero-gradient"></div>
          </div>

          <!-- Hero Action Controls -->
          <div class="modal-hero-info">
            <h1 class="modal-hero-title">{{ title }}</h1>
            <p v-if="details.tagline" class="modal-hero-tagline">"{{ details.tagline }}"</p>
            
            <div class="modal-hero-actions">
              <RouterLink
                :to="playRoute"
                class="modal-play-btn"
                @click="closeModal"
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Play
              </RouterLink>

              <!-- Trailer toggle (Play Trailer/Back to Poster) -->
              <button
                v-if="trailerUrl"
                class="modal-control-btn"
                @click="isPlayingTrailer = !isPlayingTrailer"
                :title="isPlayingTrailer ? 'Show image' : 'Watch trailer'"
              >
                <svg v-if="isPlayingTrailer" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  <path d="M9 10h6v4H9z" />
                </svg>
                <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polygon points="5 3 19 12 5 21 5 3" fill="currentColor"/>
                </svg>
                {{ isPlayingTrailer ? 'Pause Trailer' : 'Play Trailer' }}
              </button>
            </div>
          </div>
        </div>

        <!-- Details Body -->
        <div class="modal-body">
          <div class="modal-grid">
            <!-- Left: Primary Details -->
            <div class="modal-primary">
              <div class="modal-meta-row">
                <span class="modal-match">{{ matchScore }}% Match</span>
                <span class="modal-year">{{ releaseYear }}</span>
                <span class="modal-badge">{{ mediaType === 'movie' ? 'Movie' : 'TV Series' }}</span>
                <span v-if="durationText" class="modal-duration">{{ durationText }}</span>
                <span class="modal-quality">HD</span>
                <span class="modal-quality">5.1</span>
              </div>

              <p class="modal-overview">{{ details.overview || 'No overview available.' }}</p>
            </div>

            <!-- Right: Secondary Metadata -->
            <div class="modal-secondary">
              <div class="meta-item" v-if="castList">
                <span class="meta-label">Cast:</span>
                <span class="meta-value">{{ castList }}</span>
              </div>
              <div class="meta-item" v-if="genreList">
                <span class="meta-label">Genres:</span>
                <span class="meta-value">{{ genreList }}</span>
              </div>
              <div class="meta-item" v-if="details.vote_average">
                <span class="meta-label">Rating:</span>
                <span class="meta-value text-yellow-400">★ {{ details.vote_average.toFixed(1) }}/10</span>
              </div>
            </div>
          </div>

          <!-- TV Shows: Seasons & Episodes -->
          <div v-if="mediaType === 'tv'" class="modal-episodes-section">
            <div class="episodes-header">
              <h2>Episodes</h2>
              
              <!-- Season Selector -->
              <div class="season-selector-wrapper" v-if="seasons.length > 1">
                <select v-model="selectedSeasonNumber" class="season-select" @change="fetchSeasonEpisodes">
                  <option
                    v-for="s in seasons"
                    :key="s.season_number"
                    :value="s.season_number"
                  >
                    {{ s.name }} ({{ s.episode_count }} Episodes)
                  </option>
                </select>
              </div>
            </div>

            <!-- Episodes Loading -->
            <div v-if="isLoadingEpisodes" class="episodes-loading">
              <div class="spinner spinner-small"></div>
            </div>

            <!-- Episodes List -->
            <div v-else class="episodes-list">
              <div
                v-for="ep in episodes"
                :key="ep.id"
                class="episode-row"
                @click="playEpisode(ep.episode_number)"
              >
                <div class="episode-index">{{ ep.episode_number }}</div>
                <div class="episode-thumb-container">
                  <img
                    :src="getEpisodeThumb(ep.still_path)"
                    :alt="ep.name"
                    class="episode-thumb"
                  />
                  <div class="episode-play-overlay">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
                <div class="episode-details">
                  <div class="episode-title-row">
                    <span class="episode-name">{{ ep.name }}</span>
                    <span class="episode-runtime" v-if="ep.runtime">{{ ep.runtime }}m</span>
                  </div>
                  <p class="episode-overview">{{ ep.overview || 'No description available.' }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Similar Items / "More Like This" Recommendations -->
          <div v-if="recommendations.length > 0" class="modal-recommendations">
            <h2>More Like This</h2>
            <div class="recommendations-grid">
              <div
                v-for="rec in recommendations"
                :key="rec.id"
                class="rec-card"
                @click="openRecommendedItem(rec)"
              >
                <div class="rec-card__media">
                  <img
                    :src="getBackdropPath(rec.backdrop_path || rec.poster_path)"
                    :alt="rec.title || rec.name"
                    class="rec-card__img"
                  />
                  <div class="rec-card__play">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
                <div class="rec-card__content">
                  <div class="rec-card__meta">
                    <span class="rec-card__match">{{ 85 + (rec.id % 15) }}% Match</span>
                    <span class="rec-card__year">{{ (rec.release_date || rec.first_air_date || '').split('-')[0] }}</span>
                  </div>
                  <h3 class="rec-card__title">{{ rec.title || rec.name }}</h3>
                  <p class="rec-card__overview">{{ truncateText(rec.overview, 120) }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { modalService } from '../services/modalService'
import { tmdbClient } from '../services/tmdbClient'

const router = useRouter()

const isLoading = ref(false)
const error = ref(null)
const details = ref(null)
const isPlayingTrailer = ref(true)

// TV show episode properties
const selectedSeasonNumber = ref(1)
const isLoadingEpisodes = ref(false)
const episodes = ref([])

// Recommendations
const recommendations = ref([])

// Active states from service
const mediaId = computed(() => modalService.state.mediaId)
const mediaType = computed(() => modalService.state.mediaType)

// Main Title
const title = computed(() => {
  if (!details.value) return ''
  return details.value.title || details.value.name
})

// Play Route
const playRoute = computed(() => {
  if (!mediaId.value) return ''
  if (mediaType.value === 'movie') {
    return `/watch/movie/${mediaId.value}?autoplay=true&colour=00ff9d`
  }
  return `/watch/tv/${mediaId.value}?season=${selectedSeasonNumber.value}&episode=1&autoplay=true&colour=00ff9d`
})

// Release Year
const releaseYear = computed(() => {
  if (!details.value) return ''
  const dateStr = details.value.release_date || details.value.first_air_date || ''
  return dateStr.split('-')[0] || ''
})

// Backdrop Image
const backdropUrl = computed(() => {
  if (!details.value) return ''
  const path = details.value.backdrop_path || details.value.poster_path
  if (!path) return '/web/src/assets/hero.png'
  return `https://image.tmdb.org/t/p/w1280${path}`
})

// Runtime / Seasons counts
const durationText = computed(() => {
  if (!details.value) return ''
  if (mediaType.value === 'movie') {
    const runtime = details.value.runtime
    if (!runtime) return ''
    const hrs = Math.floor(runtime / 60)
    const mins = runtime % 60
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
  } else {
    const seasonsCount = details.value.number_of_seasons
    if (!seasonsCount) return ''
    return seasonsCount === 1 ? '1 Season' : `${seasonsCount} Seasons`
  }
})

// Trailer URL (Muted YouTube embed loop)
const trailerUrl = computed(() => {
  if (!details.value || !details.value.videos || !details.value.videos.results) return null
  const vids = details.value.videos.results
  // Prefer official trailer
  let trailer = vids.find(v => v.site === 'YouTube' && v.type === 'Trailer' && v.official)
  if (!trailer) {
    trailer = vids.find(v => v.site === 'YouTube' && v.type === 'Trailer')
  }
  if (!trailer) {
    trailer = vids.find(v => v.site === 'YouTube' && (v.type === 'Teaser' || v.type === 'Clip'))
  }
  if (!trailer) return null
  return `https://www.youtube.com/embed/${trailer.key}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&loop=1&playlist=${trailer.key}&iv_load_policy=3&playsinline=1&enablejsapi=1`
})

// Cast List
const castList = computed(() => {
  if (!details.value || !details.value.credits || !details.value.credits.cast) return ''
  return details.value.credits.cast
    .slice(0, 5)
    .map(c => c.name)
    .join(', ')
})

// Genre List
const genreList = computed(() => {
  if (!details.value || !details.value.genres) return ''
  return details.value.genres.map(g => g.name).join(', ')
})

// Match Score
const matchScore = computed(() => {
  if (!details.value) return 94
  const rating = details.value.vote_average
  if (rating) return Math.round(rating * 10)
  return 90 + (Number(mediaId.value || 0) % 10)
})

// Seasons array for TV Shows
const seasons = computed(() => {
  if (!details.value || !details.value.seasons) return []
  // Filter out season 0 (Specials) if it exists, or display if there is only Season 0
  const list = details.value.seasons.filter(s => s.season_number > 0)
  if (list.length === 0 && details.value.seasons.length > 0) {
    return details.value.seasons
  }
  return list
})

// Close function
function closeModal() {
  isPlayingTrailer.value = false
  modalService.close()
}

// Play specific episode
function playEpisode(epNum) {
  closeModal()
  router.push(`/watch/tv/${mediaId.value}?season=${selectedSeasonNumber.value}&episode=${epNum}&autoplay=true&colour=00ff9d`)
}

// Open another item from the recommendations
function openRecommendedItem(item) {
  // Reset
  details.value = null
  episodes.value = []
  recommendations.value = []
  isPlayingTrailer.value = true
  
  // Open new
  modalService.open(item.id, item.media_type || mediaType.value)
}

// Helpers
function getEpisodeThumb(path) {
  if (!path) return backdropUrl.value
  return `https://image.tmdb.org/t/p/w300${path}`
}

function getBackdropPath(path) {
  if (!path) return '/web/src/assets/hero.png'
  return `https://image.tmdb.org/t/p/w500${path}`
}

function truncateText(text, limit) {
  if (!text) return ''
  if (text.length <= limit) return text
  return text.substring(0, limit) + '...'
}

// Fetch Full Details
async function fetchDetails() {
  if (!mediaId.value) return
  
  isLoading.value = true
  error.value = null
  isPlayingTrailer.value = true
  details.value = null
  episodes.value = []
  recommendations.value = []
  
  try {
    let data
    if (mediaType.value === 'movie') {
      data = await tmdbClient.movieDetails({ id: mediaId.value })
    } else {
      data = await tmdbClient.tvDetails({ id: mediaId.value })
    }
    
    details.value = data
    
    // Set default season
    if (mediaType.value === 'tv') {
      const activeSeasons = seasons.value
      if (activeSeasons.length > 0) {
        selectedSeasonNumber.value = activeSeasons[0].season_number
        await fetchSeasonEpisodes()
      }
    }

    // Try fetching recommendations or fallback to popular
    try {
      // Simple logic to find recommendations if any exist on data, or mock based on genres
      // TMDb details appending recommendations is better, but we can do a fallback
      const list = mediaType.value === 'movie' 
        ? await tmdbClient.popularMovies() 
        : await tmdbClient.popularTv()
      
      // Shuffle/filter items that aren't the current one to show unique suggestions
      recommendations.value = list.results
        .filter(item => item.id !== Number(mediaId.value))
        .slice(0, 6)
    } catch (recErr) {
      console.warn('Failed to load similar recommendations', recErr)
    }
    
  } catch (err) {
    console.error('Error fetching details:', err)
    error.value = err.message || 'An error occurred'
  } finally {
    isLoading.value = false
  }
}

// Fetch Season Episodes
async function fetchSeasonEpisodes() {
  if (!mediaId.value || mediaType.value !== 'tv') return
  
  isLoadingEpisodes.value = true
  try {
    const data = await tmdbClient.tvSeason({
      id: mediaId.value,
      seasonNumber: selectedSeasonNumber.value
    })
    episodes.value = data.episodes || []
  } catch (err) {
    console.error('Error fetching season episodes:', err)
  } finally {
    isLoadingEpisodes.value = false
  }
}

// Watchers
watch([mediaId, mediaType], () => {
  if (modalService.state.isOpen) {
    fetchDetails()
  }
}, { immediate: true })
</script>

<style scoped>
/* Modal overlay transitions */
.modal-overlay {
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.85);
  display: flex;
  justify-content: center;
  align-items: start;
  overflow-y: auto;
  z-index: 9999;
  padding: 40px 10px;
  backdrop-filter: blur(4px);
}

.modal-container {
  position: relative;
  width: 100%;
  max-width: 850px;
  background-color: #181818;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8);
  border: 1px solid #2f2f2f;
  margin-bottom: 40px;
  animation: modalEnter 350ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes modalEnter {
  from {
    opacity: 0;
    transform: scale(0.9) translateY(40px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.modal-close-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  background: #181818;
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #ffffff;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 100;
  transition: all 150ms ease;
}

.modal-close-btn:hover {
  background: #ffffff;
  color: #141414;
  transform: scale(1.1);
}

.modal-close-btn svg {
  width: 18px;
  height: 18px;
}

.modal-loading,
.modal-error {
  min-height: 400px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #fff;
  gap: 16px;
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

.modal-hero {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #000;
}

.modal-media-wrapper {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.modal-trailer-iframe {
  width: 100%;
  height: 100%;
  border: none;
  pointer-events: none;
  transform: scale(1.35); /* Zoom in to crop out black bars / YouTube logos on autoplay */
}

.modal-hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.modal-hero-gradient {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, #181818 0%, rgba(24, 24, 24, 0.8) 25%, rgba(24, 24, 24, 0) 65%);
}

.modal-hero-info {
  position: absolute;
  bottom: 30px;
  left: 40px;
  right: 40px;
  z-index: 10;
  color: #fff;
}

.modal-hero-title {
  font-size: 32px;
  font-weight: 850;
  margin: 0 0 6px 0;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.8);
}

.modal-hero-tagline {
  font-size: 14px;
  font-style: italic;
  color: rgba(255, 255, 255, 0.8);
  margin: 0 0 16px 0;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
}

.modal-hero-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.modal-play-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background-color: #ffffff;
  color: #000000;
  padding: 10px 24px;
  border-radius: 4px;
  font-weight: 800;
  font-size: 14px;
  text-decoration: none;
  transition: all 150ms ease;
  box-shadow: 0 4px 6px rgba(0,0,0,0.3);
}

.modal-play-btn:hover {
  background-color: rgba(255, 255, 255, 0.85);
  transform: scale(1.03);
}

.modal-play-btn svg {
  width: 18px;
  height: 18px;
}

.modal-control-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background-color: rgba(109, 109, 110, 0.7);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.2);
  padding: 10px 20px;
  border-radius: 4px;
  font-weight: 800;
  font-size: 14px;
  cursor: pointer;
  transition: all 150ms ease;
}

.modal-control-btn:hover {
  background-color: rgba(109, 109, 110, 0.9);
  border-color: #fff;
  transform: scale(1.03);
}

.modal-control-btn svg {
  width: 16px;
  height: 16px;
}

.modal-body {
  padding: 20px 40px 40px;
  color: #fff;
  background-color: #181818;
}

.modal-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 40px;
  margin-bottom: 40px;
}

.modal-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 16px;
}

.modal-match {
  color: #46d369;
}

.modal-year {
  color: #ffffff;
}

.modal-badge {
  color: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  padding: 1px 6px;
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 3px;
  text-transform: uppercase;
}

.modal-duration {
  color: #ffffff;
}

.modal-quality {
  font-size: 10px;
  padding: 1px 4px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 3px;
  color: rgba(255, 255, 255, 0.6);
  font-weight: 800;
}

.modal-overview {
  font-size: 15px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
}

.modal-secondary {
  display: flex;
  flex-direction: column;
  gap: 14px;
  font-size: 13px;
}

.meta-item {
  line-height: 1.4;
}

.meta-label {
  color: #808080;
  margin-right: 6px;
}

.meta-value {
  color: #ffffff;
}

/* TV Episodes Styling */
.modal-episodes-section {
  border-top: 1px solid #333333;
  padding-top: 30px;
  margin-bottom: 40px;
}

.episodes-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.episodes-header h2 {
  font-size: 22px;
  font-weight: 800;
  margin: 0;
}

.season-select {
  background-color: #242424;
  color: #ffffff;
  border: 1px solid #3d3d3d;
  padding: 8px 16px;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  outline: none;
}

.season-select:focus {
  border-color: #fff;
}

.episodes-loading {
  display: flex;
  justify-content: center;
  padding: 40px;
}

.episodes-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  background-color: rgba(255, 255, 255, 0.03);
  border-radius: 6px;
  overflow: hidden;
}

.episode-row {
  display: grid;
  grid-template-columns: 40px 150px 1fr;
  align-items: center;
  gap: 20px;
  padding: 16px 20px;
  border-bottom: 1px solid #2d2d2d;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.episode-row:last-child {
  border-bottom: none;
}

.episode-row:hover {
  background-color: rgba(255, 255, 255, 0.08);
}

.episode-index {
  font-size: 18px;
  font-weight: 700;
  color: #808080;
  text-align: center;
}

.episode-thumb-container {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 4px;
  overflow: hidden;
  background: #111;
}

.episode-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.episode-play-overlay {
  position: absolute;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 150ms ease;
}

.episode-row:hover .episode-play-overlay {
  opacity: 1;
}

.episode-play-overlay svg {
  width: 24px;
  height: 24px;
  color: #fff;
}

.episode-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.episode-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 800;
  font-size: 14px;
}

.episode-name {
  color: #ffffff;
}

.episode-runtime {
  color: #808080;
  font-size: 13px;
}

.episode-overview {
  font-size: 12px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.7);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Recommendations styling */
.modal-recommendations {
  border-top: 1px solid #333333;
  padding-top: 30px;
}

.modal-recommendations h2 {
  font-size: 22px;
  font-weight: 800;
  margin: 0 0 24px 0;
}

.recommendations-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

@media (max-width: 768px) {
  .recommendations-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .modal-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }
}

@media (max-width: 500px) {
  .recommendations-grid {
    grid-template-columns: 1fr;
  }
  .episode-row {
    grid-template-columns: 1fr;
    gap: 10px;
    padding: 12px;
    text-align: center;
  }
  .episode-index {
    display: none;
  }
}

.rec-card {
  background-color: #2f2f2f;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 180ms ease, background-color 180ms ease;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.rec-card:hover {
  transform: translateY(-4px);
  background-color: #3d3d3d;
}

.rec-card__media {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
}

.rec-card__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.rec-card__play {
  position: absolute;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 150ms ease;
}

.rec-card:hover .rec-card__play {
  opacity: 1;
}

.rec-card__play svg {
  width: 32px;
  height: 32px;
  color: #ffffff;
}

.rec-card__content {
  padding: 16px;
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rec-card__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 700;
}

.rec-card__match {
  color: #46d369;
}

.rec-card__year {
  color: rgba(255, 255, 255, 0.6);
}

.rec-card__title {
  font-size: 14px;
  font-weight: 800;
  margin: 0;
  color: #ffffff;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.rec-card__overview {
  font-size: 11px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.7);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
