import { useState } from 'react'

const SITE_CODE = import.meta.env.VITE_SITE_CODE || 'KNUST2025'
const STORAGE_KEY = 'site_unlocked'

export default function SiteGate({ children }) {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem(STORAGE_KEY) === '1'
  )
  const [code, setCode]     = useState('')
  const [error, setError]   = useState('')
  const [shaking, setShake] = useState(false)

  if (unlocked) return children

  const handleSubmit = (e) => {
    e.preventDefault()
    if (code.trim() === SITE_CODE) {
      sessionStorage.setItem(STORAGE_KEY, '1')
      setUnlocked(true)
    } else {
      setError('Incorrect access code. Please try again.')
      setCode('')
      setShake(true)
      setTimeout(() => setShake(false), 600)
    }
  }

  return (
    <div className="min-h-screen bg-page flex items-center justify-center p-4">
      <div className={`w-full max-w-sm animate-fade-in ${shaking ? 'animate-shake' : ''}`}>

        {/* Logo */}
        <div className="text-center mb-8">
          <img src="/knust-logo.png" alt="KNUST Logo" className="w-24 h-24 object-contain mx-auto mb-4 drop-shadow-lg" />
          <h1 className="text-white font-bold text-xl tracking-tight">
            <span className="text-accent">KNUST</span> Exams
          </h1>
          <p className="text-white text-sm mt-1.5">This platform is access-protected</p>
        </div>

        {/* Card */}
        <div className="bg-surface border border-bd rounded-2xl p-6 shadow-2xl">
          <h2 className="text-white font-semibold text-base mb-1">Enter access code</h2>
          <p className="text-white text-xs mb-5 leading-relaxed">
            Enter the site access code provided by your administrator to continue.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                autoFocus
                type="password"
                placeholder="••••••••••"
                value={code}
                onChange={e => { setCode(e.target.value); setError('') }}
                className="dk-input text-center tracking-[0.3em] font-mono text-base"
              />
              {error && (
                <p className="text-red-400 text-xs mt-2 text-center">{error}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={!code.trim()}
              className="btn-accent w-full py-2.5"
            >
              Unlock Platform →
            </button>
          </form>
        </div>

        <p className="text-center text-white text-xs mt-6">
          KNUST Online Examination Platform
        </p>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%       { transform: translateX(-8px); }
          40%       { transform: translateX(8px); }
          60%       { transform: translateX(-6px); }
          80%       { transform: translateX(6px); }
        }
        .animate-shake { animation: shake 0.5s ease-in-out; }
      `}</style>
    </div>
  )
}
