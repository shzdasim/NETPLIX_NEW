<template>
  <div
    class="watch-page"
    @mousemove="triggerControls"
    @touchstart="triggerControls"
  >
    <!-- Top HUD Overlay (Auto-hides) -->
    <transition name="fade-hud">
      <div v-show="showControls || isDrawerOpen" class="watch-hud-top">
        <div class="hud-inner">
          <!-- Netflix Back Button -->
          <button class="hud-back-btn" @click="goBack" aria-label="Go back">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="icon-back">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            <span class="back-text">Back to Browse</span>
          </button>

          <!-- Current Title Metadata -->
          <div class="hud-meta">
            <h1 class="hud-title">{{ mediaTitle }}</h1>
            <span v-if="mediaSubtitle" class="hud-subtitle">{{ mediaSubtitle }}</span>
            <span v-else-if="releaseYear" class="hud-year">({{ releaseYear }})</span>
          </div>

          <!-- Top-right action: Episodes list (only for TV) -->
          <div class="hud-actions">
            <button
              v-if="type === 'tv'"
              class="hud-action-btn"
              :class="{ 'is-active': isDrawerOpen }"
              @click="toggleDrawer"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon-episodes">
                <rect x="3" y="3" width="7" height="9" />
                <rect x="14" y="3" width="7" height="5" />
                <rect x="14" y="12" width="7" height="9" />
                <rect x="3" y="16" width="7" height="5" />
              </svg>
              Episodes
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Invisible HUD Top Trigger Zone (re-shows HUD even if mouse is over iframe) -->
    <div class="hud-trigger-top" />

    <!-- Core Player Frame -->
    <div class="watch-player-container">
      <div v-if="embedUrl" class="watch-iframe-wrapper">
        <iframe
          class="watch-iframe"
          :src="embedUrl"
          allow="autoplay; encrypted-media; fullscreen"
          allowfullscreen
          frameborder="0"
          scrolling="no"
        ></iframe>
      </div>
      <div v-else class="watch-error-state">
        <div class="error-box">
          <h2>Playback Error</h2>
          <p>We are unable to play this item at the moment. Please try again later.</p>
          <button class="button button--primary mt-4" @click="goBack">Return to Browse</button>
        </div>
      </div>
    </div>

    <!-- Next Episode Quick Action Overlay (Bottom-Right, Auto-hides) -->
    <transition name="fade-hud">
      <div
        v-if="showControls && type === 'tv' && nextEpisode"
        class="watch-hud-bottom-right"
      >
        <button class="next-ep-btn" @click="playNextEpisode">
          <div class="next-ep-label">PLAY NEXT EPISODE</div>
          <div class="next-ep-title">S{{ currentSeason }} : E{{ nextEpisode.episode_number }} — {{ nextEpisode.name || 'Next' }}</div>
          <svg viewBox="0 0 24 24" fill="currentColor" class="icon-play-next">
            <path d="M5 4l12 8-12 8V4zm14 0h2v16h-2V4z" />
          </svg>
        </button>
      </div>
    </transition>

    <!-- Interactive Episodes Drawer (Right-Side Slider) -->
    <transition name="slide-drawer">
      <div v-if="isDrawerOpen" class="episodes-drawer">
        <div class="drawer-header">
          <h2>Episodes & Info</h2>
          <button class="drawer-close-btn" @click="closeDrawer" aria-label="Close drawer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <!-- Season Selector -->
        <div v-if="seasonsList.length > 1" class="drawer-season-picker">
          <label for="season-select" class="picker-label">Season:</label>
          <div class="select-wrapper">
            <select
              id="season-select"
              v-model="selectedSeasonNumber"
              class="season-select-dropdown"
              @change="onSeasonChanged"
            >
              <option
                v-for="s in seasonsList"
                :key="s.id"
                :value="s.season_number"
              >
                {{ s.name }} ({{ s.episode_count }} Episodes)
              </option>
            </select>
          </div>
        </div>

        <!-- Episode Items Grid/List -->
        <div class="drawer-list-container">
          <div v-if="loadingEpisodes" class="drawer-loading">
            <div class="loading-spinner" />
            <p>Loading episodes...</p>
          </div>

          <div v-else-if="episodesList.length === 0" class="drawer-empty">
            <p>No episodes found for this season.</p>
          </div>

          <div v-else class="episodes-list">
            <button
              v-for="ep in episodesList"
              :key="ep.id"
              class="episode-card"
              :class="{ 'is-active': isCurrentEpisode(ep) }"
              @click="selectEpisode(ep)"
            >
              <!-- Card Still Frame / Backdrop -->
              <div class="ep-thumbnail">
                <img
                  :src="getEpisodeStillUrl(ep)"
                  :alt="ep.name"
                  class="ep-img"
                  loading="lazy"
                />
                <div v-if="isCurrentEpisode(ep)" class="ep-now-playing-badge">
                  <span>NOW PLAYING</span>
                </div>
                <div class="ep-number-tag">E{{ ep.episode_number }}</div>
              </div>

              <!-- Card Content Details -->
              <div class="ep-info">
                <h4 class="ep-title">
                  {{ ep.episode_number }}. {{ ep.name || `Episode ${ep.episode_number}` }}
                </h4>
                <p class="ep-overview">{{ ep.overview || 'No description available for this episode.' }}</p>
                <div class="ep-footer">
                  <span v-if="ep.air_date" class="ep-air-date">{{ ep.air_date }}</span>
                  <span v-if="ep.vote_average" class="ep-rating">★ {{ ep.vote_average.toFixed(1) }}</span>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Drawer Backdrop Overlay -->
    <transition name="fade">
      <div v-if="isDrawerOpen" class="drawer-backdrop" @click="closeDrawer" />
    </transition>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { buildWatchEmbedUrl } from '../services/vidsrcClient'
