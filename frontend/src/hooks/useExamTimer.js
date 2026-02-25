import { useState, useEffect } from 'react'

export function useExamTimer(endTime) {
  const [timeLeft, setTimeLeft] = useState(null)

  useEffect(() => {
    if (!endTime) return

    const calculate = () => {
      const end = new Date(endTime).getTime()
      const now = Date.now()
      const diff = Math.max(0, Math.floor((end - now) / 1000))
      return diff
    }

    setTimeLeft(calculate())

    const interval = setInterval(() => {
      const remaining = calculate()
      setTimeLeft(remaining)
      if (remaining <= 0) clearInterval(interval)
    }, 1000)

    return () => clearInterval(interval)
  }, [endTime])

  if (timeLeft === null) return { hours: 0, minutes: 0, seconds: 0, isExpired: false, totalSeconds: 0 }

  const hours = Math.floor(timeLeft / 3600)
  const minutes = Math.floor((timeLeft % 3600) / 60)
  const seconds = timeLeft % 60
  const isExpired = timeLeft <= 0

  return { hours, minutes, seconds, isExpired, totalSeconds: timeLeft }
}
