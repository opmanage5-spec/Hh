import React, { useState, useEffect } from 'react'
import axios from 'axios'
import GameCard from '../components/GameCard'
import { Search, Filter, TrendingUp, Star, Clock, Users, SlidersHorizontal } from 'lucide-react'

const GENRES = ['Tous', 'Aventure', 'Action', 'Puzzle', 'Course', 'Combat', 'RPG', 'Simulation', 'Horreur', 'Plateforme']
const SORTS = [
  { value: 'rating', label: 'Mieux notés', icon: Star },
  { value: 'plays', label: 'Plus joués', icon: TrendingUp },
  { value: 'recent', label: 'Récents', icon: Clock },
  { value: 'players', label: 'En ligne', icon: Users },
]

export default function Games() {
  const [games, setGames] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState('Tous')
  const [sort, setSort] = useState('rating')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    setLoading(true)
    const params = { limit: 12, page, sort }
    if (search) params.search = search
    if (genre !== 'Tous') params.genre = genre
    axios.get('/games', { params })
      .then(res => {
        setGames(res.data.games || [])
        setTotal(res.data.total || 0)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [search, genre, sort, page])

  return (
    <div className="pt-16 min-h-screen">
      <div className="bg-gradient-to-b from-brand-card/50 to-transparent border-b border-brand-border py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-black text-white mb-6">Jeux</h1>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                className="input-field pl-10"
                placeholder="Rechercher un jeu..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
              />
            </div>
            <div className="flex gap-2">
              {SORTS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => { setSort(value); setPage(1) }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap
                    ${sort === value ? 'bg-brand-primary text-white' : 'btn-secondary'}`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:block">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {GENRES.map(g => (
            <button
              key={g}
              onClick={() => { setGenre(g); setPage(1) }}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all
                ${genre === g ? 'bg-brand-primary text-white' : 'bg-brand-card border border-brand-border text-gray-400 hover:text-white hover:border-brand-primary'}`}
            >
              {g}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="loading-spinner" /></div>
        ) : games.length > 0 ? (
          <>
            <p className="text-gray-400 text-sm mb-4">{total} jeux trouvés</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {games.map(game => <GameCard key={game.id} game={game} />)}
            </div>
            {total > 12 && (
              <div className="flex justify-center gap-2 mt-8">
                {Array.from({ length: Math.ceil(total / 12) }, (_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => setPage(i + 1)}
                    className={`w-10 h-10 rounded-lg text-sm font-medium transition-all
                      ${page === i + 1 ? 'bg-brand-primary text-white' : 'bg-brand-card border border-brand-border text-gray-400 hover:text-white'}`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-20 text-gray-500">
            <SlidersHorizontal className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg">Aucun jeu trouvé</p>
            <p className="text-sm mt-1">Essaie une autre recherche ou crée le tien !</p>
          </div>
        )}
      </div>
    </div>
  )
}
