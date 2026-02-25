import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import LoadingSpinner from '../../components/LoadingSpinner'
import { getExamLeaderboard } from '../../api/results'
import { getExam } from '../../api/exams'
import toast from 'react-hot-toast'

export default function ExamResults() {
  const { examId } = useParams()
  const navigate = useNavigate()
  const [exam, setExam] = useState(null)
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedStudent, setSelectedStudent] = useState(null)

  useEffect(() => {
    Promise.all([getExam(examId), getExamLeaderboard(examId)])
      .then(([examRes, lbRes]) => {
        setExam(examRes.data)
        setLeaderboard(lbRes.data || [])
      })
      .catch(() => toast.error('Failed to load results'))
      .finally(() => setLoading(false))
  }, [examId])

  const exportCsv = () => {
    const header = 'Rank,Name,Student ID,Score,Time Taken,Submissions,Violations'
    const rows = leaderboard.map(e =>
      `${e.rank},"${e.studentName}",${e.studentNumber || ''},${e.score},${e.timeTaken},${e.submissionCount},${e.violationCount}`
    )
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${exam?.title || 'results'}_leaderboard.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <button onClick={() => navigate('/admin/exams')} className="text-sm text-gray-500 hover:underline mb-1">← Back to Exams</button>
            <h2 className="text-2xl font-bold text-gray-900">{exam?.title} — Results</h2>
          </div>
          <button onClick={exportCsv} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            Export CSV
          </button>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Rank</th>
                <th className="text-left px-4 py-3">Student Name</th>
                <th className="text-left px-4 py-3">Student ID</th>
                <th className="text-left px-4 py-3">Score</th>
                <th className="text-left px-4 py-3">Time Taken</th>
                <th className="text-left px-4 py-3">Submissions</th>
                <th className="text-left px-4 py-3">Violations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {leaderboard.map((entry) => (
                <tr
                  key={entry.studentId}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => setSelectedStudent(entry)}
                >
                  <td className="px-4 py-3 font-bold text-gray-700">
                    {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `#${entry.rank}`}
                  </td>
                  <td className="px-4 py-3 font-medium">{entry.studentName}</td>
                  <td className="px-4 py-3 text-gray-500">{entry.studentNumber || '-'}</td>
                  <td className="px-4 py-3 font-semibold text-blue-700">{entry.score}</td>
                  <td className="px-4 py-3 text-gray-500">{entry.timeTaken}</td>
                  <td className="px-4 py-3">{entry.submissionCount}</td>
                  <td className="px-4 py-3">
                    {entry.violationCount > 0 ? (
                      <span className="flex items-center gap-1 text-red-600 font-semibold">
                        🚩 {entry.violationCount}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {leaderboard.length === 0 && (
            <div className="text-center text-gray-500 py-8">No submissions yet.</div>
          )}
        </div>
      </main>

      {/* Student detail modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">{selectedStudent.studentName}</h3>
              <button onClick={() => setSelectedStudent(null)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
            </div>
            <div className="mb-4 text-sm text-gray-600">
              <p>Student ID: {selectedStudent.studentNumber || '-'}</p>
              <p>Score: {selectedStudent.score}</p>
              <p>Submissions: {selectedStudent.submissionCount}</p>
              <p>Violations: {selectedStudent.violationCount}</p>
            </div>
            {selectedStudent.violations && selectedStudent.violations.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-2">Violation Log</h4>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {selectedStudent.violations.map((v, i) => (
                    <div key={i} className="flex items-center justify-between text-xs bg-red-50 rounded px-3 py-1.5">
                      <span className="text-red-700 font-medium">{v.reason}</span>
                      <span className="text-gray-500">{new Date(v.occurredAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {(!selectedStudent.violations || selectedStudent.violations.length === 0) && (
              <p className="text-sm text-gray-500">No violations recorded.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