import { tmdbClient } from '../services/tmdbClient'

const route = useRoute()
const router = useRouter()

// Controls Auto-hide HUD State
const showControls = ref(true)
let hudTimer = null

// Core route params & state
const type = computed(() => route.params.type)
const id = computed(() => route.params.id)

const currentSeason = computed(() => {
  const s = parseInt(route.query.season)
  return isNaN(s) ? 1 : s
})

const currentEpisode = computed(() => {
  const e = parseInt(route.query.episode)
  return isNaN(e) ? 1 : e
})

// Metadata info fetched from TMDb API
const movieDetails = ref(null)
const tvDetails = ref(null)
const seasonsList = ref([])
const episodesList = ref([])
const loadingEpisodes = ref(false)

// Season drawer selection state
const isDrawerOpen = ref(false)
const selectedSeasonNumber = ref(1)

// Computed Embed URL
const embedUrl = computed(() => {
  if (!type.value || !id.value) return ''

  const query = {
    autoplay: true,
    colour: 'e50914', // Core Netflix Red theme
  }

  if (type.value === 'tv') {
    query.season = currentSeason.value
    query.episode = currentEpisode.value
  }

  return buildWatchEmbedUrl({ type: type.value, id: id.value, query })
})

// Metadata title mapping for HUD display
const mediaTitle = computed(() => {
  if (type.value === 'movie') {
    return movieDetails.value?.title || 'Loading Movie...'
  }
  return tvDetails.value?.name || 'Loading Series...'
})

const releaseYear = computed(() => {
  if (type.value === 'movie' && movieDetails.value?.release_date) {
    return movieDetails.value.release_date.split('-')[0]
  }
  if (type.value === 'tv' && tvDetails.value?.first_air_date) {
    return tvDetails.value.first_air_date.split('-')[0]
  }
  return ''
})

const mediaSubtitle = computed(() => {
  if (type.value === 'tv') {
    const activeEp = episodesList.value.find(ep => ep.episode_number === currentEpisode.value)
    const epName = activeEp ? activeEp.name : ''
    return `S${currentSeason.value} : E${currentEpisode.value}${epName ? ` — ${epName}` : ''}`
  }
  return ''
})

// Next Episode logic helper
const nextEpisode = computed(() => {
  if (type.value !== 'tv' || episodesList.value.length === 0) return null
  const currentIdx = episodesList.value.findIndex(ep => ep.episode_number === currentEpisode.value)
  if (currentIdx !== -1 && currentIdx < episodesList.value.length - 1) {
    return episodesList.value[currentIdx + 1]
  }
  return null
})

