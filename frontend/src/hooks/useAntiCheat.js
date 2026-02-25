import { useState, useEffect, useRef, useCallback } from 'react'
import { logViolation } from '../api/sessions'

export function useAntiCheat({ sessionId, onViolation, onAutoSubmit, isActive }) {
  const [violationCount, setViolationCount] = useState(0)
  const countRef = useRef(0)
  const cooldownRef = useRef(false)

  const enterFullscreen = useCallback(() => {
    const el = document.documentElement
    if (el.requestFullscreen) return el.requestFullscreen()
    if (el.webkitRequestFullscreen) return el.webkitRequestFullscreen()
    return Promise.resolve()
  }, [])

  const handleViolation = useCallback(async (reason) => {
    if (!isActive || cooldownRef.current) return
    cooldownRef.current = true
    setTimeout(() => { cooldownRef.current = false }, 2000)

    const newCount = countRef.current + 1
    countRef.current = newCount
    setViolationCount(newCount)

    try {
      await logViolation(sessionId, {
        reason,
        count: newCount,
        timestamp: new Date().toISOString()
      })
    } catch (e) {
      // ignore logging errors
    }

    if (newCount >= 3) {
      onAutoSubmit?.()
    } else {
      const msg = newCount === 1
        ? '⚠️ Warning 1/3: Switching tabs is not allowed. Your activity is being recorded.'
        : '⚠️ Final Warning 2/3: One more violation will auto-submit your exam.'
      onViolation?.(newCount, msg)
    }
  }, [isActive, sessionId, onViolation, onAutoSubmit])

  useEffect(() => {
    if (!isActive) return

    const onVisibilityChange = () => {
      if (document.hidden) handleViolation('tab_switch')
    }
    const onBlur = () => handleViolation('window_blur')
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) handleViolation('fullscreen_exit')
    }
    const blockContextMenu = (e) => e.preventDefault()
    const blockShortcuts = (e) => {
      const blocked =
        (e.ctrlKey && ['t', 'w', 'n', 'u'].includes(e.key.toLowerCase())) ||
        (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(e.key.toLowerCase())) ||
        e.key === 'F12'
      if (blocked) e.preventDefault()
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('blur', onBlur)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    document.addEventListener('contextmenu', blockContextMenu)
    document.addEventListener('keydown', blockShortcuts)

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.removeEventListener('contextmenu', blockContextMenu)
      document.removeEventListener('keydown', blockShortcuts)
    }
  }, [isActive, handleViolation])

  return { violationCount, enterFullscreen }
}
