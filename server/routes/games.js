const express = require('express')
const { pool } = require('../db')
const { authenticate, optionalAuth } = require('../middleware/auth')

const router = express.Router()

router.get('/stats', async (req, res) => {
  try {
    const [games, users, plays] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM games WHERE is_published = TRUE'),
      pool.query('SELECT COUNT(*) FROM users'),
      pool.query('SELECT COUNT(*) FROM game_plays')
    ])
    res.json({
      totalGames: parseInt(games.rows[0].count),
      totalPlayers: parseInt(users.rows[0].count),
      totalPlays: parseInt(plays.rows[0].count)
    })
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.get('/', optionalAuth, async (req, res) => {
  try {
    const { search, genre, sort = 'rating', limit = 12, page = 1, author } = req.query
    const offset = (page - 1) * limit

    let where = ['g.is_published = TRUE', 'g.is_private = FALSE']
    const params = []
    let pi = 1

    if (search) { where.push(`(g.title ILIKE $${pi} OR g.description ILIKE $${pi})`); params.push(`%${search}%`); pi++ }
    if (genre) { where.push(`g.genre = $${pi}`); params.push(genre); pi++ }
    if (author) { where.push(`g.author_id = $${pi}`); params.push(parseInt(author)); pi++ }

    const orderMap = { rating: 'g.rating DESC, g.likes DESC', plays: 'g.play_count DESC', recent: 'g.created_at DESC', players: 'g.player_count DESC' }
    const orderBy = orderMap[sort] || orderMap.rating

    const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const query = `
      SELECT g.*, u.username AS author_name
      FROM games g LEFT JOIN users u ON g.author_id = u.id
      ${whereStr} ORDER BY ${orderBy}
      LIMIT $${pi} OFFSET $${pi + 1}
    `
    params.push(parseInt(limit), parseInt(offset))

    const countQ = `SELECT COUNT(*) FROM games g ${whereStr}`
    const [{ rows: games }, { rows: countRows }] = await Promise.all([
      pool.query(query, params),
      pool.query(countQ, params.slice(0, -2))
    ])

    res.json({ games, total: parseInt(countRows[0].count) })
  } catch (err) {
    console.error('Games list error:', err)
    res.status(500).json({ error: 'Erreur serveur' })
  }
})

router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT g.*, u.username AS author_name FROM games g
       LEFT JOIN users u ON g.author_id = u.id WHERE g.id = $1`,
      [req.params.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Jeu introuvable' })
    res.json(rows[0])
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.post('/', authenticate, async (req, res) => {
  const { title, description, genre, scene_data, script_data, thumbnail } = req.body
  if (!title?.trim()) return res.status(400).json({ error: 'Titre requis' })

  try {
    const { rows } = await pool.query(
      `INSERT INTO games (title, description, genre, author_id, scene_data, script_data, thumbnail)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [title.trim(), description || '', genre || 'Aventure', req.user.id, JSON.stringify(scene_data || { objects: [] }), JSON.stringify(script_data || {}), thumbnail || '🎮']
    )
    await pool.query('UPDATE users SET xp = xp + 100, coins = coins + 50 WHERE id = $1', [req.user.id])
    res.status(201).json(rows[0])
  } catch (err) {
    console.error('Create game error:', err)
    res.status(500).json({ error: 'Erreur serveur' })
  }
})

router.put('/:id', authenticate, async (req, res) => {
  const { title, description, genre, scene_data, script_data, is_private, thumbnail } = req.body
  try {
    const { rows: existing } = await pool.query('SELECT * FROM games WHERE id = $1 AND author_id = $2', [req.params.id, req.user.id])
    if (!existing[0]) return res.status(404).json({ error: 'Jeu introuvable ou accès refusé' })

    const { rows } = await pool.query(
      `UPDATE games SET title=$1, description=$2, genre=$3, scene_data=$4, script_data=$5, is_private=$6, thumbnail=$7, updated_at=NOW()
       WHERE id=$8 RETURNING *`,
      [title || existing[0].title, description ?? existing[0].description, genre || existing[0].genre,
       JSON.stringify(scene_data || existing[0].scene_data), JSON.stringify(script_data || existing[0].script_data),
       is_private ?? existing[0].is_private, thumbnail || existing[0].thumbnail, req.params.id]
    )
    res.json(rows[0])
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query('DELETE FROM games WHERE id = $1 AND author_id = $2 RETURNING id', [req.params.id, req.user.id])
    if (!rows[0]) return res.status(404).json({ error: 'Introuvable ou accès refusé' })
    res.json({ success: true })
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.post('/:id/play', authenticate, async (req, res) => {
  try {
    await Promise.all([
      pool.query('UPDATE games SET play_count = play_count + 1 WHERE id = $1', [req.params.id]),
      pool.query('INSERT INTO game_plays (user_id, game_id) VALUES ($1, $2)', [req.user.id, req.params.id]),
      pool.query('UPDATE users SET xp = xp + 5 WHERE id = $1', [req.user.id])
    ])
    res.json({ success: true })
  } catch { res.status(500).json({ success: false }) }
})

router.post('/:id/like', authenticate, async (req, res) => {
  try {
    const existing = await pool.query('SELECT id FROM game_likes WHERE user_id=$1 AND game_id=$2', [req.user.id, req.params.id])
    if (existing.rows[0]) {
      await pool.query('DELETE FROM game_likes WHERE user_id=$1 AND game_id=$2', [req.user.id, req.params.id])
      await pool.query('UPDATE games SET likes = likes - 1 WHERE id = $1 AND likes > 0', [req.params.id])
      res.json({ liked: false })
    } else {
      await pool.query('INSERT INTO game_likes (user_id, game_id) VALUES ($1, $2)', [req.user.id, req.params.id])
      await pool.query('UPDATE games SET likes = likes + 1 WHERE id = $1', [req.params.id])
      await pool.query('UPDATE users SET coins = coins + 2 WHERE id = (SELECT author_id FROM games WHERE id = $1)', [req.params.id])
      res.json({ liked: true })
    }
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

module.exports = router
