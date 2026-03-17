const jwt = require('jsonwebtoken')
const { pool } = require('../db')

const JWT_SECRET = process.env.JWT_SECRET || 'blockverse_secret_key_2024'

function createToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' })
}

async function authenticate(req, res, next) {
  const auth = req.headers.authorization
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ error: 'Non authentifié' })

  const token = auth.slice(7)
  try {
    const { userId } = jwt.verify(token, JWT_SECRET)
    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1 AND banned = FALSE', [userId])
    if (!rows[0]) return res.status(401).json({ error: 'Utilisateur introuvable' })
    req.user = rows[0]
    next()
  } catch {
    res.status(401).json({ error: 'Token invalide' })
  }
}

function optionalAuth(req, res, next) {
  const auth = req.headers.authorization
  if (!auth?.startsWith('Bearer ')) return next()
  const token = auth.slice(7)
  try {
    const { userId } = jwt.verify(token, JWT_SECRET)
    pool.query('SELECT * FROM users WHERE id = $1', [userId]).then(({ rows }) => {
      req.user = rows[0] || null
      next()
    })
  } catch { next() }
}

module.exports = { authenticate, optionalAuth, createToken, JWT_SECRET }
