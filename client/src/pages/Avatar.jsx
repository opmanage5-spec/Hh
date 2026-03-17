import React, { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { Save, Shuffle, ChevronLeft, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'

const SKIN_COLORS = ['#FFDDB4', '#F4A460', '#D2691E', '#8B4513', '#FFE0BD', '#FFCD94', '#E8BEAC', '#C68642']
const HAIR_COLORS = ['#000000', '#4A3728', '#8B4513', '#D2691E', '#DAA520', '#FF6347', '#4169E1', '#9370DB']
const EYE_COLORS = ['#4A3728', '#1E90FF', '#32CD32', '#8B4513', '#708090', '#FF6347']
const HAIR_STYLES = ['👨', '🧑', '👱', '🧔', '👩', '💇', '🙆', '🧙']
const OUTFITS = [
  { id: 'default', label: 'Classique', emoji: '👕', color: '#3B82F6' },
  { id: 'ninja', label: 'Ninja', emoji: '🥷', color: '#1a1a1a' },
  { id: 'astronaut', label: 'Astronaute', emoji: '👨‍🚀', color: '#E2E8F0' },
  { id: 'knight', label: 'Chevalier', emoji: '⚔️', color: '#6B7280' },
  { id: 'wizard', label: 'Sorcier', emoji: '🧙', color: '#7C3AED' },
  { id: 'pirate', label: 'Pirate', emoji: '🏴‍☠️', color: '#1a1a1a' },
  { id: 'superhero', label: 'Super-héros', emoji: '🦸', color: '#DC2626' },
  { id: 'robot', label: 'Robot', emoji: '🤖', color: '#0EA5E9' },
]
const ACCESSORIES = [
  { id: 'none', label: 'Aucun', emoji: '✖️' },
  { id: 'glasses', label: 'Lunettes', emoji: '👓' },
  { id: 'sunglasses', label: 'Soleil', emoji: '🕶️' },
  { id: 'hat', label: 'Chapeau', emoji: '🎩' },
  { id: 'cap', label: 'Casquette', emoji: '🧢' },
  { id: 'crown', label: 'Couronne', emoji: '👑' },
  { id: 'mask', label: 'Masque', emoji: '😷' },
  { id: 'halo', label: 'Halo', emoji: '😇' },
]

export default function Avatar() {
  const { user, updateUser } = useAuth()
  const [avatar, setAvatar] = useState({
    skinColor: '#FFDDB4', hairColor: '#4A3728', eyeColor: '#4A3728',
    hairStyle: 0, outfit: 'default', accessory: 'none',
    bodyColor: '#3B82F6', ...(user?.avatar_data || {})
  })
  const [saving, setSaving] = useState(false)

  const set = (k, v) => setAvatar(a => ({ ...a, [k]: v }))

  const randomize = () => {
    setAvatar({
      skinColor: SKIN_COLORS[Math.floor(Math.random() * SKIN_COLORS.length)],
      hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
      eyeColor: EYE_COLORS[Math.floor(Math.random() * EYE_COLORS.length)],
      hairStyle: Math.floor(Math.random() * HAIR_STYLES.length),
      outfit: OUTFITS[Math.floor(Math.random() * OUTFITS.length)].id,
      accessory: ACCESSORIES[Math.floor(Math.random() * ACCESSORIES.length)].id,
      bodyColor: '#3B82F6',
    })
  }

  const save = async () => {
    setSaving(true)
    try {
      await axios.patch('/users/me', { avatar_data: avatar })
      updateUser({ avatar_data: avatar })
      toast.success('Avatar sauvegardé !')
    } catch { toast.error('Erreur de sauvegarde') }
    finally { setSaving(false) }
  }

  const currentOutfit = OUTFITS.find(o => o.id === avatar.outfit) || OUTFITS[0]
  const currentAccessory = ACCESSORIES.find(a => a.id === avatar.accessory) || ACCESSORIES[0]

  return (
    <div className="pt-16 min-h-screen">
      <div className="bg-gradient-to-b from-brand-card/50 to-transparent border-b border-brand-border py-8 px-4">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-3xl font-black text-white mb-1">Mon Avatar</h1>
          <p className="text-gray-400">Personnalise ton apparence</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="card p-8 text-center sticky top-20">
            <div className="relative inline-block mb-4">
              <div
                className="w-48 h-48 mx-auto rounded-3xl flex flex-col items-center justify-center text-8xl relative overflow-hidden border-4"
                style={{ backgroundColor: avatar.skinColor, borderColor: currentOutfit.color }}
              >
                <div className="absolute top-2 text-3xl">{currentAccessory.id !== 'none' ? currentAccessory.emoji : ''}</div>
                <div className="text-6xl">{currentOutfit.emoji}</div>
                <div className="absolute bottom-2 text-2xl" style={{ color: avatar.hairColor }}>
                  {HAIR_STYLES[avatar.hairStyle]}
                </div>
              </div>
            </div>
            <h2 className="text-xl font-black text-white mb-1">{user?.username}</h2>
            <p className="text-sm text-gray-400 mb-6">Niveau {user?.level || 1}</p>
            <div className="flex gap-2">
              <button onClick={randomize} className="flex-1 btn-secondary flex items-center justify-center gap-2 py-3">
                <Shuffle className="w-4 h-4" />
                Aléatoire
              </button>
              <button onClick={save} disabled={saving} className="flex-1 btn-primary flex items-center justify-center gap-2 py-3">
                {saving ? <div className="loading-spinner !w-4 !h-4" /> : <><Save className="w-4 h-4" />Sauvegarder</>}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Section title="Couleur de peau">
            <div className="flex flex-wrap gap-2">
              {SKIN_COLORS.map(c => (
                <button key={c} onClick={() => set('skinColor', c)}
                  className={`w-9 h-9 rounded-full border-2 transition-transform hover:scale-110 ${avatar.skinColor === c ? 'border-brand-primary scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </Section>

          <Section title="Couleur des cheveux">
            <div className="flex flex-wrap gap-2">
              {HAIR_COLORS.map(c => (
                <button key={c} onClick={() => set('hairColor', c)}
                  className={`w-9 h-9 rounded-full border-2 transition-transform hover:scale-110 ${avatar.hairColor === c ? 'border-brand-primary scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </Section>

          <Section title="Style de coiffure">
            <div className="grid grid-cols-4 gap-2">
              {HAIR_STYLES.map((h, i) => (
                <button key={i} onClick={() => set('hairStyle', i)}
                  className={`p-3 rounded-xl text-2xl transition-all ${avatar.hairStyle === i ? 'bg-brand-primary/20 border border-brand-primary' : 'bg-brand-dark border border-brand-border hover:border-brand-primary/50'}`}>
                  {h}
                </button>
              ))}
            </div>
          </Section>

          <Section title="Tenue">
            <div className="grid grid-cols-4 gap-2">
              {OUTFITS.map(o => (
                <button key={o.id} onClick={() => set('outfit', o.id)}
                  className={`p-3 rounded-xl text-center transition-all ${avatar.outfit === o.id ? 'bg-brand-primary/20 border border-brand-primary' : 'bg-brand-dark border border-brand-border hover:border-brand-primary/50'}`}>
                  <div className="text-2xl mb-1">{o.emoji}</div>
                  <div className="text-xs text-gray-300">{o.label}</div>
                </button>
              ))}
            </div>
          </Section>

          <Section title="Accessoires">
            <div className="grid grid-cols-4 gap-2">
              {ACCESSORIES.map(a => (
                <button key={a.id} onClick={() => set('accessory', a.id)}
                  className={`p-3 rounded-xl text-center transition-all ${avatar.accessory === a.id ? 'bg-brand-primary/20 border border-brand-primary' : 'bg-brand-dark border border-brand-border hover:border-brand-primary/50'}`}>
                  <div className="text-2xl mb-1">{a.emoji}</div>
                  <div className="text-xs text-gray-300">{a.label}</div>
                </button>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div className="card p-5">
      <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider">{title}</h3>
      {children}
    </div>
  )
}
