import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import LoadingSpinner from '../../components/LoadingSpinner'
import MarkdownRenderer from '../../components/MarkdownRenderer'
import { getExamQuestions, getExam } from '../../api/exams'
import { createQuestion, updateQuestion, deleteQuestion } from '../../api/questions'
import toast from 'react-hot-toast'

const EMPTY_Q = {
  title: '', description: '', difficulty: 'EASY', points: 10,
  constraints: '', sampleInput: '', sampleOutput: '',
  timeLimitMs: 2000, memoryLimitMb: 256, testCases: []
}
const EMPTY_TC = { input: '', expectedOutput: '', isHidden: false, points: 0 }

const DIFF_STYLE = {
  EASY:   { label: 'Easy',   cls: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' },
  MEDIUM: { label: 'Medium', cls: 'bg-amber-500/15   text-amber-400   border border-amber-500/30' },
  HARD:   { label: 'Hard',   cls: 'bg-red-500/15     text-red-400     border border-red-500/30' },
}

export default function QuestionEditor() {
  const { examId } = useParams()
  const navigate   = useNavigate()
  const [exam,      setExam]      = useState(null)
  const [questions, setQuestions] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [showForm,  setShowForm]  = useState(false)
  const [form,      setForm]      = useState(EMPTY_Q)
  const [editId,    setEditId]    = useState(null)
  const [saving,    setSaving]    = useState(false)
  const [activeTab, setActiveTab] = useState('edit') // 'edit' | 'preview'

  const load = async () => {
    try {
      const [examRes, qRes] = await Promise.all([getExam(examId), getExamQuestions(examId)])
      setExam(examRes.data)
      setQuestions(qRes.data || [])
    } catch {
      toast.error('Failed to load questions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [examId])

  const openAdd = () => {
    setEditId(null); setForm(EMPTY_Q); setActiveTab('edit'); setShowForm(true)
  }
  const openEdit = (q) => {
    setEditId(q.id)
    setForm({
      title: q.title, description: q.description || '', difficulty: q.difficulty,
      points: q.points, constraints: q.constraints || '',
      sampleInput: q.sampleInput || '', sampleOutput: q.sampleOutput || '',
      timeLimitMs: q.timeLimitMs, memoryLimitMb: q.memoryLimitMb,
      testCases: q.testCases?.map(tc => ({
        id: tc.id, input: tc.input || '', expectedOutput: tc.expectedOutput || '',
        isHidden: tc.isHidden, points: tc.points
      })) || []
    })
    setActiveTab('edit')
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this question?')) return
    try { await deleteQuestion(id); toast.success('Question deleted'); load() }
    catch { toast.error('Failed to delete') }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    const payload = { ...form, examId: parseInt(examId) }
    try {
      if (editId) { await updateQuestion(editId, payload); toast.success('Question updated!') }
      else        { await createQuestion(payload);          toast.success('Question created!') }
      setShowForm(false); load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save')
    } finally { setSaving(false) }
  }

  const addTc    = () => setForm(f => ({ ...f, testCases: [...f.testCases, { ...EMPTY_TC }] }))
  const removeTc = (i) => setForm(f => ({ ...f, testCases: f.testCases.filter((_, idx) => idx !== i) }))
  const updateTc = (i, key, val) => setForm(f => ({
    ...f, testCases: f.testCases.map((tc, idx) => idx === i ? { ...tc, [key]: val } : tc)
  }))

  const f = (key) => (e) => setForm(p => ({ ...p, [key]: e.target.value }))

  if (loading) return <LoadingSpinner />

  const diff = DIFF_STYLE[form.difficulty] || DIFF_STYLE.EASY

  return (
    <div className="min-h-screen bg-page text-white">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Page header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <button onClick={() => navigate('/admin/exams')}
              className="text-xs text-gray-500 hover:text-accent transition-colors mb-1 flex items-center gap-1">
              ← Back to Exams
            </button>
            <h2 className="text-xl font-bold text-white">{exam?.title}
              <span className="text-gray-500 font-normal ml-2">— Questions</span>
            </h2>
          </div>
          <button onClick={openAdd}
            className="btn-accent px-4 py-2 text-sm flex items-center gap-2">
            + Add Question
          </button>
        </div>

        {/* Question list */}
        {questions.length === 0 ? (
          <div className="dk-card p-14 text-center">
            <p className="text-4xl mb-3">📝</p>
            <p className="text-gray-500 text-sm">No questions yet. Click <strong className="text-white">+ Add Question</strong> to create one.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {questions.map((q, idx) => {
              const d = DIFF_STYLE[q.difficulty] || DIFF_STYLE.EASY
              return (
                <div key={q.id} className="dk-card p-4 flex items-center justify-between gap-4 hover:border-accent/30 transition-colors">
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-gray-600 font-bold text-sm flex-shrink-0">Q{idx + 1}</span>
                    <div className="min-w-0">
                      <p className="text-white font-semibold text-sm truncate">{q.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[10px] px-2 py-0 rounded-full font-semibold ${d.cls}`}>{d.label}</span>
                        <span className="text-xs text-gray-500">{q.points} pts</span>
                        <span className="text-xs text-gray-600">·</span>
                        <span className="text-xs text-gray-500">{q.testCases?.length || 0} test cases</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <button onClick={() => openEdit(q)}
                      className="text-xs text-accent hover:text-accent-text font-medium transition-colors">Edit</button>
                    <button onClick={() => handleDelete(q.id)}
                      className="text-xs text-red-500 hover:text-red-400 font-medium transition-colors">Delete</button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* ── Modal ──────────────────────────────────────────────────────── */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-start justify-center z-50 p-4 overflow-y-auto">
          <div className="w-full max-w-6xl my-6 rounded-2xl overflow-hidden shadow-2xl border"
            style={{ background: '#0d1117', borderColor: '#30363d' }}>

            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ background: '#161b22', borderColor: '#30363d' }}>
              <h3 className="text-white font-bold text-base">{editId ? 'Edit Question' : 'New Question'}</h3>
              <div className="flex items-center gap-1 bg-[#21262d] rounded-lg p-0.5">
                <TabBtn active={activeTab === 'edit'}    onClick={() => setActiveTab('edit')}>    ✏ Edit</TabBtn>
                <TabBtn active={activeTab === 'preview'} onClick={() => setActiveTab('preview')}> 👁 Student Preview</TabBtn>
              </div>
            </div>

            {/* ── EDIT TAB ──────────────────────────────────────────── */}
            {activeTab === 'edit' && (
              <form onSubmit={handleSave}>
                <div className="grid grid-cols-2 gap-0 divide-x" style={{ divideColor: '#30363d' }}>

                  {/* Left col: basic fields */}
                  <div className="p-6 space-y-4">
                    <Section label="Title">
                      <DkInput required value={form.title} onChange={f('title')} placeholder="e.g. Two Sum" />
                    </Section>

                    <div className="grid grid-cols-3 gap-3">
                      <Section label="Difficulty">
                        <DkSelect value={form.difficulty} onChange={f('difficulty')}>
                          <option value="EASY">Easy</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="HARD">Hard</option>
                        </DkSelect>
                      </Section>
                      <Section label="Points">
                        <DkInput type="number" required value={form.points} onChange={f('points')} min={1} />
                      </Section>
                      <Section label="Time Limit (ms)">
                        <DkInput type="number" value={form.timeLimitMs} onChange={f('timeLimitMs')} />
                      </Section>
                    </div>

                    <Section label="Constraints">
                      <DkInput value={form.constraints} onChange={f('constraints')} placeholder="1 ≤ N ≤ 10^5" />
                    </Section>

                    <div className="grid grid-cols-2 gap-3">
                      <Section label="Sample Input">
                        <DkTextarea rows={3} value={form.sampleInput} onChange={f('sampleInput')} mono />
                      </Section>
                      <Section label="Sample Output">
                        <DkTextarea rows={3} value={form.sampleOutput} onChange={f('sampleOutput')} mono />
                      </Section>
                    </div>
                  </div>

                  {/* Right col: description + test cases */}
                  <div className="p-6 space-y-4">
                    <Section label="Description (Markdown supported)">
                      <DkTextarea rows={8} value={form.description} onChange={f('description')}
                        placeholder="Write the problem statement in Markdown..." mono />
                    </Section>

                    {/* Test cases */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Test Cases</label>
                        <button type="button" onClick={addTc}
                          className="text-xs text-accent hover:text-accent-text font-medium transition-colors">+ Add Test Case</button>
                      </div>
                      {form.testCases.length === 0 ? (
                        <p className="text-gray-600 text-xs text-center py-4 border border-dashed border-[#30363d] rounded-lg">
                          No test cases yet — add at least one for auto-grading
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                          {form.testCases.map((tc, i) => (
                            <div key={i} className="rounded-lg border p-3 space-y-2"
                              style={{ background: '#161b22', borderColor: '#30363d' }}>
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-gray-400">Test {i + 1}</span>
                                <div className="flex items-center gap-3">
                                  <label className="flex items-center gap-1.5 text-xs text-gray-400 cursor-pointer">
                                    <input type="checkbox" checked={tc.isHidden}
                                      onChange={e => updateTc(i, 'isHidden', e.target.checked)}
                                      className="accent-accent" />
                                    Hidden
                                  </label>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs text-gray-500">Pts</span>
                                    <input type="number" value={tc.points}
                                      onChange={e => updateTc(i, 'points', parseInt(e.target.value) || 0)}
                                      className="w-12 text-xs text-center rounded border px-1 py-0.5 focus:outline-none focus:border-accent"
                                      style={{ background: '#0d1117', borderColor: '#30363d', color: '#e6edf3' }} />
                                  </div>
                                  <button type="button" onClick={() => removeTc(i)}
                                    className="text-red-500 hover:text-red-400 text-xs transition-colors">✕</button>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <p className="text-[10px] text-gray-600 mb-0.5">Input</p>
                                  <textarea rows={2} value={tc.input}
                                    onChange={e => updateTc(i, 'input', e.target.value)}
                                    className="w-full text-xs font-mono rounded px-2 py-1 focus:outline-none focus:border-accent resize-none"
                                    style={{ background: '#0d1117', border: '1px solid #30363d', color: '#e6edf3' }} />
                                </div>
                                <div>
                                  <p className="text-[10px] text-gray-600 mb-0.5">Expected Output</p>
                                  <textarea rows={2} value={tc.expectedOutput}
                                    onChange={e => updateTc(i, 'expectedOutput', e.target.value)}
                                    className="w-full text-xs font-mono rounded px-2 py-1 focus:outline-none focus:border-accent resize-none"
                                    style={{ background: '#0d1117', border: '1px solid #30363d', color: '#e6edf3' }} />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-6 py-4 border-t" style={{ background: '#161b22', borderColor: '#30363d' }}>
                  <p className="text-xs text-gray-600">{form.testCases.length} test case{form.testCases.length !== 1 ? 's' : ''} defined</p>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setShowForm(false)}
                      className="btn-ghost px-4 py-2 text-sm">Cancel</button>
                    <button type="submit" disabled={saving}
                      className="btn-accent px-5 py-2 text-sm">
                      {saving ? 'Saving…' : editId ? 'Update Question' : 'Create Question'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* ── STUDENT PREVIEW TAB ──────────────────────────────── */}
            {activeTab === 'preview' && (
              <div>
                <div className="grid grid-cols-2 divide-x" style={{ borderColor: '#30363d', minHeight: '520px' }}>

                  {/* Left: question as student sees it */}
                  <div className="p-6 overflow-y-auto" style={{ background: '#0d1117' }}>
                    <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest mb-4">
                      Student View — Problem Statement
                    </p>

                    {/* Question header */}
                    <div className="flex items-center gap-3 mb-5 flex-wrap">
                      <h2 className="text-xl font-bold text-white">
                        {form.title || <span className="text-gray-600 italic">Untitled Question</span>}
                      </h2>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${diff.cls}`}>
                        {diff.label}
                      </span>
                      <span className="text-xs font-semibold text-[#2ec866] bg-[#2ec866]/10 border border-[#2ec866]/20 px-2 py-0.5 rounded-full">
                        {form.points} pts
                      </span>
                    </div>

                    {/* Description */}
                    <div className="text-gray-300 text-sm leading-relaxed mb-6">
                      {form.description
                        ? <MarkdownRenderer content={form.description} className="text-gray-300" />
                        : <span className="text-gray-600 italic text-xs">No description yet…</span>
                      }
                    </div>

                    {/* Constraints */}
                    {form.constraints && (
                      <div className="mb-5 p-3 rounded-lg border" style={{ background: '#161b22', borderColor: '#30363d' }}>
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Constraints</p>
                        <p className="text-sm text-gray-300 font-mono">{form.constraints}</p>
                      </div>
                    )}

                    {/* Sample I/O */}
                    {(form.sampleInput || form.sampleOutput) && (
                      <div className="grid grid-cols-2 gap-3">
                        <SamplePreviewBox label="Sample Input"  value={form.sampleInput  || '(empty)'} />
                        <SamplePreviewBox label="Sample Output" value={form.sampleOutput || '(empty)'} />
                      </div>
                    )}
                  </div>

                  {/* Right: test cases preview */}
                  <div className="p-6 overflow-y-auto" style={{ background: '#161b22' }}>
                    <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest mb-4">
                      Test Cases ({form.testCases.length} total)
                    </p>

                    {form.testCases.length === 0 ? (
                      <p className="text-gray-600 text-xs italic">No test cases defined yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {form.testCases.map((tc, i) => (
                          <div key={i} className="rounded-lg overflow-hidden border"
                            style={{ borderColor: tc.isHidden ? 'rgba(168,85,247,0.3)' : '#30363d' }}>
                            <div className="flex items-center justify-between px-3 py-1.5"
                              style={{ background: tc.isHidden ? 'rgba(168,85,247,0.08)' : '#21262d' }}>
                              <span className="text-xs font-semibold text-gray-400">Test {i + 1}</span>
                              <div className="flex items-center gap-2">
                                {tc.isHidden && (
                                  <span className="text-[10px] text-purple-400 bg-purple-500/10 border border-purple-500/20 px-1.5 py-0 rounded-full">Hidden</span>
                                )}
                                {tc.points > 0 && (
                                  <span className="text-[10px] text-gray-500">{tc.points} pts</span>
                                )}
                              </div>
                            </div>
                            <div className="p-2 grid grid-cols-2 gap-2 text-xs" style={{ background: '#0d1117' }}>
                              <div>
                                <p className="text-gray-600 mb-0.5">Input</p>
                                <pre className="rounded p-1.5 font-mono text-gray-300 whitespace-pre-wrap text-[11px]"
                                  style={{ background: '#161b22', border: '1px solid #21262d' }}>
                                  {tc.input || '(empty)'}
                                </pre>
                              </div>
                              <div>
                                <p className="text-gray-600 mb-0.5">Expected Output</p>
                                <pre className="rounded p-1.5 font-mono text-gray-300 whitespace-pre-wrap text-[11px]"
                                  style={{ background: '#161b22', border: '1px solid #21262d' }}>
                                  {tc.expectedOutput || '(empty)'}
                                </pre>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-6 py-4 border-t" style={{ background: '#161b22', borderColor: '#30363d' }}>
                  <p className="text-xs text-gray-600">This is exactly how the student sees the question in the exam room.</p>
                  <div className="flex gap-3">
                    <button onClick={() => setShowForm(false)} className="btn-ghost px-4 py-2 text-sm">Cancel</button>
                    <button onClick={() => setActiveTab('edit')} className="btn-accent px-5 py-2 text-sm">← Back to Edit</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Shared sub-components ─────────────────────────────────────────────── */

function Section({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">{label}</label>
      {children}
    </div>
  )
}

function DkInput({ ...props }) {
  return (
    <input {...props}
      className="w-full text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-accent transition-colors"
      style={{ background: '#161b22', border: '1px solid #30363d', color: '#e6edf3' }} />
  )
}

function DkSelect({ children, ...props }) {
  return (
    <select {...props}
      className="w-full text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-accent transition-colors"
      style={{ background: '#161b22', border: '1px solid #30363d', color: '#e6edf3' }}>
      {children}
    </select>
  )
}

function DkTextarea({ mono, ...props }) {
  return (
    <textarea {...props}
      className={`w-full text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-accent transition-colors resize-none ${mono ? 'font-mono' : ''}`}
      style={{ background: '#161b22', border: '1px solid #30363d', color: '#e6edf3' }} />
  )
}

function TabBtn({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick}
      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
        active ? 'bg-[#0d1117] text-white shadow' : 'text-gray-500 hover:text-gray-300'
      }`}>
      {children}
    </button>
  )
}

function SamplePreviewBox({ label, value }) {
  return (
    <div>
      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">{label}</p>
      <pre className="rounded-lg p-3 text-sm font-mono text-gray-200 overflow-x-auto"
        style={{ background: '#161b22', border: '1px solid #30363d' }}>
        {value}
      </pre>
    </div>
  )
}
