const express = require('express')
const bcrypt = require('bcryptjs')
const { pool } = require('../db')
const { createToken, authenticate } = require('../middleware/auth')

const router = express.Router()

router.post('/register', async (req, res) => {
  const { username, email, password } = req.body
  if (!username || !email || !password) return res.status(400).json({ error: 'Champs requis manquants' })
  if (username.length < 3 || username.length > 30) return res.status(400).json({ error: 'Nom d\'utilisateur: 3-30 caractères' })
  if (!/^[a-zA-Z0-9_]+$/.test(username)) return res.status(400).json({ error: 'Nom d\'utilisateur: lettres, chiffres et _ uniquement' })
  if (password.length < 6) return res.status(400).json({ error: 'Mot de passe trop court (min. 6)' })

  try {
    const existing = await pool.query('SELECT id FROM users WHERE username = $1 OR email = $2', [username, email])
    if (existing.rows.length > 0) return res.status(409).json({ error: 'Nom d\'utilisateur ou email déjà utilisé' })

    const hash = await bcrypt.hash(password, 12)
    const { rows } = await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, level, coins, xp, avatar_data, created_at',
      [username, email, hash]
    )
    const user = rows[0]
    const token = createToken(user.id)

    await pool.query(
      'INSERT INTO transactions (user_id, type, amount, description) VALUES ($1, $2, $3, $4)',
      [user.id, 'bonus', 500, 'Bonus de bienvenue']
    )

    res.status(201).json({ token, user })
  } catch (err) {
    console.error('Register error:', err)
    res.status(500).json({ error: 'Erreur serveur' })
  }
})

router.post('/login', async (req, res) => {
  const { username, password } = req.body
  if (!username || !password) return res.status(400).json({ error: 'Champs requis' })

  try {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE (username = $1 OR email = $1)',
      [username]
    )
    const user = rows[0]
    if (!user) return res.status(401).json({ error: 'Identifiants incorrects' })
    if (user.banned) return res.status(403).json({ error: 'Compte suspendu' })

    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) return res.status(401).json({ error: 'Identifiants incorrects' })

    const token = createToken(user.id)
    const { password_hash, ...safeUser } = user
    res.json({ token, user: safeUser })
  } catch (err) {
    console.error('Login error:', err)
    res.status(500).json({ error: 'Erreur serveur' })
  }
})

router.get('/me', authenticate, (req, res) => {
  const { password_hash, ...user } = req.user
  res.json(user)
})

module.exports = router