// Hover / Mouse-movement overlay auto-hide logic
function triggerControls() {
  showControls.value = true
  if (hudTimer) clearTimeout(hudTimer)
  hudTimer = setTimeout(() => {
    if (!isDrawerOpen.value) {
      showControls.value = false
    }
  }, 3500)
}

function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/')
  }
}

// Drawer visibility controllers
function toggleDrawer() {
  isDrawerOpen.value = !isDrawerOpen.value
  if (isDrawerOpen.value) {
    selectedSeasonNumber.value = currentSeason.value
    fetchSeasonEpisodes(currentSeason.value)
  }
}

function closeDrawer() {
  isDrawerOpen.value = false
}

// Episode selection
function isCurrentEpisode(ep) {
  return ep.episode_number === currentEpisode.value && currentSeason.value === selectedSeasonNumber.value
}

function getEpisodeStillUrl(ep) {
  if (ep?.still_path) {
    return `https://image.tmdb.org/t/p/w185${ep.still_path}`
  }
  return tvDetails.value?.backdrop_path
    ? `https://image.tmdb.org/t/p/w185${tvDetails.value.backdrop_path}`
    : 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?auto=format&fit=crop&w=300&q=80'
}

function selectEpisode(ep) {
  router.push({
    path: `/watch/tv/${id.value}`,
    query: {
      season: selectedSeasonNumber.value,
      episode: ep.episode_number,
      autoplay: 'true',
      colour: 'e50914',
    }
  })
  isDrawerOpen.value = false
}

function playNextEpisode() {
  if (nextEpisode.value) {
    selectEpisode(nextEpisode.value)
  }
}

// Fetch helper functions
async function fetchMediaDetails() {
  try {
    if (type.value === 'movie') {
      movieDetails.value = await tmdbClient.movieDetails({ id: id.value })
    } else if (type.value === 'tv') {
      const details = await tmdbClient.tvDetails({ id: id.value })
      tvDetails.value = details
      // Filter out specials (season 0) if user wants typical seasons list, or sort them
      seasonsList.value = (details.seasons || [])
        .filter(s => s.season_number > 0)
        .sort((a, b) => a.season_number - b.season_number)

      // Initial season load
      selectedSeasonNumber.value = currentSeason.value
      await fetchSeasonEpisodes(currentSeason.value)
    }
  } catch (err) {
    console.error('Error fetching media details for watch page:', err)
  }
}

async function fetchSeasonEpisodes(seasonNum) {
  loadingEpisodes.value = true
  try {
    const res = await tmdbClient.tvSeason({ id: id.value, seasonNumber: seasonNum })
    episodesList.value = res.episodes || []
  } catch (err) {
    console.error(`Error fetching season ${seasonNum} episodes:`, err)
    episodesList.value = []
  } finally {
    loadingEpisodes.value = false
  }
}

function onSeasonChanged() {
  fetchSeasonEpisodes(selectedSeasonNumber.value)
}

// Trigger initial fetches and listen to changes
watch([type, id], () => {
  fetchMediaDetails()
}, { immediate: true })

watch(currentSeason, (newS) => {
  if (type.value === 'tv') {
    selectedSeasonNumber.value = newS
    fetchSeasonEpisodes(newS)
  }
})

onMounted(() => {
  triggerControls()
})

onBeforeUnmount(() => {
  if (hudTimer) clearTimeout(hudTimer)
})
</script>

<style scoped>
/* Netflix Watch Immersive Layout */
.watch-page {
  position: relative;
  width: 100vw;
  height: 100vh;
  background-color: #000000;
  color: #ffffff;
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
  overflow: hidden;
  user-select: none;
}

/* Core Player Box */
.watch-player-container {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  background-color: #000000;
  z-index: 1;
}

.watch-iframe-wrapper {
  width: 100%;
  height: 100%;
}

.watch-iframe {
  width: 100%;
  height: 100%;
  border: none;
  background-color: #000000;
}

/* Error UI */
.watch-error-state {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 24px;
}

