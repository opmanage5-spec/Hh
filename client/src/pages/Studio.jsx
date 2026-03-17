import React, { useState, useEffect, useRef, Suspense } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Grid, Box, Sphere, Cylinder, Plane, TransformControls, Html } from '@react-three/drei'
import * as THREE from 'three'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import {
  Save, Play, RotateCcw, Trash2, Plus, ChevronDown, ChevronRight,
  Box as BoxIcon, Circle, Minus, Settings, Layers, Code, Package,
  Move, RotateCw, Maximize, Palette, Globe
} from 'lucide-react'

const OBJECTS = [
  { type: 'box', label: 'Cube', color: '#3B82F6', emoji: '⬜' },
  { type: 'sphere', label: 'Sphère', color: '#10B981', emoji: '⚫' },
  { type: 'cylinder', label: 'Cylindre', color: '#F59E0B', emoji: '🔵' },
  { type: 'ramp', label: 'Rampe', color: '#8B5CF6', emoji: '📐' },
]

const COLORS = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#06B6D4','#84CC16','#F97316','#FFFFFF','#6B7280','#1a1a1a']

function SceneObject({ obj, selected, onSelect }) {
  const ref = useRef()
  useFrame(() => {
    if (ref.current && selected) {
      ref.current.rotation.y += 0.01
    }
  })

  const handleClick = (e) => {
    e.stopPropagation()
    onSelect(obj.id)
  }

  const color = new THREE.Color(obj.color || '#3B82F6')
  const pos = obj.position || [0, 0, 0]
  const scale = obj.scale || [1, 1, 1]
  const rotation = obj.rotation || [0, 0, 0]

  if (obj.type === 'sphere') {
    return (
      <mesh ref={ref} position={pos} scale={scale} rotation={rotation} onClick={handleClick} castShadow receiveShadow>
        <sphereGeometry args={[0.5, 16, 16]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} wireframe={selected} />
      </mesh>
    )
  }
  if (obj.type === 'cylinder') {
    return (
      <mesh ref={ref} position={pos} scale={scale} rotation={rotation} onClick={handleClick} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.5, 1, 16]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} wireframe={selected} />
      </mesh>
    )
  }
  return (
    <mesh ref={ref} position={pos} scale={scale} rotation={rotation} onClick={handleClick} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} wireframe={selected} />
    </mesh>
  )
}

function Scene({ objects, selectedId, onSelect, onDeselect, gizmoMode }) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
      <directionalLight position={[-5, 5, -5]} intensity={0.3} />

      <Plane args={[100, 100]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial color="#0d1b2a" roughness={1} />
      </Plane>
      <Grid args={[100, 100]} cellSize={1} cellThickness={0.3} cellColor="#1f2937" sectionSize={5} sectionThickness={0.8} sectionColor="#374151" fadeDistance={50} infiniteGrid />

      {objects.map(obj => (
        <SceneObject key={obj.id} obj={obj} selected={selectedId === obj.id} onSelect={onSelect} />
      ))}

      <mesh onClick={onDeselect} position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[100, 100]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      <OrbitControls makeDefault enableDamping dampingFactor={0.05} />
    </>
  )
}

const DEFAULT_SCRIPT = `-- Script du jeu
-- Variables
local speed = 10
local jumpForce = 15

-- Événements
function onPlayerJoin(player)
  print("Bienvenue " .. player.name .. "!")
  player.coins = player.coins + 10
end

function onUpdate(dt)
  -- Mise à jour appelée chaque frame
end

-- Physique
game.gravity = 9.81
game.maxPlayers = 8
`

