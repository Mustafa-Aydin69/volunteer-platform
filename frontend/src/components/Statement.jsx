import { useEffect, useRef, useState } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'
import { EXPO_OUT } from '../motion/easing.js'
import { formatHours } from '../utils/format.js'

// The counters run once per page load, not on every return to the home page.
let counted = false

export default function Statement({ stats }) {
  const ref = useRef(null)
  const inView = useInView(ref, { amount: 0.5 })
  const reduced = useReducedMotion()
  const [progress, setProgress] = useState(1)

  useEffect(() => {
    if (!inView || counted || reduced) return undefined
    const controls = animate(0, 1, {
      duration: 1.6,
      ease: EXPO_OUT,
      onUpdate: setProgress,
      onComplete: () => { counted = true },
    })
    return () => controls.stop()
  }, [inView, reduced])

  const whole = (value) => Math.round(value * progress).toLocaleString('tr-TR')
  // Hours move in half steps while counting, and land on the exact total.
  const hours = progress === 1 ? stats.totalApprovedHours : Math.round(stats.totalApprovedHours * progress * 2) / 2

  return (
    <p ref={ref}>
      Bugüne kadar <em className="num">{whole(stats.volunteerCount)}</em> gönüllü, <em className="num">{whole(stats.organizationCount)}</em> kuruluşla <em className="num">{formatHours(hours)}</em> saat çalıştı.
    </p>
  )
}
