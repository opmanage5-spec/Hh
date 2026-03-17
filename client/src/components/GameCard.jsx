import React from 'react'
import { Link } from 'react-router-dom'
import { Play, Star, Users, Heart, Lock } from 'lucide-react'

export default function GameCard({ game, showAuthor = true }) {
  const colors = ['from-blue-600 to-purple-700', 'from-green-600 to-teal-700', 'from-orange-600 to-red-700', 'from-pink-600 to-rose-700', 'from-indigo-600 to-blue-700', 'from-yellow-600 to-orange-700']
  const color = colors[game.id % colors.length]

  return (
    <div className="card-hover group cursor-pointer">
      <Link to={`/play/${game.id}`}>
        <div className={`relative h-40 bg-gradient-to-br ${color} flex items-center justify-center overflow-hidden`}>
          <div className="absolute inset-0 bg-grid opacity-20" />
          <div className="text-6xl">{game.thumbnail || '🎮'}</div>
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
            <div className="bg-brand-primary rounded-full p-3 transform scale-0 group-hover:scale-100 transition-transform">
              <Play className="w-6 h-6 text-white" />
            </div>
          </div>
          {game.is_private && (
            <div className="absolute top-2 right-2 bg-black/60 rounded px-2 py-1 flex items-center gap-1 text-xs text-gray-300">
              <Lock className="w-3 h-3" />
              Privé
            </div>
          )}
          <div className="absolute bottom-2 right-2 bg-black/60 rounded px-2 py-1 flex items-center gap-1 text-xs text-yellow-400">
            <Users className="w-3 h-3" />
            {game.player_count || 0}
          </div>
        </div>
        <div className="p-4">
          <h3 className="font-bold text-white truncate mb-1">{game.title}</h3>
          {showAuthor && (
            <p className="text-xs text-gray-500 mb-2">par {game.author_name || 'Anonyme'}</p>
          )}
          <p className="text-xs text-gray-400 line-clamp-2 mb-3">{game.description || 'Aucune description'}</p>
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Star className="w-3 h-3 text-yellow-400" />
                {game.rating?.toFixed(1) || '5.0'}
              </span>
              <span className="flex items-center gap-1">
                <Heart className="w-3 h-3 text-red-400" />
                {game.likes || 0}
              </span>
            </div>
            <span className="text-gray-600">{game.genre || 'Aventure'}</span>
          </div>
        </div>
      </Link>
    </div>
  )
}
