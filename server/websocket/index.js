const WebSocket = require('ws')

const BAD_WORDS = ['spam', 'hack', 'cheat', 'bot', 'abuse']
function cleanMessage(msg) {
  let clean = msg
  BAD_WORDS.forEach(w => { clean = clean.replace(new RegExp(w, 'gi'), '***') })
  return clean
}

const rooms = new Map()
const clients = new Map()

function setupWebSocket(server) {
  const wss = new WebSocket.Server({ server, path: '/ws' })

  wss.on('connection', (ws, req) => {
    const clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    clients.set(clientId, { ws, gameId: null, userId: null, username: null })

    ws.on('message', (rawData) => {
      try {
        const data = JSON.parse(rawData.toString())
        const client = clients.get(clientId)

        switch (data.type) {
          case 'join': {
            const { gameId, userId, username } = data
            client.gameId = gameId
            client.userId = userId
            client.username = username || 'Anonyme'

            if (!rooms.has(gameId)) rooms.set(gameId, new Set())
            rooms.get(gameId).add(clientId)

            broadcastToRoom(gameId, {
              type: 'system',
              message: `${client.username} a rejoint le jeu`
            }, clientId)

            broadcastToRoom(gameId, {
              type: 'players',
              players: getPlayersInRoom(gameId)
            })
            break
          }

          case 'chat': {
            const client = clients.get(clientId)
            if (!client.gameId) break

            let msg = String(data.message || '').trim().slice(0, 200)
            if (!msg) break

            try { msg = cleanMessage(msg) } catch {}

            broadcastToRoom(client.gameId, {
              type: 'chat',
              username: client.username,
              message: msg,
              timestamp: Date.now()
            })
            break
          }

          case 'move': {
            const client = clients.get(clientId)
            if (!client.gameId) break
            broadcastToRoom(client.gameId, {
              type: 'playerMove',
              userId: client.userId,
              username: client.username,
              position: data.position,
              rotation: data.rotation
            }, clientId)
            break
          }

          case 'ping': {
            ws.send(JSON.stringify({ type: 'pong', t: Date.now() }))
            break
          }
        }
      } catch (e) {}
    })

    ws.on('close', () => {
      const client = clients.get(clientId)
      if (client?.gameId) {
        const room = rooms.get(client.gameId)
        if (room) {
          room.delete(clientId)
          if (room.size === 0) rooms.delete(client.gameId)
          else {
            broadcastToRoom(client.gameId, {
              type: 'system',
              message: `${client.username} a quitté le jeu`
            })
            broadcastToRoom(client.gameId, {
              type: 'players',
              players: getPlayersInRoom(client.gameId)
            })
          }
        }
      }
      clients.delete(clientId)
    })

    ws.on('error', () => {})
  })

  function broadcastToRoom(gameId, message, excludeClientId = null) {
    const room = rooms.get(gameId)
    if (!room) return
    const json = JSON.stringify(message)
    room.forEach(cid => {
      if (cid === excludeClientId) return
      const c = clients.get(cid)
      if (c?.ws?.readyState === WebSocket.OPEN) {
        try { c.ws.send(json) } catch {}
      }
    })
  }

  function getPlayersInRoom(gameId) {
    const room = rooms.get(gameId)
    if (!room) return []
    const players = []
    room.forEach(cid => {
      const c = clients.get(cid)
      if (c) players.push({ userId: c.userId, username: c.username })
    })
    return players
  }

  setInterval(() => {
    wss.clients.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        try { ws.ping() } catch {}
      }
    })
  }, 30000)

  console.log('✅ WebSocket configuré')
  return wss
}

module.exports = { setupWebSocket }
