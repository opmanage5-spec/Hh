import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Gamepad2, Eye, EyeOff, UserPlus, Check } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Register() {
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' })
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const requirements = [
    { ok: form.password.length >= 6, text: 'Au moins 6 caractères' },
    { ok: /[A-Z]/.test(form.password), text: 'Une majuscule' },
    { ok: form.password === form.confirm && form.confirm.length > 0, text: 'Mots de passe identiques' },
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.username || !form.email || !form.password) return toast.error('Remplis tous les champs')
    if (form.password !== form.confirm) return toast.error('Mots de passe différents')
    if (form.password.length < 6) return toast.error('Mot de passe trop court')
    setLoading(true)
    try {
      await register(form.username, form.email, form.password)
      toast.success('Compte créé ! Bienvenue sur BlockVerse 🎮')
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur lors de l\'inscription')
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
          <p className="text-gray-400">Crée ton compte gratuit</p>
        </div>

        <div className="card p-8">
          <h2 className="text-xl font-bold text-white mb-6">Inscription</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Nom d'utilisateur</label>
              <input type="text" className="input-field" placeholder="super_joueur42" value={form.username} onChange={set('username')} autoFocus />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
              <input type="email" className="input-field" placeholder="toi@exemple.com" value={form.email} onChange={set('email')} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Mot de passe</label>
              <div className="relative">
                <input type={showPwd ? 'text' : 'password'} className="input-field pr-12" placeholder="••••••••" value={form.password} onChange={set('password')} />
                <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white">
                  {showPwd ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {form.password && (
                <div className="mt-2 space-y-1">
                  {requirements.map((r, i) => (
                    <div key={i} className={`flex items-center gap-2 text-xs ${r.ok ? 'text-green-400' : 'text-gray-500'}`}>
                      <Check className={`w-3 h-3 ${r.ok ? 'opacity-100' : 'opacity-30'}`} />
                      {r.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Confirmer le mot de passe</label>
              <input type="password" className="input-field" placeholder="••••••••" value={form.confirm} onChange={set('confirm')} />
            </div>
            <button type="submit" disabled={loading} className="w-full btn-primary flex items-center justify-center gap-2 py-3">
              {loading ? <div className="loading-spinner !w-5 !h-5" /> : <><UserPlus className="w-5 h-5" />Créer mon compte</>}
            </button>
          </form>
          <p className="text-center text-gray-400 text-sm mt-6">
            Déjà inscrit ?{' '}
            <Link to="/login" className="text-brand-primary hover:text-brand-accent font-medium">Se connecter</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
