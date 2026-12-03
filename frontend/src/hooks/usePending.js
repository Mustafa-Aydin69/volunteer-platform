import { useCallback, useRef, useState } from 'react'

// Wraps a button's action. While it runs, further calls are dropped: a ref, not state,
// because two clicks in the same frame both see the old state value.
// run resolves to { ok: true, data } or { ok: false, error }; it never throws.
export function usePending(action) {
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)

  const run = useCallback(
    async (...args) => {
      if (busy.current) return { ok: false, skipped: true }
      busy.current = true
      setPending(true)
      setError(null)
      try {
        const data = await action(...args)
        return { ok: true, data }
      } catch (err) {
        setError(err)
        return { ok: false, error: err }
      } finally {
        busy.current = false
        setPending(false)
      }
    },
    [action],
  )

  const clearError = useCallback(() => setError(null), [])
  return [run, pending, error, clearError]
}
