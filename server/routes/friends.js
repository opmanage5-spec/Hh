const express = require('express')
const { pool } = require('../db')
const { authenticate } = require('../middleware/auth')

const router = express.Router()

router.get('/', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT f.id, f.status, f.created_at,
        CASE WHEN f.requester_id = $1 THEN f.receiver_id ELSE f.requester_id END AS friend_id,
        CASE WHEN f.requester_id = $1 THEN u2.username ELSE u1.username END AS friend_username,
        CASE WHEN f.requester_id = $1 THEN u2.level ELSE u1.level END AS level
      FROM friendships f
      LEFT JOIN users u1 ON f.requester_id = u1.id
      LEFT JOIN users u2 ON f.receiver_id = u2.id
      WHERE (f.requester_id = $1 OR f.receiver_id = $1) AND f.status = 'accepted'
    `, [req.user.id])
    res.json(rows)
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.get('/requests', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT f.id, f.created_at, u.username AS requester_username, u.level
      FROM friendships f
      JOIN users u ON f.requester_id = u.id
      WHERE f.receiver_id = $1 AND f.status = 'pending'
    `, [req.user.id])
    res.json(rows)
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.post('/request', authenticate, async (req, res) => {
  const { userId } = req.body
  if (userId === req.user.id) return res.status(400).json({ error: 'Tu ne peux pas t\'ajouter toi-même' })
  try {
    const exists = await pool.query(
      'SELECT id FROM friendships WHERE (requester_id=$1 AND receiver_id=$2) OR (requester_id=$2 AND receiver_id=$1)',
      [req.user.id, userId]
    )
    if (exists.rows[0]) return res.status(409).json({ error: 'Demande déjà envoyée ou déjà amis' })
    await pool.query('INSERT INTO friendships (requester_id, receiver_id) VALUES ($1, $2)', [req.user.id, userId])
    res.json({ success: true })
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.patch('/:id/accept', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'UPDATE friendships SET status = \'accepted\' WHERE id = $1 AND receiver_id = $2 RETURNING *',
      [req.params.id, req.user.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Demande introuvable' })
    res.json({ success: true })
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM friendships WHERE id = $1 AND (requester_id = $2 OR receiver_id = $2)',
      [req.params.id, req.user.id]
    )
    res.json({ success: true })
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

module.exports = router
