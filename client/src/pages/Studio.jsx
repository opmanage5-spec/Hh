import React, { useState, useEffect, useRef, Suspense, useCallback } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Grid, Plane } from '@react-three/drei'
import * as THREE from 'three'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import {
  Save, Play, RotateCcw, Trash2, Plus, Settings, Layers, Code,
  Move, RotateCw, Maximize, Palette, X, FileCode, FilePlus,
  Edit3, Check, ChevronRight, ChevronDown, Sparkles, Send,
  Bot, Copy, Download, FolderOpen, AlertCircle, Loader2
} from 'lucide-react'

// ─── Constants ───────────────────────────────────────────────────────────────
const OBJECTS = [
  { type: 'box',      label: 'Cube',      color: '#3B82F6', emoji: '⬜' },
  { type: 'sphere',   label: 'Sphère',    color: '#10B981', emoji: '🔵' },
  { type: 'cylinder', label: 'Cylindre',  color: '#F59E0B', emoji: '🟡' },
  { type: 'ramp',     label: 'Rampe',     color: '#8B5CF6', emoji: '📐' },
]
const COLORS = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#06B6D4','#84CC16','#F97316','#FFFFFF','#6B7280','#111827']

const DEFAULT_SCRIPT = `-- main.lua – Script principal du jeu
-- BlockVerse Script Engine v1.0

local speed = 10
local jumpForce = 15

-- Appelé quand un joueur rejoint
function onPlayerJoin(player)
  print("Bienvenue " .. player.name .. " !")
  player.coins = player.coins + 10
  game.broadcast(player.name .. " a rejoint le jeu !")
end

-- Appelé quand un joueur quitte
function onPlayerLeave(player)
  game.broadcast(player.name .. " a quitté le jeu.")
end

-- Mise à jour chaque frame (dt = delta time en secondes)
function onUpdate(dt)
  -- Logique de jeu ici
end

-- Configuration du jeu
game.gravity    = 9.81
game.maxPlayers = 8
game.title      = "Mon Jeu"
`

// ─── Resize Hook ─────────────────────────────────────────────────────────────
function useResize(initialSize, min, max, direction = 'horizontal') {
  const [size, setSize] = useState(initialSize)
  const dragging = useRef(false)
  const startPos = useRef(0)
  const startSize = useRef(initialSize)

  const onMouseDown = useCallback((e) => {
    e.preventDefault()
    dragging.current = true
    startPos.current = direction === 'horizontal' ? e.clientX : e.clientY
    startSize.current = size

    const onMove = (ev) => {
      if (!dragging.current) return
      const delta = direction === 'horizontal'
        ? ev.clientX - startPos.current
        : ev.clientY - startPos.current
      setSize(s => Math.min(max, Math.max(min, startSize.current + delta)))
    }
    const onUp = () => {
      dragging.current = false
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [size, min, max, direction])

  return [size, onMouseDown]
}

// ─── 3D Scene ─────────────────────────────────────────────────────────────────
function SceneObject({ obj, selected, onSelect }) {
  const ref = useRef()
  const color = new THREE.Color(obj.color || '#3B82F6')
  const pos = obj.position || [0, 0, 0]
  const scale = obj.scale || [1, 1, 1]
  const rotation = obj.rotation || [0, 0, 0]

  const onClick = (e) => { e.stopPropagation(); onSelect(obj.id) }

  const mat = <meshStandardMaterial color={color} roughness={0.4} metalness={0.15} />
  const matSelected = <meshStandardMaterial color={color} roughness={0.4} metalness={0.15} emissive={color} emissiveIntensity={0.2} />

  if (obj.type === 'sphere') return (
    <mesh ref={ref} position={pos} scale={scale} rotation={rotation} onClick={onClick} castShadow receiveShadow>
      <sphereGeometry args={[0.5, 20, 20]} />
      {selected ? matSelected : mat}
    </mesh>
  )
  if (obj.type === 'cylinder') return (
    <mesh ref={ref} position={pos} scale={scale} rotation={rotation} onClick={onClick} castShadow receiveShadow>
      <cylinderGeometry args={[0.5, 0.5, 1, 20]} />
      {selected ? matSelected : mat}
    </mesh>
  )
  return (
    <mesh ref={ref} position={pos} scale={scale} rotation={rotation} onClick={onClick} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      {selected ? matSelected : mat}
    </mesh>
  )
}

function Scene({ objects, selectedId, onSelect, onDeselect }) {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 12, 6]} intensity={1.2} castShadow shadow-mapSize={[2048, 2048]} />
      <directionalLight position={[-6, 6, -6]} intensity={0.3} />
      <Plane args={[200, 200]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial color="#0d1b2a" roughness={1} />
      </Plane>
      <Grid args={[200, 200]} cellSize={1} cellThickness={0.3} cellColor="#1e2d3d"
        sectionSize={5} sectionThickness={0.8} sectionColor="#2d4a6a" fadeDistance={60} infiniteGrid />
      {objects.map(obj => (
        <SceneObject key={obj.id} obj={obj} selected={selectedId === obj.id} onSelect={onSelect} />
      ))}
      <mesh onClick={onDeselect} position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
      <OrbitControls makeDefault enableDamping dampingFactor={0.05} />
    </>
  )
}

