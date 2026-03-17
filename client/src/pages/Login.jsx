import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Gamepad2, Eye, EyeOff, LogIn } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username || !password) return toast.error('Remplis tous les champs')
    setLoading(true)
    try {
      await login(username, password)
      toast.success('Bienvenue !')
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Identifiants incorrects')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-brand-darker flex items-center justify-center p-4 bg-grid">
      <div className="absolute inset-0 bg-radial-glow" />
      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-primary/20 rounded-2xl mb-4 neon-border">
            <Gamepad2 className="w-8 h-8 text-brand-primary" />
          </div>
          <h1 className="text-3xl font-black text-gradient mb-2">BlockVerse</h1>
          <p className="text-gray-400">Rejoins des millions de joueurs</p>
        </div>

        <div className="card p-8">
          <h2 className="text-xl font-bold text-white mb-6">Connexion</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Nom d'utilisateur</label>
              <input
                type="text"
                className="input-field"
                placeholder="ton_pseudo"
                value={username}
                onChange={e => setUsername(e.target.value)}
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Mot de passe</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="input-field pr-12"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  {showPwd ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary flex items-center justify-center gap-2 py-3"
            >
              {loading ? <div className="loading-spinner !w-5 !h-5" /> : <><LogIn className="w-5 h-5" />Connexion</>}
            </button>
          </form>
          <p className="text-center text-gray-400 text-sm mt-6">
            Pas encore de compte ?{' '}
            <Link to="/register" className="text-brand-primary hover:text-brand-accent font-medium">
              S'inscrire gratuitement
            </Link>
          </p>
        </div>

        <p className="text-center text-gray-600 text-xs mt-6">
          En te connectant, tu acceptes nos conditions d'utilisation
        </p>
      </div>
    </div>
  )
}
