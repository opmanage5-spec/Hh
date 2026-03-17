import React, { useState, useEffect, useRef, Suspense } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sky, PointerLockControls } from '@react-three/drei'
import * as THREE from 'three'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { ArrowLeft, Users, Heart, MessageCircle, Send, X, Maximize2, Settings } from 'lucide-react'
import toast from 'react-hot-toast'

function GameScene({ sceneData, playerPos, setPlayerPos }) {
  const objects = sceneData?.objects || []
  const { camera } = useThree()
  const keys = useRef({})
  const velocity = useRef(new THREE.Vector3())
  const isOnGround = useRef(true)

  useEffect(() => {
    const down = (e) => { keys.current[e.code] = true }
    const up = (e) => { keys.current[e.code] = false }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])

  useFrame((state, delta) => {
    const speed = 5
    const dir = new THREE.Vector3()
    const front = new THREE.Vector3()
    camera.getWorldDirection(front)
    front.y = 0
    front.normalize()
    const right = new THREE.Vector3().crossVectors(front, new THREE.Vector3(0, 1, 0)).normalize()

    if (keys.current['KeyW'] || keys.current['ArrowUp']) dir.add(front)
    if (keys.current['KeyS'] || keys.current['ArrowDown']) dir.sub(front)
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) dir.sub(right)
    if (keys.current['KeyD'] || keys.current['ArrowRight']) dir.add(right)
    if (keys.current['Space'] && isOnGround.current) {
      velocity.current.y = 8
      isOnGround.current = false
    }

    if (dir.length() > 0) dir.normalize().multiplyScalar(speed * delta)
    velocity.current.y -= 20 * delta
    camera.position.add(dir)
    camera.position.y += velocity.current.y * delta

    if (camera.position.y <= 1.7) {
      camera.position.y = 1.7
      velocity.current.y = 0
      isOnGround.current = true
    }

    setPlayerPos([camera.position.x, camera.position.y, camera.position.z])
  })

  return (
    <>
      <Sky sunPosition={[100, 20, 100]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={1} castShadow />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#2d5a27" roughness={1} />
      </mesh>

      {objects.map((obj, i) => {
        const pos = obj.position || [0, 0.5, 0]
        const scale = obj.scale || [1, 1, 1]
        const color = obj.color || '#3B82F6'
        return (
          <mesh key={i} position={pos} scale={scale} castShadow receiveShadow>
            {obj.type === 'sphere'
              ? <sphereGeometry args={[0.5, 16, 16]} />
              : obj.type === 'cylinder'
              ? <cylinderGeometry args={[0.5, 0.5, 1, 16]} />
              : <boxGeometry args={[1, 1, 1]} />
            }
            <meshStandardMaterial color={color} />
          </mesh>
        )
      })}

      {[[-3, 0.5, -5], [3, 0.5, -5], [0, 0.5, -8]].map((pos, i) => (
        <mesh key={`tree-${i}`} position={pos}>
          <cylinderGeometry args={[0.2, 0.4, 2, 8]} />
          <meshStandardMaterial color="#5c3d11" />
          <mesh position={[0, 2, 0]}>
            <sphereGeometry args={[1.2, 8, 8]} />
            <meshStandardMaterial color="#2d5a27" />
          </mesh>
        </mesh>
      ))}

      <PointerLockControls />
    </>
  )
}

