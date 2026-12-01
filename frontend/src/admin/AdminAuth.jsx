import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import React from 'react'
import { api, setToken, getToken } from '../lib/api.js'

const AdminAuthContext = createContext(null)

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  // Restore an existing session on load.
  useEffect(() => {
    if (!getToken()) {
      setReady(true)
      return
    }
    api('/auth/me', { auth: true })
      .then((me) => setUser(me))
      .catch(() => setToken(null))
      .finally(() => setReady(true))
  }, [])

  const login = useCallback(async (username, password) => {
    const { token, username: name } = await api('/auth/login', {
      method: 'POST',
      body: { username, password },
    })
    setToken(token)
    setUser({ username: name })
    return name
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, ready, login, logout }), [user, ready, login, logout])
  return React.createElement(AdminAuthContext.Provider, { value }, children)
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be used inside <AdminAuthProvider>')
  return ctx
}
