const express = require('express')
const { pool } = require('../db')

const router = express.Router()

router.get('/', async (req, res) => {
  const { type = 'level' } = req.query
  try {
    let query
    if (type === 'level') {
      query = 'SELECT id, username, level, xp FROM users WHERE banned = FALSE ORDER BY level DESC, xp DESC LIMIT 50'
    } else if (type === 'coins') {
      query = 'SELECT id, username, level, coins FROM users WHERE banned = FALSE ORDER BY coins DESC LIMIT 50'
    } else if (type === 'games') {
      query = `SELECT u.id, u.username, u.level, COUNT(g.id) AS game_count
               FROM users u LEFT JOIN games g ON u.id = g.author_id AND g.is_published = TRUE
               WHERE u.banned = FALSE GROUP BY u.id ORDER BY game_count DESC LIMIT 50`
    } else {
      return res.status(400).json({ error: 'Type invalide' })
    }
    const { rows } = await pool.query(query)
    res.json(rows)
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

module.exports = router