.error-box {
  background: rgba(20, 20, 20, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 40px;
  border-radius: 8px;
  max-width: 480px;
}

.error-box h2 {
  font-size: 24px;
  margin-bottom: 12px;
  color: #e50914;
}

.error-box p {
  color: #cccccc;
  font-size: 14px;
  line-height: 1.6;
}

/* Invisible Hover trigger on Top Header */
.hud-trigger-top {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 80px;
  z-index: 9;
  pointer-events: none;
}

/* Top HUD Overlay Styling */
.watch-hud-top {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 120px;
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.6) 50%, rgba(0, 0, 0, 0) 100%);
  display: flex;
  align-items: flex-start;
  padding: 24px 4% 0;
  z-index: 20;
}

.hud-inner {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* Back button */
.hud-back-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  background: none;
  border: none;
  color: #ffffff;
  cursor: pointer;
  padding: 8px 16px;
  border-radius: 50px;
  transition: transform 0.2s ease, background-color 0.2s ease;
}

.hud-back-btn:hover {
  transform: translateX(-4px);
  background-color: rgba(255, 255, 255, 0.1);
}

.icon-back {
  width: 26px;
  height: 26px;
}

.back-text {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

/* HUD Metadata displays */
.hud-meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  max-width: 50%;
  pointer-events: none;
}

.hud-title {
  font-size: clamp(16px, 1.8vw, 22px);
  font-weight: 700;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100%;
}

.hud-subtitle {
  font-size: 13px;
  color: #e50914;
  font-weight: 700;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  margin-top: 4px;
  text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.8);
}

.hud-year {
  font-size: 14px;
  color: #b3b3b3;
  margin-top: 2px;
}

/* Header Action buttons */
.hud-action-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(109, 109, 110, 0.4);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.2);
  padding: 10px 20px;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s;
}

.hud-action-btn:hover, .hud-action-btn.is-active {
  background-color: rgba(255, 255, 255, 0.25);
  border-color: #ffffff;
}

.icon-episodes {
  width: 18px;
  height: 18px;
}

/* Next Episode Overlay Button */
.watch-hud-bottom-right {
  position: absolute;
  right: 4%;
  bottom: 60px;
  z-index: 20;
}

.next-ep-btn {
  background-color: rgba(30, 30, 30, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 4px;
  padding: 14px 20px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 260px;
  max-width: 340px;
  text-align: left;
  color: #ffffff;
  cursor: pointer;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.55);
  transition: background-color 0.2s, border-color 0.2s, transform 0.2s;
  backdrop-filter: blur(8px);
}

.next-ep-btn:hover {
  background-color: rgba(229, 9, 20, 0.95);
  border-color: #e50914;
  transform: translateY(-2px);
}

.next-ep-btn:hover .next-ep-label {
  color: #ffffff;
}

.next-ep-btn:hover .icon-play-next {
  color: #ffffff;
}

.next-ep-label {
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  color: #e50914;
  margin-bottom: 4px;
  transition: color 0.2s;
}

