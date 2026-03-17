const express = require('express')
const { pool } = require('../db')
const { authenticate } = require('../middleware/auth')

const router = express.Router()

router.get('/search', authenticate, async (req, res) => {
  const { q } = req.query
  if (!q || q.length < 2) return res.json([])
  try {
    const { rows } = await pool.query(
      'SELECT id, username, level FROM users WHERE username ILIKE $1 AND banned = FALSE LIMIT 10',
      [`%${q}%`]
    )
    res.json(rows)
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, username, bio, level, xp, coins, avatar_data, created_at FROM users WHERE id = $1 AND banned = FALSE',
      [req.params.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Utilisateur introuvable' })
    res.json(rows[0])
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.patch('/me', authenticate, async (req, res) => {
  const { bio, avatar_data } = req.body
  try {
    const updates = []
    const params = []
    let pi = 1
    if (bio !== undefined) { updates.push(`bio = $${pi++}`); params.push(bio.slice(0, 200)) }
    if (avatar_data !== undefined) { updates.push(`avatar_data = $${pi++}`); params.push(JSON.stringify(avatar_data)) }
    if (!updates.length) return res.json(req.user)

    updates.push(`updated_at = NOW()`)
    params.push(req.user.id)
    const { rows } = await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${pi} RETURNING id, username, email, bio, level, xp, coins, avatar_data, created_at`,
      params
    )
    res.json(rows[0])
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

module.exports = router
