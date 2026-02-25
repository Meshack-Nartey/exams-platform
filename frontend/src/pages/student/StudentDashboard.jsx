import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import LoadingSpinner from '../../components/LoadingSpinner'
import { getExams, enrollInExam } from '../../api/exams'
import { getMyHistory } from '../../api/results'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

function getExamStatus(exam) {
  const now = new Date()
  if (now < new Date(exam.startTime)) return 'UPCOMING'
  if (now > new Date(exam.endTime))   return 'ENDED'
  return 'ACTIVE'
}

export default function StudentDashboard() {
  const [exams, setExams]             = useState([])
  const [history, setHistory]         = useState([])
  const [loading, setLoading]         = useState(true)
  const [tab, setTab]                 = useState('exams')
  const [codeModal, setCodeModal]     = useState(null)
  const [enteredCode, setEnteredCode] = useState('')
  const navigate = useNavigate()
  const { user } = useAuth()

  const handleStartExam = (exam) => {
    if (exam.requiresAccessCode) {
      setEnteredCode('')
      setCodeModal(exam)
    } else {
      navigate(`/exam/${exam.id}`)
    }
  }

  const handleCodeSubmit = (e) => {
    e.preventDefault()
    if (!enteredCode.trim()) return
    navigate(`/exam/${codeModal.id}`, { state: { accessCode: enteredCode.trim() } })
    setCodeModal(null)
  }

  useEffect(() => {
    const load = async () => {
      try {
        const [exRes, histRes] = await Promise.allSettled([getExams(), getMyHistory()])
        if (exRes.status === 'fulfilled') {
          setExams(exRes.value.data || [])
        } else {
          console.error('Exams error:', exRes.reason)
          toast.error('Failed to load exams: ' + (exRes.reason?.response?.data?.message || exRes.reason?.message || 'unknown'))
        }
        if (histRes.status === 'fulfilled') {
          setHistory(histRes.value.data || [])
        } else {
          console.error('History error:', histRes.reason)
          toast.error('Failed to load history: ' + (histRes.reason?.response?.data?.message || histRes.reason?.message || 'unknown'))
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleEnroll = async (examId) => {
    try {
      await enrollInExam(examId)
      toast.success('Enrolled!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enrollment failed')
    }
  }

  if (loading) return <LoadingSpinner />

  const completed  = history.filter(h => h.status === 'SUBMITTED' || h.status === 'AUTO_SUBMITTED').length
  const inProgress = history.filter(h => h.status === 'IN_PROGRESS').length
  const activeCount = exams.filter(e => getExamStatus(e) === 'ACTIVE').length

  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      {/* Hero strip */}
      <div className="bg-surface border-b border-bd px-6 py-5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-white">
              Welcome back, <span className="text-accent">{user?.fullName?.split(' ')[0]}</span>
            </h1>
            <p className="text-gray-500 text-sm mt-0.5">Your exams and past results</p>
          </div>
          <div className="hidden sm:flex items-center gap-6 text-center">
            <Stat label="Available" value={activeCount} color="text-accent" />
            <div className="w-px h-8 bg-bd" />
            <Stat label="Completed" value={completed} color="text-blue-400" />
            <div className="w-px h-8 bg-bd" />
            <Stat label="In Progress" value={inProgress} color="text-yellow-400" />
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="border-b border-bd px-6">
        <div className="max-w-5xl mx-auto flex">
          {[
            { key: 'exams',   label: 'Exams',      count: exams.length },
            { key: 'history', label: 'My History',  count: history.length },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors
                ${tab === t.key
                  ? 'border-accent text-accent'
                  : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
              {t.label}
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold
                ${tab === t.key ? 'bg-accent/15 text-accent-text' : 'bg-surface-3 text-gray-500'}`}>
                {t.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-6 py-6">

        {/* EXAMS TAB */}
        {tab === 'exams' && (
          <div className="animate-fade-in">
            {exams.length === 0 ? (
              <Empty message="No exams available right now." />
            ) : (
              <div className="dk-card overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-bd">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-8">#</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Title</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Duration</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Questions</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Ends</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {exams.map((exam, i) => {
                      const status = getExamStatus(exam)
                      return (
                        <tr key={exam.id} className={`dk-row animate-slide-up stagger-${Math.min(i + 1, 4)}`}>
                          <td className="px-4 py-4 text-gray-600 text-sm">{i + 1}</td>
                          <td className="px-4 py-4">
                            <p className="text-white font-medium text-sm flex items-center gap-1.5">
                              {exam.title}
                              {exam.requiresAccessCode && <span title="Requires access code" className="text-yellow-400 text-xs">🔒</span>}
                            </p>
                            <p className="text-gray-500 text-xs mt-0.5 line-clamp-1">{exam.description}</p>
                          </td>
                          <td className="px-4 py-4">
                            {status === 'ACTIVE'   && <span className="badge-active">● Live</span>}
                            {status === 'UPCOMING' && <span className="badge-upcoming">Upcoming</span>}
                            {status === 'ENDED'    && <span className="badge-ended">Ended</span>}
                          </td>
                          <td className="px-4 py-4 text-gray-400 text-sm">{exam.durationMinutes} min</td>
                          <td className="px-4 py-4 text-gray-400 text-sm">{exam.questionCount}</td>
                          <td className="px-4 py-4 text-gray-500 text-xs">
                            {new Date(exam.endTime).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-4 text-right">
                            {status === 'ACTIVE' && (
                              <button onClick={() => handleStartExam(exam)} className="btn-accent px-4 py-1.5 text-xs">
                                Start →
                              </button>
                            )}
                            {status === 'UPCOMING' && (
                              <button onClick={() => handleEnroll(exam.id)} className="btn-ghost px-4 py-1.5 text-xs">
                                Enroll
                              </button>
                            )}
                            {status === 'ENDED' && <span className="text-xs text-gray-600">—</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* HISTORY TAB */}
        {tab === 'history' && (
          <div className="animate-fade-in">
            {history.length === 0 ? (
              <Empty message="You haven't completed any exams yet." />
            ) : (
              <div className="dk-card overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-bd">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Exam</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Score</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Submitted</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((s, i) => (
                      <tr key={s.sessionId} className={`dk-row animate-slide-up stagger-${Math.min(i + 1, 4)}`}>
                        <td className="px-4 py-4">
                          <p className="text-white font-medium text-sm">{s.examTitle}</p>
                          <p className="text-gray-500 text-xs mt-0.5">{s.durationMinutes} min</p>
                        </td>
                        <td className="px-4 py-4">
                          {s.status === 'SUBMITTED'     && <span className="badge-done">Submitted</span>}
                          {s.status === 'AUTO_SUBMITTED' && <span className="badge-error">Auto-submitted</span>}
                          {s.status === 'IN_PROGRESS'   && <span className="badge-progress">In Progress</span>}
                          {s.status === 'TIMED_OUT'     && <span className="badge-error">Timed Out</span>}
                        </td>
                        <td className="px-4 py-4">
                          <span className="text-accent font-bold text-lg">{s.totalScore}</span>
                          <span className="text-gray-500 text-xs ml-1">pts</span>
                        </td>
                        <td className="px-4 py-4 text-gray-500 text-xs">
                          {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '—'}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <button
                            onClick={() => navigate(`/results/${s.sessionId}`)}
                            className="text-accent hover:text-accent-text text-xs font-semibold transition-colors"
                          >
                            View Results →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Access Code Modal */}
      {codeModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-surface border border-bd rounded-xl shadow-2xl p-6 w-full max-w-sm">
            <div className="text-center mb-5">
              <p className="text-3xl mb-2">🔒</p>
              <h3 className="text-white font-bold text-lg">{codeModal.title}</h3>
              <p className="text-gray-500 text-sm mt-1">This exam requires an access code.<br/>Enter the code provided in your exam hall.</p>
            </div>
            <form onSubmit={handleCodeSubmit} className="space-y-4">
              <input
                autoFocus
                type="text"
                placeholder="Enter access code"
                value={enteredCode}
                onChange={e => setEnteredCode(e.target.value)}
                className="w-full bg-surface-2 border border-bd rounded-lg px-4 py-3 text-white font-mono text-center text-lg tracking-widest focus:outline-none focus:border-accent placeholder:text-gray-600 placeholder:font-sans placeholder:tracking-normal placeholder:text-sm"
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setCodeModal(null)}
                  className="flex-1 btn-ghost py-2.5 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!enteredCode.trim()}
                  className="flex-1 btn-accent py-2.5 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Enter Exam →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, color }) {
  return (
    <div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  )
}

function Empty({ message }) {
  return (
    <div className="dk-card p-14 text-center">
      <p className="text-4xl mb-3">📭</p>
      <p className="text-gray-500 text-sm">{message}</p>
    </div>
  )
}
