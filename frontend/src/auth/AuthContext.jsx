import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as authApi from '../api/auth.js'
import { getToken, onUnauthorized, setToken } from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  // Only wait for /me when there is a token to check; otherwise the visitor is a guest at once.
  const [loading, setLoading] = useState(() => Boolean(getToken()))
  const [bootError, setBootError] = useState(null)
  // A ref, not state: several requests can fail with 401 in the same tick, and only the first
  // one should redirect. State would still show the old user to the second handler.
  const userRef = useRef(null)

  const applyUser = useCallback((next) => {
    userRef.current = next
    setUser(next)
  }, [])

  useEffect(() => {
    onUnauthorized(() => {
      setToken(null)
      if (!userRef.current) return
      applyUser(null)
      navigate('/login', { replace: true, state: { expired: true } })
    })
    return () => onUnauthorized(null)
  }, [navigate, applyUser])

  const loadMe = useCallback(() => {
    if (!getToken()) {
      setLoading(false)
      return
    }
    setLoading(true)
    setBootError(null)
    authApi
      .me()
      .then(applyUser)
      .catch((error) => {
        // Network trouble keeps the token so a retry can still restore the session.
        if (error.status === 0) setBootError(error)
        else setToken(null)
      })
      .finally(() => setLoading(false))
  }, [applyUser])

  useEffect(loadMe, [loadMe])

  const login = useCallback(async (email, password) => {
    const result = await authApi.login(email, password)
    setToken(result.token)
    applyUser(result.user)
    return result.user
  }, [applyUser])

  const register = useCallback(async (data) => {
    const result = await authApi.register(data)
    setToken(result.token)
    applyUser(result.user)
    return result.user
  }, [applyUser])

  const updateProfile = useCallback(async (data) => {
    applyUser(await authApi.updateProfile(data))
  }, [applyUser])

  // The backend invalidates all older tokens, so the new one has to replace ours at once.
  const changePassword = useCallback(async (data) => {
    const result = await authApi.changePassword(data)
    setToken(result.token)
    applyUser(result.user)
  }, [applyUser])

  // Drops the session without navigating; used after a password reset, which voids it anyway.
  const endSession = useCallback(() => {
    setToken(null)
    applyUser(null)
  }, [applyUser])

  const logout = useCallback(() => {
    setToken(null)
    applyUser(null)
    navigate('/', { replace: true })
  }, [applyUser, navigate])

  const value = useMemo(
    () => ({ user, loading, bootError, retry: loadMe, login, register, logout, updateProfile, changePassword, endSession }),
    [user, loading, bootError, loadMe, login, register, logout, updateProfile, changePassword, endSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