export default function GamePlay() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [game, setGame] = useState(null)
  const [loading, setLoading] = useState(true)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMsg, setChatMsg] = useState('')
  const [messages, setMessages] = useState([])
  const [players, setPlayers] = useState([])
  const [playerPos, setPlayerPos] = useState([0, 0, 0])
  const [liked, setLiked] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const wsRef = useRef(null)
  const chatRef = useRef(null)

  useEffect(() => {
    axios.get(`/games/${id}`)
      .then(res => {
        setGame(res.data)
        axios.post(`/games/${id}/play`).catch(() => {})
      })
      .catch(() => navigate('/games'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!game) return
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${proto}//${window.location.host}/ws`
    try {
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws
      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'join', gameId: Number(id), userId: user.id, username: user.username }))
      }
      ws.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data)
          if (data.type === 'chat') setMessages(m => [...m.slice(-50), data])
          if (data.type === 'players') setPlayers(data.players || [])
          if (data.type === 'system') setMessages(m => [...m.slice(-50), { ...data, system: true }])
        } catch {}
      }
      ws.onclose = () => {}
      return () => { ws.close() }
    } catch (e) {}
  }, [game])

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages])

  const sendChat = (e) => {
    e.preventDefault()
    const trimmed = chatMsg.trim()
    if (!trimmed || !wsRef.current) return
    wsRef.current.send(JSON.stringify({ type: 'chat', message: trimmed, username: user.username, gameId: Number(id) }))
    setChatMsg('')
  }

  const toggleLike = async () => {
    try {
      await axios.post(`/games/${id}/like`)
      setLiked(!liked)
      setGame(g => ({ ...g, likes: g.likes + (liked ? -1 : 1) }))
    } catch {}
  }

  if (loading) return <div className="flex items-center justify-center h-screen bg-brand-darker"><div className="loading-spinner" /></div>
  if (!game) return null

  return (
    <div className="h-screen bg-black flex flex-col overflow-hidden">
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent">
        <button onClick={() => navigate('/games')} className="flex items-center gap-2 text-white/80 hover:text-white text-sm bg-black/30 px-3 py-1.5 rounded-lg transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Retour
        </button>
        <div className="flex items-center gap-3">
          <h2 className="font-bold text-white text-sm hidden sm:block">{game.title}</h2>
          <div className="flex items-center gap-2 text-xs text-white/70">
            <Users className="w-3.5 h-3.5" />
            {players.length + 1}
          </div>
          <button onClick={toggleLike} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${liked ? 'bg-red-500/20 text-red-400' : 'bg-white/10 text-white/70 hover:text-white'}`}>
            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-red-400' : ''}`} />
            {game.likes || 0}
          </button>
          <button onClick={() => setChatOpen(!chatOpen)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 text-white/70 hover:text-white transition-colors">
            <MessageCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!playing ? (
        <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-brand-darker to-brand-dark bg-grid">
          <div className="text-center">
            <div className="text-8xl mb-6">🎮</div>
            <h1 className="text-3xl font-black text-white mb-2">{game.title}</h1>
            <p className="text-gray-400 mb-2">par {game.author_name}</p>
            <p className="text-gray-500 text-sm mb-8 max-w-md">{game.description || 'Aucune description'}</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setPlaying(true)}
                className="btn-primary flex items-center gap-2 px-8 py-4 text-lg"
              >
                Jouer maintenant
              </button>
            </div>
            <p className="text-xs text-gray-600 mt-4">WASD / Flèches pour se déplacer · Espace pour sauter · Clic pour verrouiller la caméra</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 relative">
          <Canvas shadows camera={{ position: [0, 1.7, 5], fov: 75 }}>
            <Suspense fallback={null}>
              <GameScene sceneData={game.scene_data} playerPos={playerPos} setPlayerPos={setPlayerPos} />
            </Suspense>
          </Canvas>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3 text-xs text-white/50">
            <span>WASD · Se déplacer</span>
            <span>Espace · Sauter</span>
            <span>ESC · Libérer</span>
          </div>
        </div>
      )}

      {chatOpen && (
        <div className="absolute right-4 bottom-4 z-30 w-80 bg-brand-card/90 backdrop-blur rounded-xl border border-brand-border flex flex-col" style={{ height: 350 }}>
          <div className="flex items-center justify-between px-3 py-2 border-b border-brand-border">
            <span className="text-sm font-medium text-white">Chat</span>
            <button onClick={() => setChatOpen(false)} className="text-gray-400 hover:text-white"><X className="w-4 h-4" /></button>
          </div>
          <div ref={chatRef} className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.length === 0 && <p className="text-xs text-gray-600 text-center">Aucun message</p>}
            {messages.map((m, i) => (
              <div key={i} className={m.system ? 'text-center' : 'chat-bubble'}>
                {m.system
                  ? <span className="text-xs text-gray-500 italic">{m.message}</span>
                  : <>
                      <span className={`text-xs font-bold ${m.username === user.username ? 'text-brand-primary' : 'text-yellow-400'}`}>{m.username}: </span>
                      <span className="text-xs text-gray-300">{m.message}</span>
                    </>
                }
              </div>
            ))}
          </div>
          <form onSubmit={sendChat} className="flex gap-2 p-2 border-t border-brand-border">
            <input
              className="flex-1 bg-brand-dark text-white text-xs px-3 py-1.5 rounded-lg border border-brand-border focus:outline-none focus:border-brand-primary"
              value={chatMsg}
              onChange={e => setChatMsg(e.target.value)}
              placeholder="Message..."
              maxLength={200}
            />
            <button type="submit" className="p-1.5 bg-brand-primary rounded-lg text-white hover:bg-brand-secondary">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
