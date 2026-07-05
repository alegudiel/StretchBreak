import React, { useEffect, useState, useCallback } from 'react'

const RADIUS = 88
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function App() {
  const [total, setTotal] = useState(90)
  const [remaining, setRemaining] = useState(90)
  const [routine, setRoutine] = useState(null)
  const [isPrimary, setIsPrimary] = useState(true)
  const [finished, setFinished] = useState(false)

  // Receive break data from the main process
  useEffect(() => {
    window.api.onBreakStart(({ seconds, routine, primary }) => {
      setTotal(seconds)
      setRemaining(seconds)
      setRoutine(routine)
      setIsPrimary(primary)
    })
  }, [])

  // Countdown
  useEffect(() => {
    if (remaining <= 0) {
      setFinished(true)
      const t = setTimeout(() => window.api.done(), 2500)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setRemaining((r) => r - 1), 1000)
    return () => clearTimeout(t)
  }, [remaining])

  // Esc always works as skip, the escape hatch is sacred
  const skip = useCallback(() => window.api.skip(), [])
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') skip() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [skip])

  const progress = remaining / total
  const mm = String(Math.floor(remaining / 60))
  const ss = String(remaining % 60).padStart(2, '0')

  // Secondary displays only dim the screen, no duplicated content
  if (!isPrimary) {
    return <div className="overlay secondary" />
  }

  return (
    <div className="overlay">
      {finished ? (
        <div className="done">
          <span className="done-emoji" role="img" aria-label="flexed biceps">💪</span>
          <h1>Nice one.</h1>
          <p>Back to it. Next break in a while.</p>
        </div>
      ) : (
        <>
          <p className="kicker">Time to stretch</p>

          <div className="ring-wrap" aria-label={`${mm}:${ss} remaining`}>
            <svg width="220" height="220" viewBox="0 0 220 220">
              <circle cx="110" cy="110" r={RADIUS} className="ring-bg" />
              <circle
                cx="110" cy="110" r={RADIUS}
                className="ring-fg"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              />
            </svg>
            <div className="ring-time">{mm}:{ss}</div>
          </div>

          {routine && (
            <div className="routine">
              <h2>{routine.title}</h2>
              <ol>
                {routine.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          )}

          <div className="actions">
            <button className="ghost" onClick={() => window.api.snooze()}>
              Snooze 5 min
            </button>
            <button className="ghost subtle" onClick={skip}>
              Skip (Esc)
            </button>
          </div>
        </>
      )}
    </div>
  )
}
