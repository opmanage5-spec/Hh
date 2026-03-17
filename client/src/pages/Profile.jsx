import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import GameCard from '../components/GameCard'
import { User, Gamepad2 as Gamepad2Icon, Trophy, Star, Edit3, Save, X, Calendar } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Profile() {
  const { id } = useParams()
  const { user, updateUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [games, setGames] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [bio, setBio] = useState('')
  const [activeTab, setActiveTab] = useState('games')

  const profileId = id || user?.id
  const isOwn = !id || Number(id) === user?.id

  useEffect(() => {
    if (!profileId) return
    Promise.all([
      axios.get(`/users/${profileId}`),
      axios.get(`/games?author=${profileId}`)
    ]).then(([p, g]) => {
      setProfile(p.data)
      setBio(p.data.bio || '')
      setGames(g.data.games || [])
    }).catch(console.error).finally(() => setLoading(false))
  }, [profileId])

  const saveBio = async () => {
    try {
      await axios.patch('/users/me', { bio })
      setProfile(p => ({ ...p, bio }))
      updateUser({ bio })
      toast.success('Profil mis à jour')
      setEditing(false)
    } catch { toast.error('Erreur de mise à jour') }
  }

  if (loading) return <div className="pt-16 flex justify-center items-center min-h-screen"><div className="loading-spinner" /></div>
  if (!profile) return <div className="pt-16 text-center py-20 text-gray-400">Profil introuvable</div>

  return (
    <div className="pt-16 min-h-screen">
      <div className="bg-gradient-to-b from-brand-primary/10 to-transparent border-b border-brand-border">
        <div className="max-w-4xl mx-auto px-4 py-10">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-4xl font-black text-white neon-border">
                {profile.username?.[0]?.toUpperCase()}
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-brand-darker" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h1 className="text-3xl font-black text-white mb-1">{profile.username}</h1>
              <p className="text-gray-400 text-sm mb-3 flex items-center gap-2 justify-center sm:justify-start">
                <Calendar className="w-4 h-4" />
                Membre depuis {new Date(profile.created_at).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' })}
              </p>
              {editing ? (
                <div className="flex gap-2">
                  <input
                    className="input-field flex-1 text-sm py-2"
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    placeholder="Parle de toi..."
                    maxLength={200}
                  />
                  <button onClick={saveBio} className="p-2 bg-brand-primary rounded-lg text-white hover:bg-brand-secondary"><Save className="w-4 h-4" /></button>
                  <button onClick={() => setEditing(false)} className="p-2 bg-brand-card border border-brand-border rounded-lg text-gray-400 hover:text-white"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="text-gray-300 text-sm">{profile.bio || 'Aucune bio'}</p>
                  {isOwn && <button onClick={() => setEditing(true)} className="text-gray-500 hover:text-brand-primary"><Edit3 className="w-4 h-4" /></button>}
                </div>
              )}
            </div>
            <div className="flex gap-6 sm:flex-col text-center">
              <div>
                <div className="text-2xl font-black text-white">{profile.level || 1}</div>
                <div className="text-xs text-gray-400">Niveau</div>
              </div>
              <div>
                <div className="text-2xl font-black text-yellow-400">{profile.coins?.toLocaleString() || 0}</div>
                <div className="text-xs text-gray-400">BlockCoins</div>
              </div>
              <div>
                <div className="text-2xl font-black text-white">{games.length}</div>
                <div className="text-xs text-gray-400">Jeux</div>
              </div>
            </div>
          </div>

          <div className="flex gap-1 mt-6">
            {['games', 'achievements', 'activity'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors capitalize
                  ${activeTab === tab ? 'tab-active bg-brand-primary/10' : 'text-gray-400 hover:text-white'}`}
              >
                {tab === 'games' ? 'Jeux' : tab === 'achievements' ? 'Succès' : 'Activité'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {activeTab === 'games' && (
          games.length > 0
            ? <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {games.map(g => <GameCard key={g.id} game={g} showAuthor={false} />)}
              </div>
            : <div className="text-center py-12 text-gray-500">
                <Gamepad2Icon className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p>Aucun jeu créé</p>
              </div>
        )}
        {activeTab === 'achievements' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {[
              { icon: '🎮', name: 'Premier Pas', desc: 'Rejoindre BlockVerse', earned: true },
              { icon: '🏆', name: 'Créateur', desc: 'Créer son premier jeu', earned: games.length > 0 },
              { icon: '⭐', name: 'Étoile', desc: 'Obtenir 100 likes', earned: false },
              { icon: '🚀', name: 'Rocket', desc: 'Atteindre le niveau 10', earned: (profile.level || 1) >= 10 },
              { icon: '💎', name: 'Riche', desc: 'Avoir 10000 BlockCoins', earned: (profile.coins || 0) >= 10000 },
              { icon: '👥', name: 'Social', desc: 'Avoir 10 amis', earned: false },
              { icon: '🎯', name: 'Populaire', desc: '1000 parties jouées', earned: false },
              { icon: '🌍', name: 'Explorateur', desc: 'Jouer à 50 jeux', earned: false },
            ].map((a, i) => (
              <div key={i} className={`card p-4 text-center transition-all ${a.earned ? 'border-yellow-500/30 bg-yellow-500/5' : 'opacity-40'}`}>
                <div className="text-3xl mb-2">{a.icon}</div>
                <div className="text-sm font-bold text-white">{a.name}</div>
                <div className="text-xs text-gray-400 mt-1">{a.desc}</div>
                {a.earned && <div className="text-xs text-yellow-400 mt-1 font-medium">Obtenu ✓</div>}
              </div>
            ))}
          </div>
        )}
        {activeTab === 'activity' && (
          <div className="space-y-3">
            {[
              { text: 'A rejoint BlockVerse', time: profile.created_at, icon: '🎉' },
              ...games.slice(0, 5).map(g => ({ text: `A créé "${g.title}"`, time: g.created_at, icon: '🎮' }))
            ].sort((a, b) => new Date(b.time) - new Date(a.time)).map((act, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-brand-card rounded-lg border border-brand-border">
                <span className="text-2xl">{act.icon}</span>
                <div>
                  <p className="text-sm text-white">{act.text}</p>
                  <p className="text-xs text-gray-500">{new Date(act.time).toLocaleDateString('fr-FR')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