// ─── Script File System ───────────────────────────────────────────────────────
let fileCounter = 3
const DEFAULT_FILES = [
  { id: 1, name: 'main.lua',   content: DEFAULT_SCRIPT, type: 'script' },
  { id: 2, name: 'config.lua', content: '-- Configuration du jeu\nlocal Config = {}\n\nConfig.MAP_SIZE = 100\nConfig.SPAWN_POINTS = {\n  {x=0, y=1, z=0},\n  {x=10, y=1, z=10},\n}\nConfig.TEAM_MODE = false\n\nreturn Config\n', type: 'module' },
]

function FileExplorer({ files, activeId, onSelect, onCreate, onRename, onDelete }) {
  const [renamingId, setRenamingId] = useState(null)
  const [renameVal, setRenameVal] = useState('')

  const startRename = (f, e) => {
    e.stopPropagation()
    setRenamingId(f.id)
    setRenameVal(f.name)
  }
  const confirmRename = (id) => {
    if (renameVal.trim()) onRename(id, renameVal.trim())
    setRenamingId(null)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-brand-border shrink-0">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Fichiers</span>
        <button onClick={onCreate} title="Nouveau fichier"
          className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-brand-primary transition-colors">
          <FilePlus className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {files.map(f => (
          <div key={f.id}
            onClick={() => onSelect(f.id)}
            className={`group flex items-center gap-2 px-3 py-1.5 cursor-pointer transition-colors
              ${activeId === f.id ? 'bg-brand-primary/20 text-brand-primary' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
          >
            <FileCode className="w-3.5 h-3.5 shrink-0" />
            {renamingId === f.id ? (
              <input
                autoFocus
                className="flex-1 bg-brand-dark text-white text-xs px-1 py-0.5 rounded border border-brand-primary outline-none"
                value={renameVal}
                onChange={e => setRenameVal(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') confirmRename(f.id); if (e.key === 'Escape') setRenamingId(null) }}
                onBlur={() => confirmRename(f.id)}
                onClick={e => e.stopPropagation()}
              />
            ) : (
              <span className="flex-1 text-xs truncate">{f.name}</span>
            )}
            <div className="hidden group-hover:flex items-center gap-1">
              <button onClick={(e) => startRename(f, e)} className="p-0.5 rounded hover:bg-white/10">
                <Edit3 className="w-3 h-3" />
              </button>
              {files.length > 1 && (
                <button onClick={(e) => { e.stopPropagation(); onDelete(f.id) }} className="p-0.5 rounded hover:bg-red-500/20 text-red-400">
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Code Editor ─────────────────────────────────────────────────────────────
function CodeEditor({ content, onChange, height }) {
  const textareaRef = useRef()
  const linesRef = useRef()

  const lines = content.split('\n')

  const syncScroll = () => {
    if (linesRef.current && textareaRef.current) {
      linesRef.current.scrollTop = textareaRef.current.scrollTop
    }
  }

  const handleTab = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      const ta = e.target
      const start = ta.selectionStart
      const end = ta.selectionEnd
      const newVal = content.substring(0, start) + '  ' + content.substring(end)
      onChange(newVal)
      setTimeout(() => { ta.selectionStart = ta.selectionEnd = start + 2 }, 0)
    }
  }

  return (
    <div className="flex h-full overflow-hidden font-mono text-xs" style={{ height }}>
      {/* Line numbers */}
      <div ref={linesRef} className="bg-brand-darker text-gray-600 text-right select-none overflow-hidden shrink-0"
        style={{ minWidth: 36, paddingTop: 12, paddingRight: 8, paddingLeft: 4 }}>
        {lines.map((_, i) => (
          <div key={i} style={{ lineHeight: '1.6rem', height: '1.6rem' }}>{i + 1}</div>
        ))}
      </div>
      {/* Editor */}
      <textarea
        ref={textareaRef}
        className="flex-1 bg-brand-darker text-green-300 resize-none outline-none border-none p-3 leading-relaxed overflow-auto"
        style={{ lineHeight: '1.6rem', tabSize: 2 }}
        value={content}
        onChange={e => onChange(e.target.value)}
        onKeyDown={handleTab}
        onScroll={syncScroll}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
      />
    </div>
  )
}

// ─── AI Assistant ─────────────────────────────────────────────────────────────
function AIAssistant({ gameTitle, onInsertCode }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: '👋 Bonjour ! Je suis **BlockAI**, ton assistant IA pour créer des jeux.\n\nJe peux :\n- 📝 Générer des **scripts Lua** pour ton jeu\n- 🎲 Créer des **objets 3D** (JSON)\n- 💡 Répondre à tes **questions** sur le développement\n\nQue veux-tu créer ?' }
  ])
  const [input, setInput] = useState('')
  const [mode, setMode] = useState('chat')
  const [loading, setLoading] = useState(false)
  const chatRef = useRef()

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages])

  const send = async (e) => {
    e?.preventDefault()
    if (!input.trim() || loading) return

    const userMsg = input.trim()
    setInput('')
    setMessages(m => [...m, { role: 'user', content: userMsg }])
    setLoading(true)

    try {
      const res = await axios.post('/api/ai/generate', {
        prompt: userMsg,
        type: mode,
        context: gameTitle
      })
      setMessages(m => [...m, { role: 'assistant', content: res.data.result, type: res.data.type }])
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Erreur de connexion à l\'IA'
      setMessages(m => [...m, { role: 'assistant', content: `❌ ${errMsg}`, error: true }])
    } finally {
      setLoading(false)
    }
  }

  const isCode = (msg) => msg.role === 'assistant' && (msg.type === 'script' || msg.type === 'object' || msg.content?.includes('```') || msg.content?.startsWith('--') || msg.content?.startsWith('{'))

  const extractCode = (content) => {
    const match = content.match(/```(?:lua|json)?\n?([\s\S]*?)```/)
    return match ? match[1].trim() : content.trim()
  }

  const renderContent = (msg) => {
    const lines = msg.content.split('\n')
    return lines.map((line, i) => {
      if (line.startsWith('**') && line.endsWith('**')) {
        return <strong key={i} className="text-white">{line.slice(2, -2)}</strong>
      }
      if (line.startsWith('- ')) return <div key={i} className="flex items-start gap-1"><span className="text-brand-primary mt-0.5">•</span><span>{line.slice(2)}</span></div>
      return <span key={i}>{line}{i < lines.length - 1 ? '\n' : ''}</span>
    })
  }

  const QUICK_PROMPTS = [
    { label: '⚔️ Combat PvP', prompt: 'Crée un système de combat PvP avec vie et dégâts', mode: 'script' },
    { label: '🏆 Score', prompt: 'Crée un système de score et leaderboard', mode: 'script' },
    { label: '🌊 Vagues', prompt: 'Crée un système de vagues ennemies progressives', mode: 'script' },
    { label: '🚀 Boost', prompt: 'Crée des plateformes de saut/boost pour le joueur', mode: 'object' },
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-brand-border shrink-0">
        <Bot className="w-4 h-4 text-brand-primary" />
        <span className="text-xs font-semibold text-white">BlockAI</span>
        <div className="flex gap-1 ml-auto bg-brand-dark rounded-lg p-0.5">
          {[
            { id: 'chat', label: '💬 Chat' },
            { id: 'script', label: '📝 Script' },
            { id: 'object', label: '🎲 Objet' },
          ].map(({ id, label }) => (
            <button key={id} onClick={() => setMode(id)}
              className={`px-2 py-1 rounded text-xs font-medium transition-all
                ${mode === id ? 'bg-brand-primary text-white' : 'text-gray-400 hover:text-white'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div ref={chatRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs
              ${msg.role === 'user' ? 'bg-brand-primary' : 'bg-purple-600'}`}>
              {msg.role === 'user' ? '👤' : '🤖'}
            </div>
            <div className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed
              ${msg.role === 'user'
                ? 'bg-brand-primary/20 text-white rounded-tr-none'
                : msg.error
                  ? 'bg-red-900/30 text-red-300 border border-red-500/20'
                  : isCode(msg)
                    ? 'bg-brand-darker border border-brand-border text-green-300 font-mono w-full'
                    : 'bg-brand-card border border-brand-border text-gray-200 rounded-tl-none'
              }`}>
              {isCode(msg) ? (
                <div>
                  <div className="flex items-center justify-between mb-2 pb-2 border-b border-brand-border">
                    <span className="text-xs text-gray-500 font-sans">
                      {msg.type === 'object' ? '📦 JSON Object' : '📝 Script Lua'}
                    </span>
                    <div className="flex gap-1 font-sans">
                      <button onClick={() => { navigator.clipboard.writeText(extractCode(msg.content)); toast.success('Copié !') }}
                        className="flex items-center gap-1 text-xs text-gray-400 hover:text-white px-2 py-0.5 rounded hover:bg-white/10 transition-colors">
                        <Copy className="w-3 h-3" />Copier
                      </button>
                      <button onClick={() => onInsertCode(extractCode(msg.content), msg.type)}
                        className="flex items-center gap-1 text-xs bg-brand-primary/20 text-brand-primary hover:bg-brand-primary hover:text-white px-2 py-0.5 rounded transition-colors">
                        <Download className="w-3 h-3" />Insérer
                      </button>
                    </div>
                  </div>
                  <pre className="whitespace-pre-wrap text-xs overflow-x-auto">{extractCode(msg.content)}</pre>
                </div>
              ) : (
                <div className="whitespace-pre-wrap">{renderContent(msg)}</div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-xs shrink-0">🤖</div>
            <div className="bg-brand-card border border-brand-border rounded-xl rounded-tl-none px-3 py-2 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 text-brand-primary animate-spin" />
              <span className="text-xs text-gray-400">BlockAI réfléchit…</span>
            </div>
          </div>
        )}
      </div>

      {messages.length <= 1 && (
        <div className="px-3 pb-2 grid grid-cols-2 gap-1.5 shrink-0">
          {QUICK_PROMPTS.map((q, i) => (
            <button key={i} onClick={() => { setMode(q.mode); setInput(q.prompt) }}
              className="text-left px-2 py-1.5 text-xs bg-brand-dark border border-brand-border rounded-lg hover:border-brand-primary hover:bg-brand-primary/10 text-gray-300 hover:text-white transition-all">
              {q.label}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={send} className="flex gap-2 p-2 border-t border-brand-border shrink-0">
        <input
          className="flex-1 bg-brand-dark text-white text-xs px-3 py-2 rounded-lg border border-brand-border focus:outline-none focus:border-brand-primary placeholder-gray-600"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={mode === 'script' ? 'Décris le script à générer…' : mode === 'object' ? 'Décris l\'objet 3D…' : 'Pose ta question…'}
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()}
          className="p-2 bg-brand-primary rounded-lg text-white hover:bg-brand-secondary disabled:opacity-40 transition-colors">
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  )
}

// ─── Main Studio Component ────────────────────────────────────────────────────
export default function Studio() {
  const { user } = useAuth()
  const [objects, setObjects] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [gameTitle, setGameTitle] = useState('Mon Nouveau Jeu')
  const [gameDesc, setGameDesc] = useState('')
  const [gameGenre, setGameGenre] = useState('Aventure')
  const [leftPanel, setLeftPanel] = useState('explorer')
  const [saving, setSaving] = useState(false)
  const [gameId, setGameId] = useState(null)
  const [gizmoMode, setGizmoMode] = useState('translate')
  const [scriptFiles, setScriptFiles] = useState(DEFAULT_FILES)
  const [activeFileId, setActiveFileId] = useState(1)
  const [bottomTab, setBottomTab] = useState('scripts')
  const [showSettings, setShowSettings] = useState(false)
  const nextObjId = useRef(1)

  // Resizable panels
  const [leftWidth, onLeftResize] = useResize(220, 160, 380, 'horizontal')
  const [rightWidth, onRightResize] = useResize(220, 160, 380, 'horizontal')
  const [bottomHeight, onBottomResize] = useResize(260, 140, 500, 'vertical')

  const selected = objects.find(o => o.id === selectedId)
  const activeFile = scriptFiles.find(f => f.id === activeFileId)

  // ── Object operations ──
  const addObject = (type) => {
    const obj = {
      id: nextObjId.current++,
      type,
      position: [Math.random() * 6 - 3, 0.5, Math.random() * 6 - 3],
      scale: [1, 1, 1],
      rotation: [0, 0, 0],
      color: COLORS[Math.floor(Math.random() * 8)],
      name: `${type}_${nextObjId.current}`,
      properties: { collidable: true, anchored: false, mass: 1 }
    }
    setObjects(p => [...p, obj])
    setSelectedId(obj.id)
    toast.success(`${type} ajouté`)
  }

  const deleteSelected = () => {
    if (!selectedId) return
    setObjects(p => p.filter(o => o.id !== selectedId))
    setSelectedId(null)
  }

  const updateSelected = (updates) =>
    setObjects(p => p.map(o => o.id === selectedId ? { ...o, ...updates } : o))

  // ── Script file operations ──
  const createFile = () => {
    const id = ++fileCounter
    const name = `script_${id}.lua`
    setScriptFiles(f => [...f, { id, name, content: `-- ${name}\n\n`, type: 'script' }])
    setActiveFileId(id)
    setBottomTab('scripts')
    toast.success('Fichier créé')
  }

  const renameFile = (id, name) => {
    const safe = name.endsWith('.lua') ? name : name + '.lua'
    setScriptFiles(f => f.map(x => x.id === id ? { ...x, name: safe } : x))
  }

  const deleteFile = (id) => {
    setScriptFiles(f => f.filter(x => x.id !== id))
    if (activeFileId === id) setActiveFileId(scriptFiles.find(x => x.id !== id)?.id)
  }

  const updateFileContent = (id, content) =>
    setScriptFiles(f => f.map(x => x.id === id ? { ...x, content } : x))

  // ── AI insert ──
  const onInsertCode = (code, type) => {
    if (type === 'object') {
      try {
        const parsed = JSON.parse(code)
        const obj = {
          id: nextObjId.current++,
          type: parsed.type || 'box',
          position: parsed.position || [0, 0.5, 0],
          scale: parsed.scale || [1, 1, 1],
          rotation: parsed.rotation || [0, 0, 0],
          color: parsed.color || '#3B82F6',
          name: parsed.name || `ai_object_${nextObjId.current}`,
          properties: parsed.properties || { collidable: true, anchored: false, mass: 1 }
        }
        setObjects(p => [...p, obj])
        toast.success('Objet 3D inséré dans la scène !')
      } catch {
        toast.error('JSON invalide, impossible d\'insérer l\'objet')
      }
    } else {
      if (activeFile) {
        updateFileContent(activeFileId, activeFile.content + '\n\n' + code)
        setBottomTab('scripts')
        toast.success('Code inséré dans ' + activeFile.name)
      }
    }
  }

  // ── Save ──
  const saveGame = async () => {
    setSaving(true)
    try {
      const data = {
        title: gameTitle, description: gameDesc, genre: gameGenre,
        scene_data: { objects },
        script_data: { files: scriptFiles }
      }
      if (gameId) {
        await axios.put(`/games/${gameId}`, data)
      } else {
        const res = await axios.post('/games', data)
        setGameId(res.data.id)
      }
      toast.success('Jeu sauvegardé !')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur de sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  // ── Right panel coord input ──
  const CoordInput = ({ label, propKey, axisIndex, step = 0.5 }) => (
    <div>
      <label className="text-xs text-gray-600">{label}</label>
      <input
        type="number" step={step}
        className="input-field text-xs py-1 text-center w-full"
        value={selected?.[propKey]?.[axisIndex]?.toFixed(2) ?? 0}
        onChange={e => {
          const arr = [...(selected[propKey] || [0, 0, 0])]
          arr[axisIndex] = parseFloat(e.target.value) || 0
          updateSelected({ [propKey]: arr })
        }}
      />
    </div>
  )

  return (
    <div className="pt-16 h-screen flex flex-col bg-brand-darker overflow-hidden select-none">

      {/* ── Top bar ── */}
      <div className="h-11 bg-brand-card border-b border-brand-border flex items-center px-3 gap-3 shrink-0">
        <input
          className="bg-transparent text-white font-bold text-sm border-none outline-none w-52 hover:bg-white/5 px-2 py-1 rounded truncate"
          value={gameTitle}
          onChange={e => setGameTitle(e.target.value)}
        />
        <span className="text-gray-600 text-xs hidden sm:block">{objects.length} objets · {scriptFiles.length} scripts</span>

        <div className="flex gap-1 ml-auto">
          <button onClick={() => setShowSettings(s => !s)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded transition-colors ${showSettings ? 'bg-brand-primary/20 text-brand-primary' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => { setObjects([]); setSelectedId(null); nextObjId.current = 1 }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-400 hover:text-white hover:bg-white/5 rounded transition-colors">
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:block">Reset</span>
          </button>
          <button className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-green-400 hover:text-white hover:bg-green-500/10 rounded border border-green-500/20 transition-colors">
            <Play className="w-3.5 h-3.5" />
            <span className="hidden sm:block">Tester</span>
          </button>
          <button onClick={saveGame} disabled={saving}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-brand-primary text-white rounded hover:bg-brand-secondary disabled:opacity-60 transition-colors">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span className="hidden sm:block">Sauvegarder</span>
          </button>
        </div>
      </div>

      {/* ── Settings overlay ── */}
      {showSettings && (
        <div className="absolute top-27 right-4 z-50 w-72 bg-brand-card border border-brand-border rounded-xl shadow-2xl p-4 animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">Paramètres du jeu</h3>
            <button onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-white"><X className="w-4 h-4" /></button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Titre</label>
              <input className="input-field text-xs py-2" value={gameTitle} onChange={e => setGameTitle(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Description</label>
              <textarea className="input-field text-xs py-2 resize-none" rows={3} value={gameDesc} onChange={e => setGameDesc(e.target.value)} placeholder="Décris ton jeu…" />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Genre</label>
              <select className="input-field text-xs py-2" value={gameGenre} onChange={e => setGameGenre(e.target.value)}>
                {['Aventure','Action','Puzzle','Course','Combat','RPG','Simulation','Horreur','Plateforme'].map(g => <option key={g}>{g}</option>)}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ── Main layout ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── LEFT SIDEBAR (resizable) ── */}
        <div className="flex flex-col bg-brand-card border-r border-brand-border shrink-0 overflow-hidden" style={{ width: leftWidth }}>
          {/* Tabs */}
          <div className="flex border-b border-brand-border shrink-0">
            {[
              { id: 'explorer', icon: FolderOpen, label: 'Explorer' },
              { id: 'objects',  icon: Layers,    label: 'Objets'   },
            ].map(({ id, icon: Icon, label }) => (
              <button key={id} onClick={() => setLeftPanel(id)}
                className={`flex-1 py-2 flex flex-col items-center gap-0.5 text-xs transition-colors
                  ${leftPanel === id ? 'bg-brand-primary/20 text-brand-primary border-b-2 border-brand-primary' : 'text-gray-400 hover:text-white'}`}>
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Explorer – Scene objects */}
          {leftPanel === 'explorer' && (
            <div className="flex-1 overflow-y-auto">
              <div className="px-3 py-2 border-b border-brand-border">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Scène ({objects.length})</span>
              </div>
              {objects.length === 0
                ? <p className="text-xs text-gray-600 text-center py-6 px-3">Ajoute des objets depuis l'onglet Objets</p>
                : objects.map(obj => (
                  <div key={obj.id}
                    onClick={() => setSelectedId(obj.id === selectedId ? null : obj.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 cursor-pointer text-xs transition-colors
                      ${selectedId === obj.id ? 'bg-brand-primary/20 text-brand-primary' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                    <span>{obj.type === 'sphere' ? '🔵' : obj.type === 'cylinder' ? '🟡' : '⬜'}</span>
                    <span className="truncate flex-1">{obj.name}</span>
                    {selectedId === obj.id && <ChevronRight className="w-3 h-3 shrink-0" />}
                  </div>
                ))
              }
            </div>
          )}

          {/* Objects palette */}
          {leftPanel === 'objects' && (
            <div className="p-3 space-y-3 overflow-y-auto flex-1">
              <p className="text-xs text-gray-500 uppercase tracking-wider">Ajouter un objet</p>
              <div className="grid grid-cols-2 gap-2">
                {OBJECTS.map(obj => (
                  <button key={obj.type} onClick={() => addObject(obj.type)}
                    className="flex flex-col items-center gap-1 p-2.5 bg-brand-dark border border-brand-border rounded-lg hover:border-brand-primary hover:bg-brand-primary/10 transition-all text-xs text-gray-300 hover:text-white">
                    <span className="text-xl">{obj.emoji}</span>
                    {obj.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Left resize handle */}
        <div
          onMouseDown={onLeftResize}
          className="w-1 bg-brand-border hover:bg-brand-primary cursor-col-resize shrink-0 transition-colors active:bg-brand-primary"
        />

        {/* ── CENTER COLUMN ── */}
        <div className="flex flex-col flex-1 overflow-hidden min-w-0">

          {/* 3D Canvas */}
          <div className="relative flex-1 min-h-0">
            <Canvas shadows camera={{ position: [10, 8, 10], fov: 60 }}>
              <Suspense fallback={null}>
                <Scene objects={objects} selectedId={selectedId} onSelect={setSelectedId} onDeselect={() => setSelectedId(null)} />
              </Suspense>
            </Canvas>

            {/* Gizmo toolbar */}
            <div className="absolute top-3 left-3 flex gap-1.5">
              {[
                { mode: 'translate', icon: Move,     label: 'Déplacer (G)' },
                { mode: 'rotate',    icon: RotateCw,  label: 'Tourner (R)'  },
                { mode: 'scale',     icon: Maximize,  label: 'Échelle (S)'  },
              ].map(({ mode, icon: Icon, label }) => (
                <button key={mode} onClick={() => setGizmoMode(mode)} title={label}
                  className={`p-1.5 rounded-lg text-xs transition-all shadow
                    ${gizmoMode === mode ? 'bg-brand-primary text-white' : 'bg-brand-card/80 text-gray-300 hover:text-white border border-brand-border'}`}>
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>

            {/* Info bar */}
            <div className="absolute bottom-3 right-3 text-xs text-gray-500 bg-brand-card/80 px-3 py-1.5 rounded-lg border border-brand-border backdrop-blur">
              {selected ? `✏️ ${selected.name}` : `${objects.length} objet${objects.length !== 1 ? 's' : ''} · Clic pour sélectionner`}
            </div>
          </div>

          {/* Bottom resize handle */}
          <div
            onMouseDown={onBottomResize}
            className="h-1 bg-brand-border hover:bg-brand-primary cursor-row-resize shrink-0 transition-colors active:bg-brand-primary"
          />

          {/* ── BOTTOM PANEL (Scripts + IA) ── */}
          <div className="bg-brand-card border-t border-brand-border flex flex-col shrink-0 overflow-hidden" style={{ height: bottomHeight }}>
            {/* Bottom tabs */}
            <div className="flex items-center border-b border-brand-border shrink-0 bg-brand-darker">
              <div className="flex overflow-x-auto">
                {/* Script file tabs */}
                {scriptFiles.map(f => (
                  <button key={f.id}
                    onClick={() => { setActiveFileId(f.id); setBottomTab('scripts') }}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs border-r border-brand-border whitespace-nowrap transition-colors
                      ${bottomTab === 'scripts' && activeFileId === f.id
                        ? 'bg-brand-card text-white border-b-2 border-brand-primary'
                        : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}>
                    <FileCode className="w-3 h-3" />
                    {f.name}
                  </button>
                ))}
                {/* New file tab */}
                <button onClick={createFile} title="Nouveau fichier"
                  className="px-3 py-2 text-gray-500 hover:text-brand-primary hover:bg-white/5 transition-colors border-r border-brand-border">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              {/* AI tab */}
              <button onClick={() => setBottomTab('ai')}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs ml-auto border-l border-brand-border whitespace-nowrap transition-colors
                  ${bottomTab === 'ai' ? 'bg-purple-600/20 text-purple-300 border-b-2 border-purple-500' : 'text-gray-500 hover:text-purple-300 hover:bg-purple-600/10'}`}>
                <Sparkles className="w-3.5 h-3.5" />
                BlockAI
              </button>
            </div>

            {/* Script editor */}
            {bottomTab === 'scripts' && activeFile && (
              <div className="flex-1 overflow-hidden">
                <CodeEditor
                  content={activeFile.content}
                  onChange={content => updateFileContent(activeFileId, content)}
                  height="100%"
                />
              </div>
            )}

            {/* AI panel */}
            {bottomTab === 'ai' && (
              <div className="flex-1 overflow-hidden">
                <AIAssistant gameTitle={gameTitle} onInsertCode={onInsertCode} />
              </div>
            )}
          </div>
        </div>

        {/* Right resize handle */}
        <div
          onMouseDown={e => {
            e.preventDefault()
            const startX = e.clientX
            const startW = rightWidth
            const onMove = (ev) => {
              const delta = startX - ev.clientX
              const next = Math.min(380, Math.max(160, startW + delta))
              document.documentElement.style.setProperty('--right-w', next + 'px')
              document.querySelector('[data-rightpanel]').style.width = next + 'px'
            }
            const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
            window.addEventListener('mousemove', onMove)
            window.addEventListener('mouseup', onUp)
          }}
          className="w-1 bg-brand-border hover:bg-brand-primary cursor-col-resize shrink-0 transition-colors active:bg-brand-primary"
        />

        {/* ── RIGHT PANEL (Properties) ── */}
        <div data-rightpanel className="bg-brand-card border-l border-brand-border overflow-y-auto shrink-0" style={{ width: rightWidth }}>
          {selected ? (
            <div className="p-3 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Propriétés</h3>
                <button onClick={deleteSelected} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded transition-colors" title="Supprimer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Name */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Nom</label>
                <input className="input-field text-xs py-1.5" value={selected.name}
                  onChange={e => updateSelected({ name: e.target.value })} />
              </div>

              {/* Color */}
              <div>
                <label className="text-xs text-gray-500 mb-2 block flex items-center gap-1">
                  <Palette className="w-3 h-3" />Couleur
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {COLORS.map(c => (
                    <button key={c} onClick={() => updateSelected({ color: c })}
                      className={`w-6 h-6 rounded transition-all hover:scale-110 ${selected.color === c ? 'ring-2 ring-white scale-110' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <input type="color" value={selected.color}
                    onChange={e => updateSelected({ color: e.target.value })}
                    className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent" />
                  <input className="input-field text-xs py-1 flex-1 font-mono" value={selected.color}
                    onChange={e => updateSelected({ color: e.target.value })}
                    placeholder="#000000" />
                </div>
              </div>

              {/* Transform */}
              {[
                { label: 'Position', key: 'position', step: 0.5 },
                { label: 'Échelle',  key: 'scale',    step: 0.1 },
                { label: 'Rotation', key: 'rotation',  step: 0.1 },
              ].map(({ label, key, step }) => (
                <div key={key}>
                  <label className="text-xs text-gray-500 mb-1.5 block font-medium">{label}</label>
                  <div className="grid grid-cols-3 gap-1">
                    {['X', 'Y', 'Z'].map((axis, ai) => (
                      <div key={axis}>
                        <label className="text-xs text-gray-600 block text-center mb-0.5">{axis}</label>
                        <input
                          type="number" step={step}
                          className="input-field text-xs py-1 text-center w-full"
                          value={selected[key]?.[ai]?.toFixed(2) ?? 0}
                          onChange={e => {
                            const arr = [...(selected[key] || [0, 0, 0])]
                            arr[ai] = parseFloat(e.target.value) || 0
                            updateSelected({ [key]: arr })
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Physics */}
              <div>
                <label className="text-xs text-gray-500 mb-2 block font-medium">Physique</label>
                <div className="space-y-2 bg-brand-dark rounded-lg p-2">
                  {[['collidable', 'Collisions actives'], ['anchored', 'Ancré (immobile)']].map(([k, lbl]) => (
                    <label key={k} className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer hover:text-white">
                      <input type="checkbox" checked={selected.properties?.[k] || false}
                        onChange={e => updateSelected({ properties: { ...selected.properties, [k]: e.target.checked } })}
                        className="w-3.5 h-3.5 accent-brand-primary" />
                      {lbl}
                    </label>
                  ))}
                  <div>
                    <label className="text-xs text-gray-500 mb-0.5 block">Masse</label>
                    <input type="number" min={0.1} step={0.1}
                      className="input-field text-xs py-1 w-full"
                      value={selected.properties?.mass ?? 1}
                      onChange={e => updateSelected({ properties: { ...selected.properties, mass: parseFloat(e.target.value) || 1 } })}
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full p-4 text-center">
              <Layers className="w-8 h-8 text-gray-600 mb-3" />
              <p className="text-xs text-gray-500">Sélectionne un objet<br />pour voir ses propriétés</p>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
