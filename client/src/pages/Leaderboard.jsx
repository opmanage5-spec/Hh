import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { Trophy, Crown, Medal, Star, TrendingUp } from 'lucide-react'

export default function Leaderboard() {
  const { user } = useAuth()
  const [tab, setTab] = useState('level')
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    axios.get(`/leaderboard?type=${tab}`)
      .then(res => setData(res.data || []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [tab])

  const ranks = [
    { icon: <Crown className="w-5 h-5 text-yellow-400" />, bg: 'from-yellow-600/20 to-transparent', border: 'border-yellow-500/40' },
    { icon: <Medal className="w-5 h-5 text-gray-300" />, bg: 'from-gray-500/20 to-transparent', border: 'border-gray-500/40' },
    { icon: <Medal className="w-5 h-5 text-orange-400" />, bg: 'from-orange-600/20 to-transparent', border: 'border-orange-500/40' },
  ]

  return (
    <div className="pt-16 min-h-screen">
      <div className="bg-gradient-to-b from-brand-card/50 to-transparent border-b border-brand-border py-8 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Trophy className="w-7 h-7 text-yellow-400" />
            <h1 className="text-3xl font-black text-white">Classement</h1>
          </div>
          <div className="flex gap-2">
            {[
              { id: 'level', label: 'Niveau', icon: Star },
              { id: 'coins', label: 'BlockCoins', icon: TrendingUp },
              { id: 'games', label: 'Jeux créés', icon: Trophy },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
                  ${tab === id ? 'bg-brand-primary text-white' : 'bg-brand-card border border-brand-border text-gray-400 hover:text-white'}`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        {loading ? (
          <div className="flex justify-center py-12"><div className="loading-spinner" /></div>
        ) : (
          <div className="space-y-3">
            {data.map((entry, i) => {
              const rank = ranks[i]
              const isMe = entry.id === user?.id
              return (
                <div
                  key={entry.id}
                  className={`flex items-center gap-4 p-4 rounded-xl border transition-all
                    ${rank ? `bg-gradient-to-r ${rank.bg} border ${rank.border}` : 'bg-brand-card border-brand-border'}
                    ${isMe ? 'ring-2 ring-brand-primary ring-offset-2 ring-offset-brand-darker' : ''}`}
                >
                  <div className="w-10 text-center">
                    {rank ? rank.icon : <span className="text-gray-400 font-bold text-sm">#{i + 1}</span>}
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-sm font-bold text-white">
                    {entry.username?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-white">{entry.username}</p>
                      {isMe && <span className="text-xs text-brand-primary font-medium">(toi)</span>}
                    </div>
                    <p className="text-xs text-gray-400">Niveau {entry.level}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-lg text-white">
                      {tab === 'coins' ? entry.coins?.toLocaleString() : tab === 'level' ? entry.level : entry.game_count}
                    </p>
                    <p className="text-xs text-gray-500">
                      {tab === 'coins' ? 'BlockCoins' : tab === 'level' ? 'XP total' : 'jeux'}
                    </p>
                  </div>
                </div>
              )
            })}
            {data.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <Trophy className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p>Aucun joueur encore</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
