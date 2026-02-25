import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import MonacoEditor from '@monaco-editor/react'
import toast from 'react-hot-toast'
import { startSession, submitSession } from '../../api/sessions'
import { submitCode } from '../../api/submissions'
import { useExamTimer } from '../../hooks/useExamTimer'
import { useAntiCheat } from '../../hooks/useAntiCheat'
import ViolationOverlay from '../../components/ViolationOverlay'
import MarkdownRenderer from '../../components/MarkdownRenderer'

const LANGUAGES = [
  { id: 71,  name: 'Python 3',          monaco: 'python',     color: '#3b82f6' },
  { id: 54,  name: 'C++ (GCC 9.2)',     monaco: 'cpp',        color: '#f97316' },
  { id: 50,  name: 'C (GCC 9.2)',       monaco: 'c',          color: '#a78bfa' },
  { id: 62,  name: 'Java (OpenJDK 13)', monaco: 'java',       color: '#f59e0b' },
  { id: 63,  name: 'JavaScript (Node)', monaco: 'javascript', color: '#eab308' },
]

const BOILERPLATE = {
  71: `# Python 3\ndef solution():\n    pass\n\nif __name__ == "__main__":\n    solution()\n`,
  54: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // your code here\n    return 0;\n}\n`,
  50: `#include <stdio.h>\n\nint main() {\n    // your code here\n    return 0;\n}\n`,
  62: `import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // your code here\n    }\n}\n`,
  63: `// JavaScript (Node.js)\nprocess.stdin.resume();\nprocess.stdin.setEncoding('utf8');\nlet input = '';\nprocess.stdin.on('data', d => input += d);\nprocess.stdin.on('end', () => {\n    // your code here\n    console.log(input.trim());\n});\n`,
}

