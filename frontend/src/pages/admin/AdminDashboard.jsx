import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import LoadingSpinner from '../../components/LoadingSpinner'
import { getExams } from '../../api/exams'
import api from '../../api/axiosInstance'
import toast from 'react-hot-toast'

export default function AdminDashboard() {
  const [stats, setStats] = useState({ students: 0, exams: 0, active: 0, submissions: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [usersRes, examsRes] = await Promise.all([
          api.get('/users?size=1'),
          getExams(),
        ])
        const exams = examsRes.data || []
        const now = new Date()
        const active = exams.filter(e => new Date(e.startTime) <= now && new Date(e.endTime) >= now).length
        setStats({ students: usersRes.data?.totalElements || 0, exams: exams.length, active, submissions: 0 })
      } catch {
        toast.error('Failed to load stats')
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  if (loading) return <LoadingSpinner />

  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      {/* Page header */}
      <div className="bg-surface border-b border-bd px-6 py-5">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-lg font-bold text-white">Admin Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">Platform overview and management</p>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Students', value: stats.students,    icon: '👥', accent: true  },
            { label: 'Total Exams',    value: stats.exams,       icon: '📋', accent: false },
            { label: 'Live Now',       value: stats.active,      icon: '⚡', accent: true  },
            { label: 'Submissions',    value: stats.submissions,  icon: '📝', accent: false },
          ].map((card, i) => (
            <div
              key={card.label}
              className={`dk-card p-5 animate-slide-up stagger-${i + 1}
                ${card.accent ? 'border-accent/30' : ''}`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-2xl">{card.icon}</span>
                {card.accent && (
                  <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                )}
              </div>
              <p className={`text-4xl font-bold ${card.accent ? 'text-accent' : 'text-white'}`}>
                {card.value}
              </p>
              <p className="text-gray-500 text-xs mt-1.5 font-medium">{card.label}</p>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div>
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ActionCard
              to="/admin/exams"
              icon="📋"
              title="Manage Exams"
              desc="Create, edit, and publish exams for students"
              action="Open Exams"
            />
            <ActionCard
              to="/admin/students"
              icon="👥"
              title="Manage Students"
              desc="View enrolled students and import via CSV"
              action="Open Students"
            />
          </div>
        </div>

      </main>
    </div>
  )
}

function ActionCard({ to, icon, title, desc, action }) {
  return (
    <Link
      to={to}
      className="dk-card dk-card-hover p-6 flex items-start gap-4 group animate-fade-in"
    >
      <div className="w-11 h-11 rounded-lg bg-surface-3 border border-bd flex items-center justify-center text-2xl shrink-0 group-hover:border-accent/30 transition-colors">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white font-semibold text-sm">{title}</p>
        <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">{desc}</p>
        <span className="inline-flex items-center gap-1 text-accent text-xs font-semibold mt-3 group-hover:gap-2 transition-all">
          {action} →
        </span>
      </div>
    </Link>
  )
}
