import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

// Shared by both layouts: a new screen starts at the top, and the top bar draws its
// hairline only once the page has been scrolled.
export function useShellScroll() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return scrolled
}
