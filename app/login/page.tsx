'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [show, setShow] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password) return
    setLoading(true)
    setError('')

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })

    if (res.ok) {
      router.push('/dashboard')
      router.refresh()
    } else {
      const data = await res.json().catch(() => ({}))
      setError(data.error || 'Mot de passe incorrect')
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-page flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center mb-8">
          <Image src="/logo.png" alt="Boucherie Taiba" width={88} height={88} className="object-contain mb-4" priority />
          <h1 className="text-2xl font-medium text-ink">Boucherie Taiba</h1>
          <p className="text-sm text-ink-3 mt-1">Livraisons et paiements fournisseurs</p>
        </div>

        <form onSubmit={submit} className="card p-6 space-y-4 shadow-[0_8px_24px_rgba(31,27,22,0.06)]">
          <div>
            <label htmlFor="password" className="label">Mot de passe</label>
            <div className="relative">
              <input
                id="password"
                type={show ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoFocus
                autoComplete="current-password"
                className="field pr-11"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="icon-btn absolute right-1 top-1"
              >
                {show ? <EyeOff size={18} strokeWidth={1.5} /> : <Eye size={18} strokeWidth={1.5} />}
              </button>
            </div>
          </div>

          {error && <p className="text-sm text-accent bg-accent/5 px-3 py-2 rounded-[10px]">{error}</p>}

          <button type="submit" disabled={loading || !password} className="btn btn-primary w-full h-11">
            {loading ? 'Vérification…' : 'Entrer'}
          </button>
        </form>

        <p className="text-center text-xs text-ink-3 mt-6">Usage interne</p>
      </div>
    </div>
  )
}