export default function Studio() {
  const { user } = useAuth()
  const [objects, setObjects] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [gameTitle, setGameTitle] = useState('Mon Nouveau Jeu')
  const [gameDesc, setGameDesc] = useState('')
  const [gameGenre, setGameGenre] = useState('Aventure')
  const [script, setScript] = useState(DEFAULT_SCRIPT)
  const [panel, setPanel] = useState('objects')
  const [saving, setSaving] = useState(false)
  const [gameId, setGameId] = useState(null)
  const [gizmoMode, setGizmoMode] = useState('translate')
  const [showSkybox, setShowSkybox] = useState(false)
  const nextId = useRef(1)

  const selected = objects.find(o => o.id === selectedId)

  const addObject = (type) => {
    const newObj = {
      id: nextId.current++,
      type,
      position: [Math.random() * 4 - 2, 0.5, Math.random() * 4 - 2],
      scale: [1, 1, 1],
      rotation: [0, 0, 0],
      color: COLORS[Math.floor(Math.random() * 8)],
      name: `${type}_${nextId.current}`,
      properties: { collidable: true, anchored: false, mass: 1 }
    }
    setObjects(prev => [...prev, newObj])
    setSelectedId(newObj.id)
    toast.success(`${type} ajouté`)
  }

  const deleteSelected = () => {
    if (!selectedId) return
    setObjects(prev => prev.filter(o => o.id !== selectedId))
    setSelectedId(null)
    toast('Objet supprimé')
  }

  const updateSelected = (updates) => {
    setObjects(prev => prev.map(o => o.id === selectedId ? { ...o, ...updates } : o))
  }

  const saveGame = async () => {
    setSaving(true)
    try {
      const data = { title: gameTitle, description: gameDesc, genre: gameGenre, scene_data: { objects }, script_data: { script } }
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

  const resetScene = () => {
    setObjects([])
    setSelectedId(null)
    nextId.current = 1
  }

  return (
    <div className="pt-16 h-screen flex flex-col bg-brand-darker overflow-hidden">
      <div className="h-12 bg-brand-card border-b border-brand-border flex items-center px-4 gap-4 shrink-0">
        <input
          className="bg-transparent text-white font-bold text-sm border-none outline-none w-48 hover:bg-white/5 px-2 py-1 rounded"
          value={gameTitle}
          onChange={e => setGameTitle(e.target.value)}
        />
        <div className="flex gap-1 ml-auto">
          <button onClick={resetScene} className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400 hover:text-white hover:bg-white/5 rounded transition-colors">
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-green-400 hover:text-white hover:bg-green-500/10 rounded transition-colors border border-green-500/20">
            <Play className="w-3.5 h-3.5" />
            Tester
          </button>
          <button onClick={saveGame} disabled={saving} className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-brand-primary text-white rounded hover:bg-brand-secondary transition-colors">
            {saving ? <div className="loading-spinner !w-3.5 !h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            Sauvegarder
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-56 bg-brand-card border-r border-brand-border flex flex-col studio-sidebar shrink-0">
          <div className="flex border-b border-brand-border">
            {[
              { id: 'objects', icon: Layers, label: 'Objets' },
              { id: 'script', icon: Code, label: 'Script' },
              { id: 'settings', icon: Settings, label: 'Config' },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setPanel(id)}
                className={`flex-1 py-2.5 flex flex-col items-center gap-0.5 text-xs transition-colors
                  ${panel === id ? 'bg-brand-primary/20 text-brand-primary border-b-2 border-brand-primary' : 'text-gray-400 hover:text-white'}`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {panel === 'objects' && (
            <div className="p-3 space-y-4 overflow-y-auto">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Ajouter</p>
                <div className="grid grid-cols-2 gap-2">
                  {OBJECTS.map(obj => (
                    <button key={obj.type} onClick={() => addObject(obj.type)}
                      className="flex flex-col items-center gap-1 p-2 bg-brand-dark border border-brand-border rounded-lg hover:border-brand-primary hover:bg-brand-primary/10 transition-all text-xs text-gray-300 hover:text-white">
                      <span className="text-xl">{obj.emoji}</span>
                      {obj.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Scène ({objects.length})</p>
                <div className="space-y-1">
                  {objects.map(obj => (
                    <div key={obj.id}
                      onClick={() => setSelectedId(obj.id === selectedId ? null : obj.id)}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer text-xs transition-colors
                        ${selectedId === obj.id ? 'bg-brand-primary/20 text-brand-primary' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                      <BoxIcon className="w-3 h-3" />
                      {obj.name}
                    </div>
                  ))}
                  {objects.length === 0 && <p className="text-xs text-gray-600 text-center py-4">Ajoute des objets</p>}
                </div>
              </div>
            </div>
          )}

          {panel === 'script' && (
            <div className="flex-1 flex flex-col p-3">
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Éditeur de Script (Lua)</p>
              <textarea
                className="flex-1 bg-brand-dark text-green-400 font-mono text-xs p-3 rounded-lg border border-brand-border focus:outline-none focus:border-brand-primary resize-none"
                value={script}
                onChange={e => setScript(e.target.value)}
                rows={20}
              />
            </div>
          )}

          {panel === 'settings' && (
            <div className="p-3 space-y-4 overflow-y-auto">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Informations du jeu</p>
                <div className="space-y-2">
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Titre</label>
                    <input className="input-field text-xs py-2" value={gameTitle} onChange={e => setGameTitle(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Description</label>
                    <textarea className="input-field text-xs py-2 resize-none" rows={3} value={gameDesc} onChange={e => setGameDesc(e.target.value)} placeholder="Décris ton jeu..." />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Genre</label>
                    <select className="input-field text-xs py-2" value={gameGenre} onChange={e => setGameGenre(e.target.value)}>
                      {['Aventure','Action','Puzzle','Course','Combat','RPG','Simulation','Horreur','Plateforme'].map(g => <option key={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 relative">
          <Canvas shadows camera={{ position: [10, 8, 10], fov: 60 }}>
            <Suspense fallback={null}>
              <Scene objects={objects} selectedId={selectedId} onSelect={setSelectedId} onDeselect={() => setSelectedId(null)} gizmoMode={gizmoMode} />
            </Suspense>
          </Canvas>

          <div className="absolute top-4 left-4 flex gap-2">
            {[
              { mode: 'translate', icon: Move, label: 'Déplacer' },
              { mode: 'rotate', icon: RotateCw, label: 'Tourner' },
              { mode: 'scale', icon: Maximize, label: 'Redimensionner' },
            ].map(({ mode, icon: Icon, label }) => (
              <button
                key={mode}
                onClick={() => setGizmoMode(mode)}
                title={label}
                className={`p-2 rounded-lg transition-all ${gizmoMode === mode ? 'bg-brand-primary text-white' : 'bg-brand-card/80 text-gray-300 hover:text-white border border-brand-border'}`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>

          <div className="absolute bottom-4 right-4 text-xs text-gray-500 bg-brand-card/80 px-3 py-1.5 rounded-lg border border-brand-border">
            {objects.length} objets · Clic pour sélectionner
          </div>
        </div>

        {selected && (
          <div className="w-56 bg-brand-card border-l border-brand-border p-4 overflow-y-auto studio-sidebar shrink-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white">Propriétés</h3>
              <button onClick={deleteSelected} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Nom</label>
                <input className="input-field text-xs py-1.5" value={selected.name} onChange={e => updateSelected({ name: e.target.value })} />
              </div>

              <div>
                <label className="text-xs text-gray-500 mb-2 block flex items-center gap-1"><Palette className="w-3 h-3" />Couleur</label>
                <div className="grid grid-cols-6 gap-1.5">
                  {COLORS.map(c => (
                    <button key={c} onClick={() => updateSelected({ color: c })}
                      className={`w-6 h-6 rounded border-2 transition-transform hover:scale-110 ${selected.color === c ? 'border-white scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>

              {['Position', 'Échelle', 'Rotation'].map((label, li) => {
                const key = ['position', 'scale', 'rotation'][li]
                return (
                  <div key={label}>
                    <label className="text-xs text-gray-500 mb-1 block">{label}</label>
                    <div className="grid grid-cols-3 gap-1">
                      {['X', 'Y', 'Z'].map((axis, ai) => (
                        <div key={axis}>
                          <label className="text-xs text-gray-600">{axis}</label>
                          <input
                            type="number"
                            step={key === 'rotation' ? 0.1 : 0.5}
                            className="input-field text-xs py-1 text-center"
                            value={selected[key]?.[ai]?.toFixed(1) || 0}
                            onChange={e => {
                              const arr = [...(selected[key] || [0,0,0])]
                              arr[ai] = parseFloat(e.target.value) || 0
                              updateSelected({ [key]: arr })
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}

              <div>
                <label className="text-xs text-gray-500 mb-2 block">Physique</label>
                <div className="space-y-1.5">
                  {[['collidable', 'Collisions'], ['anchored', 'Ancré']].map(([k, label]) => (
                    <label key={k} className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                      <input type="checkbox" checked={selected.properties?.[k] || false}
                        onChange={e => updateSelected({ properties: { ...selected.properties, [k]: e.target.checked } })}
                        className="w-3.5 h-3.5 accent-brand-primary" />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
