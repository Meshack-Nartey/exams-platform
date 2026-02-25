export default function ViolationOverlay({ visible, message, violationCount, maxViolations = 3, onDismiss, isAutoSubmitted, enterFullscreen }) {
  if (!visible) return null

  const handleDismiss = async () => {
    try {
      await enterFullscreen?.()
    } catch (e) {
      // ignore
    }
    onDismiss?.()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.92)' }}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { if (e.key === 'Escape') e.stopPropagation() }}
    >
      <div className="bg-gray-900 border border-red-500 rounded-xl p-8 max-w-md w-full mx-4 text-center shadow-2xl">
        <div className="text-6xl mb-4">⚠️</div>
        {isAutoSubmitted ? (
          <>
            <h2 className="text-red-400 text-xl font-bold mb-3">Exam Auto-Submitted</h2>
            <p className="text-gray-300 text-sm leading-relaxed">
              Your exam has been automatically submitted due to repeated tab switching violations.
            </p>
            <p className="text-gray-500 text-xs mt-4">Redirecting to results in 5 seconds...</p>
          </>
        ) : (
          <>
            <h2 className="text-yellow-400 text-xl font-bold mb-2">
              Violation {violationCount} of {maxViolations}
            </h2>
            <p className="text-gray-300 text-sm leading-relaxed mb-6">{message}</p>
            <button
              onClick={handleDismiss}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
            >
              I Understand — Return to Exam
            </button>
          </>
        )}
      </div>
    </div>
  )
}
