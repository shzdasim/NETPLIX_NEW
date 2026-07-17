import { reactive } from 'vue'

const state = reactive({
  isOpen: false,
  mediaId: null,
  mediaType: null, // 'movie' or 'tv'
  season: 1,
  episode: 1
})

export const modalService = {
  state,
  open(id, type, season = 1, episode = 1) {
    state.mediaId = id
    state.mediaType = type
    state.season = season
    state.episode = episode
    state.isOpen = true
    // Prevent background scrolling when modal is open
    document.body.style.overflow = 'hidden'
  },
  close() {
    state.isOpen = false
    state.mediaId = null
    state.mediaType = null
    document.body.style.overflow = ''
  }
}
