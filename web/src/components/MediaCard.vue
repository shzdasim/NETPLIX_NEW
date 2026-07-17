<template>
  <div
    class="card carousel-card"
    :class="{ 'is-hovered': isHovered }"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <div class="card__media-container">
      <!-- YouTube trailer iframe for hover playback -->
      <iframe
        v-if="isHovered && isPlayingTrailer && trailerEmbedUrl"
        :src="trailerEmbedUrl"
        class="card__trailer-iframe"
        allow="autoplay; encrypted-media"
        frameborder="0"
      ></iframe>
      <img
        v-else
        :src="isHovered && backdropUrl ? backdropUrl : posterUrl"
        :alt="title"
        class="card__img"
        loading="lazy"
      />
      <div v-if="isHovered" class="card__media-shade"></div>
    </div>

    <div v-if="!isHovered" class="card__title">{{ title }}</div>

    <!-- Hover details panel: opens smoothly at the bottom -->
    <div v-if="isHovered" class="card__hover-panel">
      <div class="card__hover-title">{{ title }}</div>

      <div class="card__meta-row">
        <span class="card__match">{{ matchScore }}% Match</span>
        <span class="card__year" v-if="releaseYear">{{ releaseYear }}</span>
        <span class="card__type-badge">{{ mediaType === 'movie' ? 'Movie' : 'TV' }}</span>
      </div>

      <div class="card__actions-row">
        <RouterLink v-if="playTo" class="card__btn card__btn--play" :to="playTo">
          <svg class="icon-play" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
          Play
        </RouterLink>

        <button class="card__btn card__btn--info" @click.prevent="openInfoModal">
          <svg class="icon-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </svg>
          Info
        </button>
      </div>

      <p class="card__overview" v-if="truncatedOverview">
        {{ truncatedOverview }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onBeforeUnmount } from 'vue'
import { tmdbClient } from '../services/tmdbClient'
import { modalService } from '../services/modalService'

const props = defineProps({
  mediaType: {
    type: String,
    required: true,
    validator: (v) => ['movie', 'tv'].includes(v),
  },
  id: {
    type: [String, Number],
    required: true,
  },
  title: {
    type: String,
    default: '',
  },
  posterUrl: {
    type: String,
    default: '',
  },
  season: {
    type: [String, Number],
    default: 1,
  },
  episode: {
    type: [String, Number],
    default: 1,
  },
  releaseDate: {
    type: String,
    default: '',
  },
  overview: {
    type: String,
    default: '',
  },
  rating: {
    type: [String, Number],
    default: 0,
  },
  backdropUrl: {
    type: String,
    default: '',
  },
})

const isHovered = ref(false)
const isPlayingTrailer = ref(false)
const trailerKey = ref(null)

let hoverTimeout = null
let trailerPlayTimeout = null

async function fetchTrailer() {
  if (trailerKey.value !== null) return
  try {
    const fetchFunc = props.mediaType === 'movie' ? tmdbClient.movieVideos : tmdbClient.tvVideos
    const res = await fetchFunc({ id: props.id })
    const vids = res.results || []
    let trailer = vids.find(v => v.site === 'YouTube' && v.type === 'Trailer' && v.official)
    if (!trailer) {
      trailer = vids.find(v => v.site === 'YouTube' && v.type === 'Trailer')
    }
    if (!trailer) {
      trailer = vids.find(v => v.site === 'YouTube' && (v.type === 'Teaser' || v.type === 'Clip'))
    }
    trailerKey.value = trailer ? trailer.key : ''
  } catch (err) {
    console.error('Failed to load card trailer', err)
    trailerKey.value = ''
  }
}

function onMouseEnter() {
  if (hoverTimeout) clearTimeout(hoverTimeout)
  if (trailerPlayTimeout) clearTimeout(trailerPlayTimeout)
  
  hoverTimeout = setTimeout(async () => {
    isHovered.value = true
    await fetchTrailer()
    if (trailerKey.value) {
      trailerPlayTimeout = setTimeout(() => {
        if (isHovered.value) {
          isPlayingTrailer.value = true
        }
      }, 500)
    }
  }, 450)
}

function onMouseLeave() {
  if (hoverTimeout) clearTimeout(hoverTimeout)
  if (trailerPlayTimeout) clearTimeout(trailerPlayTimeout)
  isHovered.value = false
  isPlayingTrailer.value = false
}

onBeforeUnmount(() => {
  if (hoverTimeout) clearTimeout(hoverTimeout)
  if (trailerPlayTimeout) clearTimeout(trailerPlayTimeout)
})

function openInfoModal() {
  isHovered.value = false
  isPlayingTrailer.value = false
  modalService.open(props.id, props.mediaType, props.season, props.episode)
}

const playTo = computed(() => {
  if (!props.id) return ''

  if (props.mediaType === 'movie') {
    return `/watch/movie/${props.id}?autoplay=true&colour=00ff9d`
  }

  return `/watch/tv/${props.id}?season=${encodeURIComponent(
    props.season
  )}&episode=${encodeURIComponent(props.episode)}&autoplay=true&colour=00ff9d`
})

const releaseYear = computed(() => {
  if (!props.releaseDate) return ''
  return props.releaseDate.split('-')[0]
})

const matchScore = computed(() => {
  if (props.rating) {
    const val = parseFloat(props.rating)
    if (val > 0 && val <= 10) return Math.round(val * 10)
    if (val > 10) return Math.min(99, Math.round((val % 10) + 90))
  }
  const seed = (String(props.title).length + Number(props.id || 0)) % 8
  return 92 + seed
})

const truncatedOverview = computed(() => {
  if (!props.overview) return ''
  if (props.overview.length <= 90) return props.overview
  return props.overview.slice(0, 90) + '...'
})

const trailerEmbedUrl = computed(() => {
  if (!trailerKey.value) return ''
  return `https://www.youtube.com/embed/${trailerKey.value}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&loop=1&playlist=${trailerKey.value}&iv_load_policy=3&playsinline=1&enablejsapi=1`
})
</script>
