const express = require('express')
const { authenticate } = require('../middleware/auth')

const router = express.Router()

router.post('/generate', authenticate, async (req, res) => {
  const { prompt, type = 'script', context = '' } = req.body
  if (!prompt?.trim()) return res.status(400).json({ error: 'Prompt requis' })

  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return res.status(503).json({ error: 'Clé API GROQ non configurée. Ajoute GROQ_API_KEY dans les secrets.' })

  const systemPrompts = {
    script: `Tu es un assistant expert en développement de jeux vidéo pour la plateforme BlockVerse.
Tu génères du code Lua pour des scripts de jeux. Le code Lua doit être clean, commenté et fonctionnel.

API disponible dans BlockVerse:
- game.gravity, game.maxPlayers, game.title
- player.name, player.coins, player.level, player.position
- onPlayerJoin(player), onPlayerLeave(player), onUpdate(dt)
- game.broadcast(msg), player.kick(reason), player.teleport(x,y,z)
- createObject(type, position, color), destroyObject(obj)
- math, string, table (bibliothèques Lua standard)

Réponds UNIQUEMENT avec du code Lua, sans explications en dehors du code. Utilise des commentaires dans le code.`,

    object: `Tu es un assistant expert en création d'objets 3D pour BlockVerse.
Tu génères une configuration JSON d'objet 3D.

Format de réponse (JSON uniquement):
{
  "type": "box" | "sphere" | "cylinder",
  "name": "nom_objet",
  "color": "#hexcolor",
  "position": [x, y, z],
  "scale": [sx, sy, sz],
  "rotation": [rx, ry, rz],
  "properties": { "collidable": true, "anchored": false, "mass": 1.0 }
}

Réponds UNIQUEMENT avec le JSON, sans texte autour.`,

    chat: `Tu es BlockAI, un assistant IA intégré dans le studio de création de jeux BlockVerse.
Tu aides les créateurs de jeux à développer leurs projets: scripts Lua, level design, gameplay, optimisation.
Tu parles en français, de façon concise et utile. Tu peux générer du code quand demandé.
Contexte du jeu en cours: ${context || 'Nouveau jeu'}`
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompts[type] || systemPrompts.chat },
          { role: 'user', content: prompt }
        ],
        max_tokens: 2048,
        temperature: 0.7
      })
    })

    if (!response.ok) {
      const err = await response.json()
      console.error('GROQ API error:', err)
      return res.status(502).json({ error: 'Erreur API GROQ: ' + (err.error?.message || 'Inconnue') })
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content || ''
    res.json({ result: content, type })
  } catch (err) {
    console.error('AI generate error:', err)
    res.status(500).json({ error: 'Erreur serveur lors de la génération' })
  }
})

module.exports = router