const DIFF_STYLE = {
  EASY:   { label: 'Easy',   cls: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' },
  MEDIUM: { label: 'Medium', cls: 'bg-amber-500/15   text-amber-400   border border-amber-500/30' },
  HARD:   { label: 'Hard',   cls: 'bg-red-500/15     text-red-400     border border-red-500/30' },
}

export default function ExamRoom() {
  const { examId } = useParams()
  const navigate   = useNavigate()
  const location   = useLocation()
  const accessCode = location.state?.accessCode || null

  const [session,          setSession]          = useState(null)
  const [questions,        setQuestions]        = useState([])
  const [selectedQuestion, setSelectedQuestion] = useState(null)
  const [code,             setCode]             = useState('')
  const [selectedLang,     setSelectedLang]     = useState(LANGUAGES[0])
  const [fontSize,         setFontSize]         = useState(14)
  const [submitting,       setSubmitting]       = useState(false)
  const [submittingExam,   setSubmittingExam]   = useState(false)
  const [questionStatuses, setQuestionStatuses] = useState({})
  const [loading,          setLoading]          = useState(true)
  const [fullscreenBlocked,setFullscreenBlocked]= useState(false)
  const [isFullscreen,     setIsFullscreen]     = useState(false)
  const [violationOverlay, setViolationOverlay] = useState({ visible: false, message: '', count: 0 })
  const [autoSubmitted,    setAutoSubmitted]    = useState(false)
  const [isReadOnly,       setIsReadOnly]       = useState(false)
  const [submissionResult, setSubmissionResult] = useState(null)
  const [outputTab,        setOutputTab]        = useState('result') // 'result'
  const sessionRef = useRef(null)

  // Auto-load boilerplate on language change
  useEffect(() => {
    setCode(BOILERPLATE[selectedLang.id] || '')
    setSubmissionResult(null)
  }, [selectedLang.id])

  useEffect(() => {
    setSubmissionResult(null)
  }, [selectedQuestion?.id])

  const examEndTime = session?.examEndTime
  const { hours, minutes, seconds, isExpired, totalSeconds } = useExamTimer(examEndTime)

  const enterFullscreen = useCallback(() => {
    const el = document.documentElement
    if (el.requestFullscreen)       return el.requestFullscreen()
    if (el.webkitRequestFullscreen) return el.webkitRequestFullscreen()
    return Promise.resolve()
  }, [])

  useEffect(() => {
    const initExam = async () => {
      try {
        const res = await startSession(parseInt(examId), accessCode)
        setSession(res.data)
        sessionRef.current = res.data
        setQuestions(res.data.questions || [])
        if (res.data.questions?.length > 0) setSelectedQuestion(res.data.questions[0])
        try { await enterFullscreen(); setIsFullscreen(true) }
        catch { setFullscreenBlocked(true) }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to start exam')
        navigate('/dashboard')
      } finally { setLoading(false) }
    }
    initExam()
    const onFSChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
      if (!document.fullscreenElement) setFullscreenBlocked(true)
    }
    document.addEventListener('fullscreenchange', onFSChange)
    return () => document.removeEventListener('fullscreenchange', onFSChange)
  }, [examId])

  const handleAutoSubmit = useCallback(async () => {
    setIsReadOnly(true); setAutoSubmitted(true)
    setViolationOverlay({ visible: true, message: '', count: 3, autoSubmit: true })
    const sess = sessionRef.current
    if (sess) { try { await submitSession(sess.id, { reason: 'AUTO_SUBMITTED_VIOLATION' }) } catch {} }
    setTimeout(() => navigate(`/results/${sess?.id}`), 5000)
  }, [navigate])

  const handleViolation = useCallback((count, message) => {
    setViolationOverlay({ visible: true, message, count, autoSubmit: false })
  }, [])

  const { violationCount, enterFullscreen: acEnterFullscreen } = useAntiCheat({
    sessionId: session?.id,
    onViolation: handleViolation,
    onAutoSubmit: handleAutoSubmit,
    isActive: !!session && isFullscreen && !autoSubmitted,
  })

  useEffect(() => {
    if (isExpired && session && !autoSubmitted) handleExamSubmit(true)
  }, [isExpired])

  const handleExamSubmit = async (auto = false) => {
    if (submittingExam) return
    if (!auto && !window.confirm('Submit your exam? This cannot be undone.')) return
    setSubmittingExam(true); setIsReadOnly(true)
    try {
      await submitSession(session.id, {})
      toast.success('Exam submitted!')
      navigate(`/results/${session.id}`)
    } catch {
      toast.error('Failed to submit exam')
      setSubmittingExam(false); setIsReadOnly(false)
    }
  }

  const handleCodeSubmit = async () => {
    if (!selectedQuestion || !session) return
    setSubmitting(true); setSubmissionResult(null)
    try {
      const res = await submitCode({ sessionId: session.id, questionId: selectedQuestion.id, code, languageId: selectedLang.id })
      const sub = res.data
      const passed = sub.status === 'ACCEPTED'
      setSubmissionResult(sub)
      setQuestionStatuses(prev => ({ ...prev, [selectedQuestion.id]: passed ? 'pass' : 'fail' }))
      if (passed) toast.success(`✓ Accepted! ${sub.score}/${selectedQuestion.points} pts`)
      else        toast.error(`${sub.passedTestCases}/${sub.totalTestCases} tests passed`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed')
    } finally { setSubmitting(false) }
  }

  const pad = (n) => String(n).padStart(2, '0')
  const timerUrgent = totalSeconds < 300

  /* ─── Loading ─────────────────────────────────────────────────────── */
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-[#0d1117] text-white">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-[#2ec866] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400 text-sm">Starting exam…</p>
      </div>
    </div>
  )

  /* ─── Fullscreen gate ─────────────────────────────────────────────── */
  if (fullscreenBlocked && !isFullscreen) return (
    <div className="fixed inset-0 bg-[#0d1117] flex items-center justify-center z-50">
      <div className="bg-[#161b22] border border-[#30363d] rounded-2xl p-8 max-w-sm text-center shadow-2xl">
        <div className="text-5xl mb-4">🖥️</div>
        <h2 className="text-white text-lg font-bold mb-2">Fullscreen Required</h2>
        <p className="text-gray-500 text-sm mb-6">Enable fullscreen mode to begin your exam.</p>
        <button
          onClick={async () => { try { await enterFullscreen(); setIsFullscreen(true); setFullscreenBlocked(false) } catch { toast.error('Please allow fullscreen') } }}
          className="bg-[#2ec866] hover:bg-[#25a850] text-black font-bold px-6 py-2.5 rounded-lg text-sm transition-colors"
        >
          Enable Fullscreen
        </button>
      </div>
    </div>
  )

  /* ─── Main layout ──────────────────────────────────────────────────── */
  const answeredCount = Object.keys(questionStatuses).length

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ background: '#0d1117', color: '#e6edf3' }}>

      <ViolationOverlay
        visible={violationOverlay.visible}
        message={violationOverlay.message}
        violationCount={violationOverlay.count}
        maxViolations={3}
        isAutoSubmitted={violationOverlay.autoSubmit || autoSubmitted}
        enterFullscreen={acEnterFullscreen}
        onDismiss={() => setViolationOverlay({ visible: false, message: '', count: 0 })}
      />

      {/* ── Top bar ───────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-4 h-12 flex-shrink-0 border-b"
        style={{ background: '#161b22', borderColor: '#30363d' }}>

        {/* Left: branding + exam title */}
        <div className="flex items-center gap-3 min-w-0">
          <img src="/knust-logo.png" alt="KNUST" className="h-6 w-6 object-contain flex-shrink-0" />
          <span className="text-[#2ec866] font-bold text-sm hidden sm:block">KNUST Exams</span>
          <span className="text-[#30363d]">|</span>
          <span className="text-white text-sm font-medium truncate max-w-[200px]">{session?.examTitle}</span>
        </div>

        {/* Center: timer */}
        <div className={`font-mono text-xl font-bold tabular-nums px-4 py-0.5 rounded-lg ${
          timerUrgent
            ? 'text-red-400 bg-red-500/10 animate-pulse'
            : 'text-[#2ec866] bg-[#2ec866]/10'
        }`}>
          {isExpired ? 'TIME UP' : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`}
        </div>

        {/* Right: violations + submit */}
        <div className="flex items-center gap-3">
          {violationCount > 0 && (
            <span className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
              ⚠ {violationCount}/3 violations
            </span>
          )}
          <span className="text-xs text-gray-500 hidden sm:block">
            {answeredCount}/{questions.length} answered
          </span>
          <button
            onClick={() => handleExamSubmit(false)}
            disabled={submittingExam || autoSubmitted}
            className="bg-red-600 hover:bg-red-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-xs px-4 py-1.5 rounded-lg font-semibold transition-colors"
          >
            {submittingExam ? 'Submitting…' : 'Submit Exam'}
          </button>
        </div>
      </header>

      {/* ── Body ──────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left: question list */}
        <aside className="w-52 flex-shrink-0 flex flex-col border-r overflow-y-auto"
          style={{ background: '#161b22', borderColor: '#30363d' }}>
          <div className="px-3 pt-3 pb-2 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
            Questions
          </div>
          {questions.map((q, idx) => {
            const status = questionStatuses[q.id]
            const active = selectedQuestion?.id === q.id
            const diff = DIFF_STYLE[q.difficulty] || DIFF_STYLE.EASY
            return (
              <button
                key={q.id}
                onClick={() => setSelectedQuestion(q)}
                className={`text-left px-3 py-2.5 border-b transition-colors ${
                  active
                    ? 'bg-[#1c2128] border-l-2 border-l-[#2ec866]'
                    : 'hover:bg-[#1c2128] border-l-2 border-l-transparent'
                }`}
                style={{ borderBottomColor: '#21262d' }}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className={`text-xs font-semibold leading-snug ${active ? 'text-white' : 'text-gray-300'}`}>
                    Q{idx + 1}. {q.title}
                  </span>
                  <span className={`flex-shrink-0 text-xs mt-0.5 ${
                    status === 'pass' ? 'text-[#2ec866]' :
                    status === 'fail' ? 'text-red-400' : 'text-gray-600'
                  }`}>
                    {status === 'pass' ? '✓' : status === 'fail' ? '✗' : '○'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={`text-[10px] px-1.5 py-0 rounded-full font-semibold ${diff.cls}`}>{diff.label}</span>
                  <span className="text-[10px] text-gray-500">{q.points} pts</span>
                </div>
              </button>
            )
          })}
        </aside>

        {/* Center: problem statement */}
        <main className="flex-1 overflow-y-auto p-6" style={{ background: '#0d1117', minWidth: 0 }}>
          {selectedQuestion ? (
            <div className="max-w-2xl">
              {/* Question header */}
              <div className="flex items-center gap-3 mb-5 flex-wrap">
                <h2 className="text-xl font-bold text-white">{selectedQuestion.title}</h2>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${(DIFF_STYLE[selectedQuestion.difficulty] || DIFF_STYLE.EASY).cls}`}>
                  {(DIFF_STYLE[selectedQuestion.difficulty] || DIFF_STYLE.EASY).label}
                </span>
                <span className="text-xs font-semibold text-[#2ec866] bg-[#2ec866]/10 border border-[#2ec866]/20 px-2 py-0.5 rounded-full">
                  {selectedQuestion.points} pts
                </span>
              </div>

              {/* Description */}
              <div className="text-gray-300 text-sm leading-relaxed mb-6">
                <MarkdownRenderer content={selectedQuestion.description} className="text-gray-300" />
              </div>

              {/* Constraints */}
              {selectedQuestion.constraints && (
                <div className="mb-5 p-3 rounded-lg border" style={{ background: '#161b22', borderColor: '#30363d' }}>
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Constraints</p>
                  <p className="text-sm text-gray-300 font-mono">{selectedQuestion.constraints}</p>
                </div>
              )}

              {/* Sample I/O */}
              {selectedQuestion.sampleInput !== undefined && (
                <div className="grid grid-cols-2 gap-3">
                  <SampleBox label="Sample Input"  value={selectedQuestion.sampleInput  || '(no input)'} />
                  <SampleBox label="Sample Output" value={selectedQuestion.sampleOutput || ''} />
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-600 text-sm">Select a question to begin</p>
            </div>
          )}
        </main>

        {/* Right: editor + output */}
        <section className="flex flex-col border-l flex-shrink-0"
          style={{ width: '500px', borderColor: '#30363d', background: '#0d1117' }}>

          {/* Editor toolbar */}
          <div className="flex items-center gap-2 px-3 py-2 border-b flex-shrink-0"
            style={{ background: '#161b22', borderColor: '#30363d' }}>
            <select
              value={selectedLang.id}
              onChange={e => setSelectedLang(LANGUAGES.find(l => l.id === parseInt(e.target.value)))}
              className="text-xs px-2 py-1 rounded border focus:outline-none flex-shrink-0"
              style={{ background: '#21262d', color: selectedLang.color, borderColor: '#30363d' }}
            >
              {LANGUAGES.map(l => (
                <option key={l.id} value={l.id} style={{ color: l.color }}>{l.name}</option>
              ))}
            </select>

            {/* Font size controls */}
            <div className="flex items-center gap-1 ml-auto">
              <button onClick={() => setFontSize(s => Math.max(11, s - 1))}
                className="w-6 h-6 text-gray-400 hover:text-white text-sm rounded hover:bg-[#21262d] transition-colors flex items-center justify-center">−</button>
              <span className="text-xs text-gray-500 w-6 text-center">{fontSize}</span>
              <button onClick={() => setFontSize(s => Math.min(22, s + 1))}
                className="w-6 h-6 text-gray-400 hover:text-white text-sm rounded hover:bg-[#21262d] transition-colors flex items-center justify-center">+</button>
            </div>
          </div>

          {/* Monaco editor */}
          <div className="flex-1 overflow-hidden" style={{ minHeight: 0 }}>
            <MonacoEditor
              height="100%"
              language={selectedLang.monaco}
              value={code}
              onChange={val => setCode(val || '')}
              theme="vs-dark"
              options={{
                fontSize,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                readOnly: isReadOnly,
                padding: { top: 12, bottom: 12 },
                lineNumbers: 'on',
                folding: true,
                wordWrap: 'off',
                renderLineHighlight: 'line',
                cursorBlinking: 'smooth',
                smoothScrolling: true,
              }}
            />
          </div>

          {/* Submit button */}
          <div className="px-3 py-2 border-t flex-shrink-0"
            style={{ background: '#161b22', borderColor: '#30363d' }}>
            <button
              onClick={handleCodeSubmit}
              disabled={submitting || isReadOnly || !selectedQuestion}
              className="w-full py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2"
              style={{
                background: submitting || isReadOnly || !selectedQuestion ? '#21262d' : '#2ec866',
                color: submitting || isReadOnly || !selectedQuestion ? '#6e7681' : '#000',
              }}
            >
              {submitting
                ? <><span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" /> Judging…</>
                : '▶  Run & Submit'}
            </button>
          </div>

          {/* Output panel */}
          <div className="border-t flex-shrink-0 overflow-y-auto" style={{ maxHeight: '240px', borderColor: '#30363d', background: '#0a0d11' }}>
            {/* Output header */}
            <div className="flex items-center px-3 py-1.5 border-b" style={{ background: '#161b22', borderColor: '#21262d' }}>
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Output</span>
              {submissionResult && <StatusBadge status={submissionResult.status} />}
            </div>

            {!submissionResult && !submitting && (
              <p className="text-gray-700 text-xs p-4 text-center">
                Run your code to see results here
              </p>
            )}

            {submitting && (
              <div className="flex items-center gap-2 p-4 text-blue-400 text-xs">
                <span className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                Running against test cases…
              </div>
            )}

            {submissionResult && <OutputPanel result={submissionResult} />}
          </div>
        </section>
      </div>
    </div>
  )
}

