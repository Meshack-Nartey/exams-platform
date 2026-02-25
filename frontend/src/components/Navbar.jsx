import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (!user) return null

  const isAdmin = user.role === 'ADMIN'

  const links = isAdmin
    ? [
        { to: '/admin',           label: 'Dashboard' },
        { to: '/admin/exams',     label: 'Exams' },
        { to: '/admin/students',  label: 'Students' },
      ]
    : [{ to: '/dashboard', label: 'Dashboard' }]

  const initials = user.fullName
    ?.split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <nav className="bg-surface border-b border-bd px-6 h-14 flex items-center justify-between sticky top-0 z-50">
      {/* Left — logo + links */}
      <div className="flex items-center gap-6">
        <Link
          to={isAdmin ? '/admin' : '/dashboard'}
          className="flex items-center gap-2 font-bold text-white text-base shrink-0"
        >
          <span className="w-7 h-7 rounded bg-accent flex items-center justify-center text-black font-extrabold text-sm">K</span>
          <span className="hidden sm:block">KNUST <span className="text-accent">Exams</span></span>
        </Link>

        <div className="flex items-center">
          {links.map(({ to, label }) => {
            const active = location.pathname === to
            return (
              <Link
                key={to}
                to={to}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                  ${active
                    ? 'text-accent bg-accent/10'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-surface-3'
                  }`}
              >
                {label}
              </Link>
            )
          })}
        </div>
      </div>

      {/* Right — profile dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setDropdownOpen(o => !o)}
          className="flex items-center gap-2.5 hover:opacity-80 transition-opacity focus:outline-none"
        >
          <div className="w-7 h-7 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center text-accent-text text-xs font-bold shrink-0">
            {initials}
          </div>
          <span className="text-sm text-gray-300 hidden sm:block">{user.fullName}</span>
          <svg className={`w-3.5 h-3.5 text-gray-500 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 top-10 w-64 bg-surface border border-bd rounded-xl shadow-2xl z-50 overflow-hidden animate-fade-in">
            {/* Profile header */}
            <div className="bg-surface-2 px-4 py-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center text-accent-text font-bold shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-white font-semibold text-sm truncate">{user.fullName}</p>
                <p className="text-gray-500 text-xs truncate">{user.email}</p>
              </div>
            </div>

            {/* Details */}
            <div className="px-4 py-3 space-y-2.5 border-b border-bd">
              <Detail label="Role" value={
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  isAdmin ? 'bg-purple-500/15 text-purple-400' : 'bg-blue-500/15 text-blue-400'
                }`}>
                  {isAdmin ? 'Administrator' : 'Student'}
                </span>
              } />
              {user.studentId && (
                <Detail label="Index No." value={
                  <span className="text-gray-300 text-xs font-mono">{user.studentId}</span>
                } />
              )}
              <Detail label="Email" value={
                <span className="text-gray-400 text-xs truncate">{user.email}</span>
              } />
            </div>

            {/* Sign out */}
            <div className="px-4 py-3">
              <button
                onClick={() => { setDropdownOpen(false); logout() }}
                className="w-full text-left text-sm text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}

function Detail({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-gray-600 text-xs shrink-0">{label}</span>
      <div className="truncate">{value}</div>
    </div>
  )
}
