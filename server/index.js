require('dotenv').config()
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const http = require('http')
const path = require('path')
const { initDb } = require('./db')
const { setupWebSocket } = require('./websocket')

const authRoutes = require('./routes/auth')
const gamesRoutes = require('./routes/games')
const usersRoutes = require('./routes/users')
const friendsRoutes = require('./routes/friends')
const shopRoutes = require('./routes/shop')
const leaderboardRoutes = require('./routes/leaderboard')
const aiRoutes = require('./routes/ai')

const app = express()
const server = http.createServer(app)
const isProd = process.env.NODE_ENV === 'production'

app.use(cors({ origin: true, credentials: true }))
app.use(helmet({ contentSecurityPolicy: false }))
app.use(express.json({ limit: '10mb' }))

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500 })
app.use(limiter)

app.use('/api/auth', authRoutes)
app.use('/api/games', gamesRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/friends', friendsRoutes)
app.use('/api/shop', shopRoutes)
app.use('/api/leaderboard', leaderboardRoutes)
app.use('/api/ai', aiRoutes)

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }))

if (isProd) {
  const clientDist = path.join(__dirname, '../client/dist')
  app.use(express.static(clientDist))
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/ws')) {
      res.sendFile(path.join(clientDist, 'index.html'))
    }
  })
}

app.use((err, req, res, next) => {
  console.error('Error:', err)
  res.status(500).json({ error: 'Erreur interne du serveur' })
})

const PORT = process.env.PORT || (isProd ? 5000 : 3001)
const HOST = '0.0.0.0'

async function start() {
  await initDb()
  setupWebSocket(server)
  server.listen(PORT, HOST, () => {
    console.log(`🚀 Serveur BlockVerse démarré sur ${HOST}:${PORT}`)
  })
}

start().catch(err => {
  console.error('Erreur de démarrage:', err)
  process.exit(1)
})
