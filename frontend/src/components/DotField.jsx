import { useEffect, useRef } from 'react'

// Drawing values follow the V3 prototype's hero field.
const DOT_RADIUS = 0.27 // of the smaller grid cell, so dots never fill their cells
const REACH = 3.2 // cursor influence radius, in cells
const GROW = 0.55
const PUSH = 0.28 // of a cell
const EASE_MS = 80 // time constant of the cursor follow; independent of the frame rate

// Seeded generator (mulberry32): the same dots stay filled across renders and visits.
function random(seed) {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pickFilled(total, count, seed) {
  const next = random(seed)
  const order = Array.from({ length: total }, (_, i) => ({ i, key: next() })).sort((a, b) => a.key - b.key)
  return new Set(order.slice(0, count).map((o) => o.i))
}

export default function DotField({ cols, rows, filled, seed = 7 }) {
  const ref = useRef(null)
  // Kept outside the effect so new data does not replay the entrance animation.
  const startedAt = useRef(0)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const theme = window.matchMedia('(prefers-color-scheme: dark)')
    const on = pickFilled(cols * rows, filled, seed)
    // `target` is where the cursor is; `x`, `y` and `force` ease towards it frame by frame.
    const pointer = { x: 0, y: 0, force: 0, target: null }
    let width = 0
    let height = 0
    let fill = ''
    let empty = ''
    let frame = 0
    let last = 0
    startedAt.current ||= performance.now()

    const follow = (time) => {
      const { target } = pointer
      const step = still ? 1 : 1 - Math.exp(-Math.max(0, time - last) / EASE_MS)
      last = time
      if (target) {
        // On entry jump to the cursor, otherwise the effect would sweep in from its last spot.
        const snap = pointer.force < 0.01 ? 1 : step
        pointer.x += (target.x - pointer.x) * snap
        pointer.y += (target.y - pointer.y) * snap
      }
      pointer.force += ((target ? 1 : 0) - pointer.force) * step
    }

    const draw = (time) => {
      if (!width) return
      follow(time)
      const cellX = width / cols
      const cellY = height / rows
      const base = Math.min(cellX, cellY) * DOT_RADIUS
      const elapsed = time - startedAt.current
      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < cols * rows; i++) {
        const col = i % cols
        const row = Math.floor(i / cols)
        const x = (col + 0.5) * cellX
        const y = (row + 0.5) * cellY
        const linear = still ? 1 : Math.max(0, Math.min(1, (elapsed - col * 38 - row * 22) / 420))
        const appear = 1 - (1 - linear) ** 3
        const wave = still ? 0.5 : Math.sin(col * 0.55 + row * 0.25 - time * 0.0016) * 0.5 + 0.5
        const dx = x - pointer.x
        const dy = y - pointer.y
        const distance = Math.hypot(dx, dy) || 1
        const near = Math.max(0, 1 - distance / (cellX * REACH)) * pointer.force
        const radius = base * (0.82 + wave * 0.28) * (1 + near * GROW) * appear
        if (radius <= 0.2) continue

        ctx.beginPath()
        ctx.arc(x + (dx / distance) * near * cellX * PUSH, y + (dy / distance) * near * cellY * PUSH, radius, 0, Math.PI * 2)
        if (on.has(i)) {
          ctx.fillStyle = fill
          ctx.fill()
        } else {
          ctx.lineWidth = 1.5
          ctx.strokeStyle = empty
          ctx.stroke()
        }
      }
    }

    const readColors = () => {
      const style = getComputedStyle(canvas)
      fill = style.getPropertyValue('--lime').trim()
      empty = style.getPropertyValue('--field-empty').trim()
      draw(performance.now())
    }

    const resize = () => {
      const box = canvas.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = box.width
      height = box.height
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw(performance.now())
    }

    const move = (event) => {
      const box = canvas.getBoundingClientRect()
      pointer.target = { x: event.clientX - box.left, y: event.clientY - box.top }
      if (still) draw(performance.now())
    }
    const leave = () => {
      pointer.target = null
      if (still) draw(performance.now())
    }

    const loop = (time) => {
      draw(time)
      frame = requestAnimationFrame(loop)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', leave)
    canvas.addEventListener('pointercancel', leave)
    theme.addEventListener('change', readColors)
    readColors()
    resize()
    if (!still) frame = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('pointercancel', leave)
      theme.removeEventListener('change', readColors)
    }
  }, [cols, rows, filled, seed])

  return <canvas ref={ref} className="dot-field" style={{ aspectRatio: `${cols} / ${rows * 1.2}` }} aria-hidden="true" />
}
