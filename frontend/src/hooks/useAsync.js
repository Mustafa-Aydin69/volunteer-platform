import { useCallback, useEffect, useState } from 'react'

// Loads data for a page. deps work like useEffect's: when they change (a new filter, say),
// fn runs again. A slower earlier request that answers late is ignored, so the screen never
// shows results for a filter the user already left.
export function useAsync(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    // Keep the old data while reloading so lists do not flash empty after every action.
    setState((prev) => ({ ...prev, loading: true, error: null }))
    fn().then(
      (data) => active && setState({ data, error: null, loading: false }),
      (error) => active && setState({ data: null, error, loading: false }),
    )
    return () => {
      active = false
    }
    // fn is recreated on every render; deps are the caller's real inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { ...state, reload }
}