.next-ep-title {
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
  width: calc(100% - 30px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.icon-play-next {
  position: absolute;
  right: 20px;
  bottom: 18px;
  width: 24px;
  height: 24px;
  color: #e50914;
  transition: color 0.2s;
}

/* Season & Episodes Sliding Drawer */
.episodes-drawer {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 440px;
  max-width: 100vw;
  background: rgba(18, 18, 18, 0.96);
  backdrop-filter: blur(25px);
  z-index: 40;
  box-shadow: -10px 0 40px rgba(0, 0, 0, 0.8);
  display: flex;
  flex-direction: column;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
}

@media (max-width: 480px) {
  .episodes-drawer {
    width: 100vw;
  }
}

.drawer-header {
  padding: 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.drawer-header h2 {
  font-size: 20px;
  font-weight: 700;
  margin: 0;
}

.drawer-close-btn {
  background: none;
  border: none;
  color: #ffffff;
  opacity: 0.7;
  cursor: pointer;
  padding: 8px;
  border-radius: 50%;
  transition: background-color 0.2s, opacity 0.2s;
}

.drawer-close-btn:hover {
  background-color: rgba(255, 255, 255, 0.1);
  opacity: 1;
}

.drawer-close-btn svg {
  width: 20px;
  height: 20px;
}

/* Season Dropdown Select Styling */
.drawer-season-picker {
  padding: 16px 24px;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.picker-label {
  font-size: 13px;
  font-weight: 700;
  color: #b3b3b3;
}

.select-wrapper {
  position: relative;
  flex-grow: 1;
}

.season-select-dropdown {
  width: 100%;
  background-color: #2f2f2f;
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 4px;
  padding: 10px 14px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  appearance: none;
  outline: none;
  transition: border-color 0.2s;
}

.season-select-dropdown:focus {
  border-color: #e50914;
}

.select-wrapper::after {
  content: '▼';
  font-size: 10px;
  color: #ffffff;
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
}

/* Episodes Lists in Drawer */
.drawer-list-container {
  flex-grow: 1;
  overflow-y: auto;
  padding: 16px 24px;
}

.drawer-list-container::-webkit-scrollbar {
  width: 6px;
}

.drawer-list-container::-webkit-scrollbar-thumb {
  background-color: rgba(255, 255, 255, 0.15);
  border-radius: 10px;
}

.drawer-loading, .drawer-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #b3b3b3;
  text-align: center;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid rgba(229, 9, 20, 0.2);
  border-top-color: #e50914;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 14px;
}

/* Episode card item */
.episodes-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding-bottom: 40px;
}

.episode-card {
  display: flex;
  flex-direction: column;
  background: rgba(32, 32, 32, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  overflow: hidden;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s, transform 0.2s;
  padding: 0;
  color: inherit;
}

.episode-card:hover {
  background: rgba(45, 45, 45, 0.8);
  border-color: rgba(255, 255, 255, 0.15);
  transform: translateY(-2px);
}

.episode-card.is-active {
  background: rgba(229, 9, 20, 0.08);
  border-color: #e50914;
}

/* Thumbnail Frame inside card */
.ep-thumbnail {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background-color: #1a1a1a;
  overflow: hidden;
}

.ep-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.episode-card:hover .ep-img {
  transform: scale(1.04);
}

.ep-now-playing-badge {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
}

.ep-now-playing-badge span {
  background-color: #e50914;
  color: #ffffff;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1px;
  border-radius: 2px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
}

.ep-number-tag {
  position: absolute;
  bottom: 8px;
  left: 8px;
  background-color: rgba(0, 0, 0, 0.85);
  color: #ffffff;
  padding: 2px 6px;
  font-size: 11px;
  font-weight: 700;
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

/* Card Content inside Episode drawer card */
.ep-info {
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
}

.ep-title {
  font-size: 14px;
  font-weight: 700;
  margin: 0 0 6px;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.episodes-list .is-active .ep-title {
  color: #e50914;
}

.ep-overview {
  font-size: 12px;
  color: #b3b3b3;
  line-height: 1.5;
  margin: 0 0 10px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ep-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  color: #808080;
  font-weight: 500;
}

.ep-rating {
  color: #ffb800;
}

/* Drawer Backdrop Overlay */
.drawer-backdrop {
  position: absolute;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.6);
  z-index: 35;
}

/* Keyframe Animations */
@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Vue Route Transitions */
.fade-hud-enter-active, .fade-hud-leave-active {
  transition: opacity 0.4s ease, transform 0.4s cubic-bezier(0.25, 1, 0.5, 1);
}

.fade-hud-enter-from, .fade-hud-leave-to {
  opacity: 0;
}

.fade-hud-enter-from.watch-hud-top {
  transform: translateY(-20px);
}
.fade-hud-leave-to.watch-hud-top {
  transform: translateY(-20px);
}

.fade-hud-enter-from.watch-hud-bottom-right {
  transform: translateY(20px);
}
.fade-hud-leave-to.watch-hud-bottom-right {
  transform: translateY(20px);
}

/* Drawer slides from right-side */
.slide-drawer-enter-active, .slide-drawer-leave-active {
  transition: transform 0.4s cubic-bezier(0.25, 1, 0.5, 1);
}

.slide-drawer-enter-from, .slide-drawer-leave-to {
  transform: translateX(100%);
}

/* Simple fade transition */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
