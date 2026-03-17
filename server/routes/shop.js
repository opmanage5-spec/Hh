const express = require('express')
const { pool } = require('../db')
const { authenticate } = require('../middleware/auth')

const router = express.Router()

router.get('/items', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM shop_items ORDER BY price ASC')
    res.json(rows)
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.get('/owned', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT i.*, ui.purchased_at FROM user_inventory ui JOIN shop_items i ON ui.item_id = i.id WHERE ui.user_id = $1',
      [req.user.id]
    )
    res.json(rows)
  } catch { res.status(500).json({ error: 'Erreur serveur' }) }
})

router.post('/buy', authenticate, async (req, res) => {
  const { itemId } = req.body
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const { rows: items } = await client.query('SELECT * FROM shop_items WHERE id = $1', [itemId])
    if (!items[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Article introuvable' }) }

    const item = items[0]
    const { rows: owned } = await client.query('SELECT id FROM user_inventory WHERE user_id=$1 AND item_id=$2', [req.user.id, itemId])
    if (owned[0]) { await client.query('ROLLBACK'); return res.status(409).json({ error: 'Article déjà possédé' }) }

    const { rows: users } = await client.query('SELECT coins FROM users WHERE id = $1 FOR UPDATE', [req.user.id])
    if (users[0].coins < item.price) { await client.query('ROLLBACK'); return res.status(402).json({ error: 'Fonds insuffisants' }) }

    await client.query('UPDATE users SET coins = coins - $1 WHERE id = $2', [item.price, req.user.id])
    await client.query('INSERT INTO user_inventory (user_id, item_id) VALUES ($1, $2)', [req.user.id, itemId])
    await client.query('INSERT INTO transactions (user_id, type, amount, description) VALUES ($1, $2, $3, $4)', [req.user.id, 'purchase', -item.price, `Achat: ${item.name}`])
    await client.query('COMMIT')

    const { rows: updatedUser } = await pool.query('SELECT coins FROM users WHERE id = $1', [req.user.id])
    res.json({ success: true, newBalance: updatedUser[0].coins })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Buy error:', err)
    res.status(500).json({ error: 'Erreur serveur' })
  } finally { client.release() }
})

module.exports = router
