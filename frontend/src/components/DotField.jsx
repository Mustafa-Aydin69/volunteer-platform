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

// The empty dot closest to the middle: the one "Bir nokta da sen ol" fills.
function centerEmpty(cols, rows, taken) {
  const distance = (i) => Math.abs((i % cols) - cols / 2) + Math.abs(Math.floor(i / cols) - rows / 2)
  const empty = Array.from({ length: cols * rows }, (_, i) => i).filter((i) => !taken.has(i))
  return empty.sort((a, b) => distance(a) - distance(b))[0]
}

export default function DotField({ cols, rows, filled, seed = 7, joinedAt = 0, onClick, aspect = cols / (rows * 1.2) }) {
  const ref = useRef(null)
  // Kept outside the effect so new data does not replay the entrance animation.
  const startedAt = useRef(0)
  // `target` is where the cursor is; `x`, `y` and `force` ease towards it frame by frame.
  const pointerRef = useRef({ x: 0, y: 0, force: 0, target: null })

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const theme = window.matchMedia('(prefers-color-scheme: dark)')
    const on = pickFilled(cols * rows, filled, seed)
    const pointer = pointerRef.current
    const joined = joinedAt ? centerEmpty(cols, rows, on) : undefined
    if (joined !== undefined) on.add(joined)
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
        const popped = i === joined && !still ? Math.min(1, (time - joinedAt) / 600) : 1
        const radius = base * (0.82 + wave * 0.28) * (1 + near * GROW) * (1 + Math.sin(popped * Math.PI) * 0.9) * appear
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

      // A ring spreads once from the dot that was just joined.
      const spread = (time - joinedAt) / 900
      if (joined !== undefined && !still && spread < 1) {
        ctx.beginPath()
        ctx.arc(((joined % cols) + 0.5) * cellX, (Math.floor(joined / cols) + 0.5) * cellY, base + spread * cellX * 3, 0, Math.PI * 2)
        ctx.globalAlpha = Math.max(0, 1 - spread)
        ctx.lineWidth = 2
        ctx.strokeStyle = fill
        ctx.stroke()
        ctx.globalAlpha = 1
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
  }, [cols, rows, filled, seed, joinedAt])

  return (
    <canvas
      ref={ref} className="dot-field" style={{ aspectRatio: aspect, cursor: onClick ? 'pointer' : undefined }}
      onClick={onClick} aria-hidden="true"
    />
  )
}
