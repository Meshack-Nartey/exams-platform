import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import LoadingSpinner from '../../components/LoadingSpinner'
import { getExams, createExam, updateExam, deleteExam, publishExam,
         getEnrollments, bulkEnroll, removeEnrollment } from '../../api/exams'
import toast from 'react-hot-toast'

const EMPTY_FORM = { title: '', description: '', startTime: '', endTime: '', durationMinutes: 60, accessCode: '' }

function toDatetimeLocal(dt) {
  if (!dt) return ''
  return new Date(dt).toISOString().slice(0, 16)
}

export default function ExamManager() {
  const [exams, setExams]             = useState([])
  const [loading, setLoading]         = useState(true)
  const [showModal, setShowModal]     = useState(false)
  const [form, setForm]               = useState(EMPTY_FORM)
  const [editId, setEditId]           = useState(null)
  const [saving, setSaving]           = useState(false)

  // Enrollment modal state
  const [enrollExam, setEnrollExam]       = useState(null)   // exam object
  const [enrolledList, setEnrolledList]   = useState([])
  const [enrollLoading, setEnrollLoading] = useState(false)
  const [uploading, setUploading]         = useState(false)
  const [postCreate, setPostCreate]       = useState(false)  // opened right after exam creation
  const csvRef = useRef(null)

  const navigate = useNavigate()

  const load = async () => {
    try {
      const res = await getExams()
      setExams(res.data || [])
    } catch {
      toast.error('Failed to load exams')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // ── Exam create / edit ───────────────────────────────────────────────────
  const openCreate = () => { setEditId(null); setForm(EMPTY_FORM); setShowModal(true) }
  const openEdit = (exam) => {
    setEditId(exam.id)
    setForm({
      title: exam.title,
      description: exam.description || '',
      startTime: toDatetimeLocal(exam.startTime),
      endTime: toDatetimeLocal(exam.endTime),
      durationMinutes: exam.durationMinutes,
      accessCode: exam.accessCode || '',
    })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    const payload = {
      ...form,
      startTime: new Date(form.startTime).toISOString().replace('Z', ''),
      endTime: new Date(form.endTime).toISOString().replace('Z', ''),
      durationMinutes: parseInt(form.durationMinutes),
      accessCode: form.accessCode.trim() || null,
    }
    try {
      if (editId) {
        await updateExam(editId, payload)
        toast.success('Exam updated!')
        setShowModal(false)
        load()
      } else {
        const res = await createExam(payload)
        toast.success('Exam created! Now upload the student list.')
        setShowModal(false)
        setPostCreate(true)
        openEnrollModal(res.data)
        load()
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to save exam'
      toast.error(msg)
      console.error('Save exam error:', err.response?.data || err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this exam?')) return
    try { await deleteExam(id); toast.success('Exam deleted'); load() }
    catch { toast.error('Failed to delete exam') }
  }

  const handlePublish = async (id) => {
    try { await publishExam(id); toast.success('Exam published!'); load() }
    catch { toast.error('Failed to publish') }
  }

  // ── Enrollment management ────────────────────────────────────────────────
  const openEnrollModal = async (exam) => {
    setEnrollExam(exam)
    setEnrolledList([])
    setEnrollLoading(true)
    try {
      const res = await getEnrollments(exam.id)
      setEnrolledList(res.data || [])
    } catch {
      toast.error('Failed to load enrolled students')
    } finally {
      setEnrollLoading(false)
    }
  }

  const closeEnrollModal = () => {
    const examId = enrollExam?.id
    const wasPostCreate = postCreate
    setEnrollExam(null)
    setPostCreate(false)
    if (wasPostCreate && examId) {
      navigate(`/admin/exams/${examId}/questions`)
    }
  }

  const handleCsvUpload = async (e) => {
    const file = e.target.files[0]
    if (!file || !enrollExam) return
    setUploading(true)
    try {
      const res = await bulkEnroll(enrollExam.id, file)
      toast.success(res.data.message)
      // Refresh list and exam counts
      const listRes = await getEnrollments(enrollExam.id)
      setEnrolledList(listRes.data || [])
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'CSV upload failed')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleRemoveEnrollment = async (userId) => {
    try {
      await removeEnrollment(enrollExam.id, userId)
      setEnrolledList(l => l.filter(s => s.userId !== userId))
      load()
    } catch {
      toast.error('Failed to remove student')
    }
  }

  const getStatus = (exam) => {
    const now = new Date()
    if (!exam.isPublished) return { label: 'Draft', cls: 'bg-gray-100 text-gray-600' }
    if (now < new Date(exam.startTime)) return { label: 'Upcoming', cls: 'bg-blue-100 text-blue-700' }
    if (now > new Date(exam.endTime))   return { label: 'Ended', cls: 'bg-gray-100 text-gray-500' }
    return { label: 'Active', cls: 'bg-green-100 text-green-700' }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Exam Manager</h2>
          <button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            + Create Exam
          </button>
        </div>

        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Title</th>
                <th className="text-left px-4 py-3">Start</th>
                <th className="text-left px-4 py-3">End</th>
                <th className="text-left px-4 py-3">Duration</th>
                <th className="text-left px-4 py-3">Q</th>
                <th className="text-left px-4 py-3">Enrolled</th>
                <th className="text-left px-4 py-3">Access Code</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {exams.map(exam => {
                const st = getStatus(exam)
                return (
                  <tr key={exam.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{exam.title}</td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{new Date(exam.startTime).toLocaleString()}</td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{new Date(exam.endTime).toLocaleString()}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{exam.durationMinutes} min</td>
                    <td className="px-4 py-3">{exam.questionCount}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => openEnrollModal(exam)}
                        className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                      >
                        👥 {exam.enrolledCount ?? 0}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      {exam.accessCode ? (
                        <span className="font-mono text-xs bg-yellow-50 text-yellow-800 border border-yellow-200 px-2 py-0.5 rounded">
                          🔑 {exam.accessCode}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">None</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${st.cls}`}>{st.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2 flex-wrap">
                        <button onClick={() => navigate(`/admin/exams/${exam.id}/questions`)}
                          className="text-xs text-blue-600 hover:underline">Questions</button>
                        <button onClick={() => navigate(`/admin/exams/${exam.id}/results`)}
                          className="text-xs text-purple-600 hover:underline">Results</button>
                        <button onClick={() => openEdit(exam)}
                          className="text-xs text-gray-600 hover:underline">Edit</button>
                        {!exam.isPublished && (
                          <button onClick={() => handlePublish(exam.id)}
                            className="text-xs text-green-600 hover:underline">Publish</button>
                        )}
                        <button onClick={() => handleDelete(exam.id)}
                          className="text-xs text-red-600 hover:underline">Delete</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </main>

      {/* ── Create / Edit Exam Modal ── */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-lg">
            <h3 className="text-lg font-bold mb-4">{editId ? 'Edit Exam' : 'Create Exam'}</h3>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input required value={form.title} onChange={e => setForm({...form, title: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})}
                  rows={3} className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                  <input required type="datetime-local" value={form.startTime} onChange={e => setForm({...form, startTime: e.target.value})}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                  <input required type="datetime-local" value={form.endTime} onChange={e => setForm({...form, endTime: e.target.value})}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
                <input required type="number" value={form.durationMinutes} onChange={e => setForm({...form, durationMinutes: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Access Code <span className="text-gray-400 font-normal">(optional — leave blank for open access)</span>
                </label>
                <input type="text" placeholder="e.g. CS101-2024" value={form.accessCode}
                  onChange={e => setForm({...form, accessCode: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 text-sm font-mono text-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                <p className="text-xs text-gray-400 mt-1">Students enter this code in the exam hall to start.</p>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancel</button>
                <button type="submit" disabled={saving}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:bg-blue-400">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Enrollment Management Modal ── */}
      {enrollExam && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 border-b flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{enrollExam.title}</h3>
                <p className="text-sm text-gray-500 mt-0.5">Enrolled students — {enrolledList.length} total</p>
              </div>
              <button onClick={closeEnrollModal} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
            </div>

            {/* CSV Upload */}
            <div className="px-6 py-4 bg-indigo-50 border-b shrink-0">
              <p className="text-sm font-semibold text-indigo-800 mb-1">Upload Student List (CSV)</p>
              <p className="text-xs text-indigo-600 mb-3">
                CSV format: <code className="bg-indigo-100 px-1 rounded font-mono">full_name, index_number, email</code>
                &nbsp;— accounts are created automatically; password = index number
              </p>
              <label className={`inline-flex items-center gap-2 cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors ${uploading ? 'opacity-60 pointer-events-none' : ''}`}>
                {uploading ? '⏳ Uploading...' : '📂 Choose CSV File'}
                <input ref={csvRef} type="file" accept=".csv" className="hidden" onChange={handleCsvUpload} />
              </label>
            </div>

            {/* Student list */}
            <div className="overflow-y-auto flex-1">
              {enrollLoading ? (
                <div className="p-8 text-center text-gray-500 text-sm">Loading...</div>
              ) : enrolledList.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-sm">No students enrolled yet. Upload a CSV to get started.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600 text-xs uppercase sticky top-0">
                    <tr>
                      <th className="text-left px-4 py-2">Name</th>
                      <th className="text-left px-4 py-2">Index No.</th>
                      <th className="text-left px-4 py-2">Email</th>
                      <th className="px-4 py-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {enrolledList.map(s => (
                      <tr key={s.userId} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-medium">{s.fullName}</td>
                        <td className="px-4 py-2 font-mono text-gray-600">{s.studentId || '—'}</td>
                        <td className="px-4 py-2 text-gray-500">{s.email}</td>
                        <td className="px-4 py-2 text-right">
                          <button onClick={() => handleRemoveEnrollment(s.userId)}
                            className="text-xs text-red-500 hover:text-red-700">Remove</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="px-6 py-3 border-t shrink-0 flex justify-between items-center">
              {postCreate && (
                <p className="text-xs text-gray-400">Upload done? Add questions next.</p>
              )}
              <button onClick={closeEnrollModal}
                className="ml-auto px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium">
                {postCreate ? 'Continue to Questions →' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
