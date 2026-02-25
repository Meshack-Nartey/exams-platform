import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import LoadingSpinner from '../../components/LoadingSpinner'
import { getSession } from '../../api/sessions'
import { getSessionSubmissions } from '../../api/submissions'
import toast from 'react-hot-toast'

function subBadge(status) {
  if (status === 'ACCEPTED')            return 'badge-done'
  if (status === 'WRONG_ANSWER')        return 'badge-error'
  if (status === 'COMPILATION_ERROR')   return 'badge-error'
  if (status === 'TIME_LIMIT_EXCEEDED') return 'badge-progress'
  return 'badge-ended'
}

export default function ResultsPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const [session, setSession]         = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [open, setOpen]               = useState(null) // expanded question id
  const [loading, setLoading]         = useState(true)

  useEffect(() => {
    Promise.all([getSession(sessionId), getSessionSubmissions(sessionId)])
      .then(([sessRes, subRes]) => {
        setSession(sessRes.data)
        const subs = subRes.data || []
        setSubmissions(subs)
        if (subs.length > 0) setOpen(subs[0].id)
      })
      .catch(() => toast.error('Failed to load results'))
      .finally(() => setLoading(false))
  }, [sessionId])

  if (loading) return <LoadingSpinner />

  const totalScore = session?.totalScore ?? submissions.reduce((s, sub) => s + (sub.score || 0), 0)
  const passed = submissions.filter(s => s.status === 'ACCEPTED').length

  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      {/* Header */}
      <div className="bg-surface border-b border-bd px-6 py-5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wide font-semibold mb-1">Exam Results</p>
            <h1 className="text-xl font-bold text-white">{session?.examTitle || 'Results'}</h1>
          </div>
          <button onClick={() => navigate('/dashboard')} className="btn-ghost text-sm">
            ← Dashboard
          </button>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-6 py-6 space-y-6">

        {/* Score summary */}
        <div className="dk-card p-6 animate-fade-in">
          <div className="flex flex-wrap gap-10 items-center">
            {/* Big score */}
            <div className="text-center">
              <p className="text-6xl font-extrabold text-accent tabular-nums">{totalScore}</p>
              <p className="text-gray-500 text-xs mt-1 uppercase tracking-wide font-semibold">Total Score</p>
            </div>

            <div className="w-px h-16 bg-bd hidden sm:block" />

            <div className="flex gap-8">
              <div>
                <p className="text-2xl font-bold text-white">{passed}/{submissions.length}</p>
                <p className="text-gray-500 text-xs mt-0.5 uppercase tracking-wide font-semibold">Solved</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">
                  {session?.submittedAt
                    ? new Date(session.submittedAt).toLocaleDateString()
                    : '—'}
                </p>
                <p className="text-gray-500 text-xs mt-0.5 uppercase tracking-wide font-semibold">Submitted</p>
              </div>
              <div>
                <span className={
                  session?.status === 'SUBMITTED'     ? 'badge-done' :
                  session?.status === 'AUTO_SUBMITTED' ? 'badge-error' :
                  'badge-ended'
                }>
                  {session?.status?.replace('_', ' ')}
                </span>
                <p className="text-gray-500 text-xs mt-1 uppercase tracking-wide font-semibold">Status</p>
              </div>
            </div>
          </div>
        </div>

        {/* Per-question results */}
        {submissions.length === 0 ? (
          <div className="dk-card p-14 text-center">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-gray-500 text-sm">No submissions were made during this exam.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">Question Breakdown</h2>
            {submissions.map((sub, i) => (
              <div key={sub.id} className={`dk-card overflow-hidden animate-slide-up stagger-${Math.min(i + 1, 4)}`}>
                {/* Question row — always visible, clickable */}
                <button
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-surface-2 transition-colors text-left"
                  onClick={() => setOpen(open === sub.id ? null : sub.id)}
                >
                  <div className="flex items-center gap-4">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold
                      ${sub.status === 'ACCEPTED' ? 'bg-accent/15 text-accent-text' : 'bg-red-500/10 text-red-400'}`}>
                      {sub.status === 'ACCEPTED' ? '✓' : '✗'}
                    </span>
                    <div>
                      <p className="text-white font-medium text-sm">{sub.questionTitle}</p>
                      <p className="text-gray-500 text-xs mt-0.5">{sub.passedTestCases}/{sub.totalTestCases} test cases passed</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 ml-4">
                    <span className={subBadge(sub.status)}>{sub.status?.replace('_', ' ')}</span>
                    <span className="text-accent font-bold text-base">{sub.score} pts</span>
                    <span className="text-gray-600 text-sm">{open === sub.id ? '▲' : '▼'}</span>
                  </div>
                </button>

                {/* Expanded detail */}
                {open === sub.id && (
                  <div className="border-t border-bd px-5 py-5 space-y-5 bg-surface-2 animate-fade-in">
                    {/* Error */}
                    {sub.errorMessage && (
                      <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-4">
                        <p className="text-xs font-semibold text-red-400 uppercase tracking-wide mb-2">Error</p>
                        <pre className="text-xs text-red-300 overflow-x-auto whitespace-pre-wrap font-mono leading-relaxed">
                          {sub.errorMessage}
                        </pre>
                      </div>
                    )}

                    {/* Code */}
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Submitted Code</p>
                      <pre className="bg-page border border-bd rounded-lg p-4 text-xs text-gray-300 overflow-x-auto max-h-56 font-mono leading-relaxed">
                        {sub.code}
                      </pre>
                    </div>

                    {/* Test cases */}
                    {sub.results && sub.results.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Test Cases</p>
                        <div className="overflow-x-auto rounded-lg border border-bd">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="border-b border-bd bg-surface">
                                {['#', 'Result', 'Time', 'Input', 'Expected', 'Got'].map(h => (
                                  <th key={h} className="px-3 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {sub.results.map((r, idx) => (
                                <tr key={r.id} className={`border-b border-bd/50 ${r.isHidden ? 'opacity-50' : ''} hover:bg-surface-3 transition-colors`}>
                                  <td className="px-3 py-2.5 text-gray-500 font-mono">{idx + 1}{r.isHidden ? ' 🔒' : ''}</td>
                                  <td className="px-3 py-2.5">
                                    <span className={r.status === 'PASSED' ? 'text-accent-text font-semibold' : 'text-red-400 font-semibold'}>
                                      {r.status === 'PASSED' ? '✓ Passed' : '✗ Failed'}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2.5 text-gray-500">{r.executionTimeMs}ms</td>
                                  <td className="px-3 py-2.5 font-mono text-gray-400">{r.isHidden ? '—' : (r.input || '(empty)')}</td>
                                  <td className="px-3 py-2.5 font-mono text-gray-400">{r.isHidden ? '—' : r.expectedOutput}</td>
                                  <td className="px-3 py-2.5 font-mono text-gray-400">{r.isHidden ? '—' : r.actualOutput}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
