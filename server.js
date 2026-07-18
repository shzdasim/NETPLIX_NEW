import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import { createServer as createViteServer } from 'vite'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

dotenv.config({ path: path.join(__dirname, '.env') })




const app = express()
app.use(cors())
app.use(express.json())

const PORT = 3000

const TMDB_API_KEY = process.env.TMDB_API_KEY
const TMDB_READ_TOKEN = process.env.TMDB_READ_ACCESS_TOKEN

if (!TMDB_API_KEY && !TMDB_READ_TOKEN) {
  console.warn(
    '[netplix-server] Missing TMDB credentials. Set TMDB_API_KEY or TMDB_READ_ACCESS_TOKEN in environment.'
  )
}

function tmdbHeaders() {
  // TMDb supports Bearer token style (v4 read access token) and/or API key.
  // We'll attach both when available.
  const headers = {
    accept: 'application/json'
  }

  if (TMDB_READ_TOKEN) {
    headers.Authorization = `Bearer ${TMDB_READ_TOKEN}`
  }

  // API key for some endpoints; bearer should work for most.
  if (TMDB_API_KEY) {
    headers['X-API-KEY'] = TMDB_API_KEY
  }

  return headers
}

async function tmdbFetch(pathWithQuery) {
  const url = `https://api.themoviedb.org/3${pathWithQuery}`
  const res = await fetch(url, {
    headers: tmdbHeaders()
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    const err = new Error(`TMDb request failed: ${res.status} ${res.statusText}`)
    err.details = text
    throw err
  }

  return res.json()
}

// ---- Lists ----
app.get('/api/tmdb/trending/movie', async (req, res) => {
  try {
    const data = await tmdbFetch('/trending/movie/day')
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/trending/tv', async (req, res) => {
  try {
    const data = await tmdbFetch('/trending/tv/day')
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/movie/popular', async (req, res) => {
  try {
    const page = req.query.page || 1
    const data = await tmdbFetch(`/movie/popular?page=${encodeURIComponent(page)}`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/tv/popular', async (req, res) => {
  try {
    const page = req.query.page || 1
    const data = await tmdbFetch(`/tv/popular?page=${encodeURIComponent(page)}`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/movie/upcoming', async (req, res) => {
  try {
    const page = req.query.page || 1
    const data = await tmdbFetch(`/movie/upcoming?page=${encodeURIComponent(page)}`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/movie/now_playing', async (req, res) => {
  try {
    const page = req.query.page || 1
    const data = await tmdbFetch(`/movie/now_playing?page=${encodeURIComponent(page)}`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/tv/airing_today', async (req, res) => {
  try {
    const page = req.query.page || 1
    const data = await tmdbFetch(`/tv/airing_today?page=${encodeURIComponent(page)}`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

// ---- Search ----
app.get('/api/tmdb/search/movie', async (req, res) => {
  try {
    const q = req.query.q
    if (!q) return res.status(400).json({ error: 'q is required' })
    const page = req.query.page || 1
    const data = await tmdbFetch(`/search/movie?query=${encodeURIComponent(q)}&page=${encodeURIComponent(page)}`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/search/tv', async (req, res) => {
  try {
    const q = req.query.q
    if (!q) return res.status(400).json({ error: 'q is required' })
    const page = req.query.page || 1
    const data = await tmdbFetch(`/search/tv?query=${encodeURIComponent(q)}&page=${encodeURIComponent(page)}`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

// ---- Details ----
app.get('/api/tmdb/movie/:id', async (req, res) => {
  try {
    const data = await tmdbFetch(`/movie/${encodeURIComponent(req.params.id)}?append_to_response=credits,videos`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/movie/:id/videos', async (req, res) => {
  try {
    const data = await tmdbFetch(`/movie/${encodeURIComponent(req.params.id)}/videos`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/tv/:id', async (req, res) => {
  try {
    const data = await tmdbFetch(`/tv/${encodeURIComponent(req.params.id)}?append_to_response=credits,videos`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/tv/:id/season/:season_number', async (req, res) => {
  try {
    const data = await tmdbFetch(`/tv/${encodeURIComponent(req.params.id)}/season/${encodeURIComponent(req.params.season_number)}`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/tmdb/tv/:id/videos', async (req, res) => {
  try {
    const data = await tmdbFetch(`/tv/${encodeURIComponent(req.params.id)}/videos`)
    res.json(data)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/health', (req, res) => res.json({ ok: true }))

app.get('/api', (req, res) => {
  res.json({ ok: true, service: 'netplix-server', routes: true })
})

// Serve frontend assets
async function setupFrontend() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      root: path.join(__dirname, 'web'),
      server: { middlewareMode: true, host: 'localhost', port: 3000, allowedHosts: 'all' },
      appType: 'spa'
    })
    app.use(vite.middlewares)
    console.log('[netplix] Mounted Vite middleware (development mode)')
  } else {
    const distPath = path.join(__dirname, 'web', 'dist')
    app.use(express.static(distPath))
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'))
    })
    console.log('[netplix] Serving static frontend (production mode)')
  }
}

await setupFrontend()

app.listen(PORT, 'localhost', () => {
  console.log(`[netplix] Listening on http://localhost:${PORT}`)
})
