import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { ShoppingBag, Coins, Check, Tag, Sparkles, Crown, Shirt, Glasses } from 'lucide-react'
import toast from 'react-hot-toast'

const CATEGORIES = [
  { id: 'all', label: 'Tout', icon: ShoppingBag },
  { id: 'hat', label: 'Chapeaux', icon: Crown },
  { id: 'shirt', label: 'Vêtements', icon: Shirt },
  { id: 'accessory', label: 'Accessoires', icon: Glasses },
  { id: 'special', label: 'Spéciaux', icon: Sparkles },
]

export default function Shop() {
  const { user, updateUser } = useAuth()
  const [items, setItems] = useState([])
  const [owned, setOwned] = useState([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('all')
  const [buying, setBuying] = useState(null)

  useEffect(() => {
    Promise.all([
      axios.get('/shop/items'),
      axios.get('/shop/owned')
    ]).then(([i, o]) => {
      setItems(i.data || [])
      setOwned(o.data.map(x => x.item_id) || [])
    }).catch(console.error).finally(() => setLoading(false))
  }, [])

  const buy = async (item) => {
    if (owned.includes(item.id)) return toast('Tu possèdes déjà cet article')
    if (user.coins < item.price) return toast.error('Pas assez de BlockCoins')
    setBuying(item.id)
    try {
      await axios.post('/shop/buy', { itemId: item.id })
      setOwned(o => [...o, item.id])
      updateUser({ coins: user.coins - item.price })
      toast.success(`"${item.name}" acheté !`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur d\'achat')
    } finally {
      setBuying(null)
    }
  }

  const filtered = category === 'all' ? items : items.filter(i => i.category === category)

  const rarityColors = {
    common: 'from-gray-600 to-gray-700',
    rare: 'from-blue-600 to-blue-700',
    epic: 'from-purple-600 to-purple-700',
    legendary: 'from-yellow-600 to-orange-600',
  }

  const rarityBorders = {
    common: 'border-gray-500/30',
    rare: 'border-blue-500/30',
    epic: 'border-purple-500/30',
    legendary: 'border-yellow-500/30',
  }

  return (
    <div className="pt-16 min-h-screen">
      <div className="bg-gradient-to-b from-brand-card/50 to-transparent border-b border-brand-border py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-black text-white mb-1">Boutique</h1>
              <p className="text-gray-400">Personnalise ton avatar avec des articles exclusifs</p>
            </div>
            <div className="flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/30 rounded-xl px-5 py-3">
              <Coins className="w-6 h-6 text-yellow-400" />
              <div>
                <div className="text-xl font-black text-yellow-400">{user?.coins?.toLocaleString()}</div>
                <div className="text-xs text-yellow-600">BlockCoins</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {CATEGORIES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setCategory(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all
                ${category === id ? 'bg-brand-primary text-white' : 'bg-brand-card border border-brand-border text-gray-400 hover:text-white hover:border-brand-primary'}`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="loading-spinner" /></div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
            {filtered.map(item => {
              const isOwned = owned.includes(item.id)
              const isBuying = buying === item.id
              const canAfford = user.coins >= item.price
              const rarity = item.rarity || 'common'
              return (
                <div key={item.id} className={`card border ${rarityBorders[rarity]} transition-all hover:-translate-y-1 hover:shadow-lg`}>
                  <div className={`h-36 bg-gradient-to-br ${rarityColors[rarity]} flex items-center justify-center relative overflow-hidden`}>
                    <div className="text-6xl">{item.emoji || '🎁'}</div>
                    {rarity !== 'common' && (
                      <div className={`absolute top-2 right-2 text-xs px-2 py-0.5 rounded-full font-bold
                        ${rarity === 'rare' ? 'bg-blue-500 text-white' : rarity === 'epic' ? 'bg-purple-500 text-white' : 'bg-yellow-500 text-black'}`}>
                        {rarity === 'rare' ? 'Rare' : rarity === 'epic' ? 'Épique' : 'Légendaire'}
                      </div>
                    )}
                    {isOwned && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <div className="bg-green-500 rounded-full p-2"><Check className="w-5 h-5 text-white" /></div>
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-bold text-white text-sm truncate">{item.name}</h3>
                    <p className="text-xs text-gray-400 mt-0.5 truncate">{item.description}</p>
                    <div className="flex items-center justify-between mt-3">
                      {isOwned ? (
                        <span className="text-xs text-green-400 font-medium flex items-center gap-1"><Check className="w-3 h-3" />Possédé</span>
                      ) : (
                        <div className="flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5 text-yellow-400" />
                          <span className={`text-sm font-bold ${canAfford ? 'text-yellow-400' : 'text-red-400'}`}>{item.price}</span>
                        </div>
                      )}
                      {!isOwned && (
                        <button
                          onClick={() => buy(item)}
                          disabled={!canAfford || isBuying}
                          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all
                            ${canAfford ? 'bg-brand-primary hover:bg-brand-secondary text-white' : 'bg-gray-700 text-gray-500 cursor-not-allowed'}`}
                        >
                          {isBuying ? '...' : 'Acheter'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-16 text-gray-500">
            <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>Aucun article dans cette catégorie</p>
          </div>
        )}
      </div>
    </div>
  )
}