/* ── Sub-components ────────────────────────────────────────────────────── */

function SampleBox({ label, value }) {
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

function StatusBadge({ status }) {
  const MAP = {
    ACCEPTED:            { label: 'Accepted',           cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
    WRONG_ANSWER:        { label: 'Wrong Answer',        cls: 'bg-red-500/15     text-red-400     border-red-500/30' },
    COMPILATION_ERROR:   { label: 'Compile Error',       cls: 'bg-amber-500/15   text-amber-400   border-amber-500/30' },
    RUNTIME_ERROR:       { label: 'Runtime Error',       cls: 'bg-orange-500/15  text-orange-400  border-orange-500/30' },
    TIME_LIMIT_EXCEEDED: { label: 'Time Limit',          cls: 'bg-purple-500/15  text-purple-400  border-purple-500/30' },
  }
  const m = MAP[status] || { label: status, cls: 'bg-gray-500/15 text-gray-400 border-gray-500/30' }
  return (
    <span className={`ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full border ${m.cls}`}>{m.label}</span>
  )
}

function OutputPanel({ result }) {
  return (
    <div className="p-3 space-y-2 text-xs">
      {/* Score row */}
      <div className="flex items-center gap-3 text-gray-400">
        <span><span className="text-white font-semibold">{result.passedTestCases}</span>/{result.totalTestCases} tests passed</span>
        <span className="text-[#2ec866] font-bold">{result.score} pts</span>
        {result.executionTimeMs != null && <span className="text-gray-600">{result.executionTimeMs}ms</span>}
      </div>

      {/* Error block */}
      {result.errorMessage && (
        <pre className="rounded-lg p-2.5 text-amber-300 font-mono whitespace-pre-wrap overflow-x-auto max-h-28 text-[11px]"
          style={{ background: '#161b22', border: '1px solid rgba(245,158,11,0.25)' }}>
          {result.errorMessage}
        </pre>
      )}

      {/* Test cases */}
      {result.results?.filter(r => !r.isHidden).map((r, i) => (
        <div key={r.id} className="rounded-lg overflow-hidden"
          style={{ border: `1px solid ${r.status === 'PASSED' ? 'rgba(46,200,102,0.25)' : 'rgba(239,68,68,0.25)'}` }}>
          <div className="flex items-center justify-between px-3 py-1.5"
            style={{ background: r.status === 'PASSED' ? 'rgba(46,200,102,0.08)' : 'rgba(239,68,68,0.08)' }}>
            <span className="font-semibold text-gray-300">Test {i + 1}</span>
            <span className={r.status === 'PASSED' ? 'text-emerald-400' : 'text-red-400'}>
              {r.status === 'PASSED' ? '✓ Passed'
                : r.status === 'TIME_LIMIT_EXCEEDED' ? '✗ TLE'
                : r.status === 'RUNTIME_ERROR' ? '✗ Runtime Error'
                : '✗ Wrong Answer'}
            </span>
          </div>

          {r.input != null && (
            <div className="p-2 space-y-1.5" style={{ background: '#0a0d11' }}>
              <div className="grid grid-cols-2 gap-2">
                <PreBox label="Input"    value={r.input || '(empty)'} />
                <PreBox label="Expected" value={r.expectedOutput} />
              </div>
              {r.status !== 'PASSED' && r.actualOutput != null && (
                <PreBox label="Your Output" value={r.actualOutput || '(empty)'} error />
              )}
            </div>
          )}
          {r.executionTimeMs != null && (
            <p className="px-3 pb-1.5 text-gray-600" style={{ background: '#0a0d11' }}>{r.executionTimeMs}ms</p>
          )}
        </div>
      ))}

      {result.results?.some(r => r.isHidden) && (
        <p className="text-gray-600 text-center py-1">
          + {result.results.filter(r => r.isHidden).length} hidden test case(s) not shown
        </p>
      )}
    </div>
  )
}

function PreBox({ label, value, error }) {
  return (
    <div>
      <p className="text-gray-600 mb-0.5">{label}</p>
      <pre className={`rounded p-1.5 font-mono whitespace-pre-wrap text-[11px] ${error ? 'text-red-300' : 'text-gray-200'}`}
        style={{ background: '#161b22', border: '1px solid #21262d' }}>
        {value}
      </pre>
    </div>
  )
}
