import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { Users, Search, UserPlus, Check, X, MessageCircle, Clock } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Friends() {
  const { user } = useAuth()
  const [friends, setFriends] = useState([])
  const [requests, setRequests] = useState([])
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('friends')

  useEffect(() => {
    Promise.all([
      axios.get('/friends'),
      axios.get('/friends/requests')
    ]).then(([f, r]) => {
      setFriends(f.data || [])
      setRequests(r.data || [])
    }).catch(console.error).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (search.length < 2) { setSearchResults([]); return }
    const timer = setTimeout(() => {
      axios.get(`/users/search?q=${search}`)
        .then(res => setSearchResults(res.data || []))
        .catch(console.error)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const sendRequest = async (userId) => {
    try {
      await axios.post('/friends/request', { userId })
      toast.success('Demande envoyée !')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur')
    }
  }

  const acceptRequest = async (friendshipId) => {
    try {
      await axios.patch(`/friends/${friendshipId}/accept`)
      const req = requests.find(r => r.id === friendshipId)
      if (req) {
        setFriends(f => [...f, { ...req, status: 'accepted' }])
        setRequests(r => r.filter(x => x.id !== friendshipId))
      }
      toast.success('Ami ajouté !')
    } catch { toast.error('Erreur') }
  }

  const declineRequest = async (friendshipId) => {
    try {
      await axios.delete(`/friends/${friendshipId}`)
      setRequests(r => r.filter(x => x.id !== friendshipId))
    } catch { toast.error('Erreur') }
  }

  const removeFriend = async (friendshipId) => {
    try {
      await axios.delete(`/friends/${friendshipId}`)
      setFriends(f => f.filter(x => x.id !== friendshipId))
      toast.success('Ami retiré')
    } catch { toast.error('Erreur') }
  }

  return (
    <div className="pt-16 min-h-screen">
      <div className="bg-gradient-to-b from-brand-card/50 to-transparent border-b border-brand-border py-8 px-4">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl font-black text-white mb-6">Amis</h1>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              className="input-field pl-10"
              placeholder="Rechercher un joueur..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {searchResults.length > 0 && search.length >= 2 && (
            <div className="mt-2 bg-brand-card border border-brand-border rounded-xl overflow-hidden">
              {searchResults.filter(r => r.id !== user.id).map(u => (
                <div key={u.id} className="flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-sm font-bold text-white">
                    {u.username[0].toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-white text-sm">{u.username}</p>
                    <p className="text-xs text-gray-500">Niveau {u.level}</p>
                  </div>
                  {!friends.some(f => f.friend_id === u.id) && (
                    <button onClick={() => sendRequest(u.id)} className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1">
                      <UserPlus className="w-3 h-3" />
                      Ajouter
                    </button>
                  )}
                  {friends.some(f => f.friend_id === u.id) && (
                    <span className="text-xs text-green-400 flex items-center gap-1"><Check className="w-3 h-3" />Ami</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex gap-4 border-b border-brand-border mb-6">
          {['friends', 'requests'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 text-sm font-medium flex items-center gap-2 transition-colors ${activeTab === tab ? 'tab-active' : 'text-gray-400 hover:text-white'}`}
            >
              {tab === 'friends' ? <><Users className="w-4 h-4" />Amis ({friends.length})</> : <><Clock className="w-4 h-4" />Demandes ({requests.length})</>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><div className="loading-spinner" /></div>
        ) : activeTab === 'friends' ? (
          friends.length > 0
            ? <div className="space-y-3">
                {friends.map(f => (
                  <div key={f.id} className="flex items-center gap-3 p-4 bg-brand-card border border-brand-border rounded-xl">
                    <div className="relative">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-lg font-bold text-white">
                        {f.friend_username?.[0]?.toUpperCase()}
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-brand-card ${f.online ? 'bg-green-500' : 'bg-gray-600'}`} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">{f.friend_username}</p>
                      <p className="text-xs text-gray-400">{f.online ? '🟢 En ligne' : '⚫ Hors ligne'} · Niveau {f.level}</p>
                    </div>
                    <button className="p-2 text-gray-400 hover:text-brand-primary hover:bg-brand-primary/10 rounded-lg transition-colors"><MessageCircle className="w-4 h-4" /></button>
                    <button onClick={() => removeFriend(f.id)} className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"><X className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            : <div className="text-center py-12 text-gray-500">
                <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p>Aucun ami encore. Recherche des joueurs !</p>
              </div>
        ) : (
          requests.length > 0
            ? <div className="space-y-3">
                {requests.map(r => (
                  <div key={r.id} className="flex items-center gap-3 p-4 bg-brand-card border border-brand-border rounded-xl">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-lg font-bold text-white">
                      {r.requester_username?.[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">{r.requester_username}</p>
                      <p className="text-xs text-gray-400">Demande d'ami</p>
                    </div>
                    <button onClick={() => acceptRequest(r.id)} className="p-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-lg transition-colors"><Check className="w-4 h-4" /></button>
                    <button onClick={() => declineRequest(r.id)} className="p-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors"><X className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            : <div className="text-center py-12 text-gray-500">
                <Clock className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p>Aucune demande en attente</p>
              </div>
        )}
      </div>
    </div>
  )
}
