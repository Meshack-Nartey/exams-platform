import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(form)
      toast.success(`Welcome back, ${user.fullName}!`)
      navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard', { replace: true })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-page flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex flex-col justify-between w-[420px] shrink-0 bg-surface border-r border-bd p-10">
        <div>
          <div className="flex items-center gap-2 mb-12">
            <span className="w-8 h-8 rounded bg-accent flex items-center justify-center text-black font-extrabold">K</span>
            <span className="font-bold text-white text-lg">KNUST Exams</span>
          </div>
          <h2 className="text-3xl font-bold text-white leading-tight mb-4">
            The official exam platform for KNUST students
          </h2>
          <p className="text-gray-500 text-sm leading-relaxed">
            Write timed programming exams, get auto-graded results, and track your performance — all in one place.
          </p>
        </div>
        <div className="space-y-4">
          {[
            { icon: '⚡', text: 'Real-time code execution via Judge0' },
            { icon: '🛡️', text: 'Anti-cheat fullscreen enforcement' },
            { icon: '📊', text: 'Instant grading & leaderboard' },
          ].map(f => (
            <div key={f.text} className="flex items-center gap-3 text-sm text-gray-400">
              <span>{f.icon}</span>
              {f.text}
            </div>
          ))}
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center px-6 animate-fade-in">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <span className="w-8 h-8 rounded bg-accent flex items-center justify-center text-black font-extrabold">K</span>
            <span className="font-bold text-white text-lg">KNUST Exams</span>
          </div>

          <h1 className="text-2xl font-bold text-white mb-1">Sign in</h1>
          <p className="text-gray-500 text-sm mb-2">Enter your credentials to continue</p>
          <div className="bg-surface border border-bd rounded-lg px-4 py-3 mb-6 text-xs text-gray-400 leading-relaxed">
            <span className="text-accent font-semibold">Students:</span> use your institutional email and <span className="text-gray-300">index number</span> as your password.
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Email</label>
              <input
                type="email" required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="dk-input"
                placeholder="you@knust.edu.gh"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Password</label>
              <input
                type="password" required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="dk-input"
                placeholder="••••••••"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-accent w-full py-3 mt-1">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg>
                  Signing in...
                </span>
              ) : 'Sign In →'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-8">
            Don't have an account?{' '}
            <Link to="/register" className="text-accent hover:text-accent-text font-semibold transition-colors">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
