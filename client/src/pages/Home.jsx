import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import GameCard from '../components/GameCard'
import { Play, Wand2, Trophy, TrendingUp, Star, Users, Zap, Shield, Globe, Gamepad2 } from 'lucide-react'
import { motion } from 'framer-motion'

export default function Home() {
  const { user } = useAuth()
  const [featuredGames, setFeaturedGames] = useState([])
  const [trendingGames, setTrendingGames] = useState([])
  const [stats, setStats] = useState({ totalGames: 0, totalPlayers: 0, totalPlays: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      axios.get('/games?limit=6&sort=rating'),
      axios.get('/games?limit=6&sort=plays'),
      axios.get('/games/stats')
    ]).then(([feat, trend, st]) => {
      setFeaturedGames(feat.data.games || [])
      setTrendingGames(trend.data.games || [])
      setStats(st.data || {})
    }).catch(console.error).finally(() => setLoading(false))
  }, [])

  return (
    <div className="pt-16 min-h-screen">
      <section className="relative overflow-hidden py-20 px-4">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute inset-0 bg-radial-glow" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-brand-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 bg-brand-primary/10 border border-brand-primary/30 rounded-full px-4 py-2 text-brand-accent text-sm font-medium mb-6"
          >
            <Zap className="w-4 h-4" />
            Nouveau : Éditeur 3D amélioré disponible !
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-black mb-6 leading-tight"
          >
            Bienvenue sur{' '}
            <span className="text-gradient neon-text">BlockVerse</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto"
          >
            Crée tes propres jeux en 3D, joue avec des millions de joueurs et partage tes créations avec le monde entier.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap gap-4 justify-center"
          >
            <Link to="/games" className="btn-primary flex items-center gap-2 text-lg px-8 py-4">
              <Play className="w-5 h-5" />
              Jouer maintenant
            </Link>
            <Link to="/studio" className="btn-secondary flex items-center gap-2 text-lg px-8 py-4">
              <Wand2 className="w-5 h-5" />
              Créer un jeu
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="py-12 px-4 bg-brand-card/30 border-y border-brand-border">
        <div className="max-w-7xl mx-auto grid grid-cols-3 gap-8">
          {[
            { icon: Gamepad2, label: 'Jeux créés', value: stats.totalGames?.toLocaleString() || '0', color: 'text-brand-primary' },
            { icon: Users, label: 'Joueurs actifs', value: stats.totalPlayers?.toLocaleString() || '0', color: 'text-green-400' },
            { icon: Globe, label: 'Parties jouées', value: stats.totalPlays?.toLocaleString() || '0', color: 'text-purple-400' },
          ].map(({ icon: Icon, label, value, color }, i) => (
            <div key={i} className="text-center">
              <Icon className={`w-8 h-8 ${color} mx-auto mb-2`} />
              <div className="text-3xl font-black text-white">{value}</div>
              <div className="text-gray-400 text-sm">{label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="py-12 px-4 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Star className="w-6 h-6 text-yellow-400" />
            <h2 className="text-2xl font-bold text-white">Jeux en vedette</h2>
          </div>
          <Link to="/games" className="text-brand-primary hover:text-brand-accent text-sm font-medium transition-colors">
            Voir tout →
          </Link>
        </div>
        {loading ? (
          <div className="flex justify-center py-12"><div className="loading-spinner" /></div>
        ) : featuredGames.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredGames.map(game => <GameCard key={game.id} game={game} />)}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <Wand2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>Aucun jeu pour l'instant. Sois le premier à créer !</p>
            <Link to="/studio" className="btn-primary inline-flex items-center gap-2 mt-4">
              <Wand2 className="w-4 h-4" />
              Créer un jeu
            </Link>
          </div>
        )}
      </section>

      <section className="py-12 px-4 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-6 h-6 text-brand-primary" />
            <h2 className="text-2xl font-bold text-white">Tendances</h2>
          </div>
          <Link to="/games?sort=plays" className="text-brand-primary hover:text-brand-accent text-sm font-medium">
            Voir tout →
          </Link>
        </div>
        {!loading && trendingGames.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {trendingGames.map(game => <GameCard key={game.id} game={game} />)}
          </div>
        )}
      </section>

      <section className="py-16 px-4 bg-gradient-to-r from-brand-primary/10 to-purple-500/10 border-y border-brand-border">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          {[
            { icon: Wand2, title: 'Éditeur Intuitif', desc: 'Crée des mondes en 3D sans coder, avec notre studio facile à prendre en main.' },
            { icon: Users, title: 'Multijoueur Intégré', desc: 'Joue avec tes amis en temps réel dans tous les jeux de la plateforme.' },
            { icon: Shield, title: 'Sécurisé & Modéré', desc: 'Environnement sûr pour tous avec filtrage du chat et modération active.' },
          ].map(({ icon: Icon, title, desc }, i) => (
            <div key={i} className="space-y-3">
              <div className="w-14 h-14 bg-brand-primary/20 rounded-2xl flex items-center justify-center mx-auto">
                <Icon className="w-7 h-7 text-brand-primary" />
              </div>
              <h3 className="text-lg font-bold text-white">{title}</h3>
              <p className="text-gray-400 text-sm">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
