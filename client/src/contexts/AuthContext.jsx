import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '@/lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('token') || '')
  const [loading, setLoading] = useState(!!token)

  useEffect(() => {
    if (!token) return
    api.get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => {
        setUser(null)
        setToken('')
        localStorage.removeItem('token')
      })
      .finally(() => setLoading(false))
  }, [token])

  const login = async ({ email, password }) => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem('token', data.token)
    setToken(data.token)
    setUser(data.user)
  }

  const register = async ({ orgName, name, email, password }) => {
    const { data } = await api.post('/auth/register', { orgName, name, email, password })
    localStorage.setItem('token', data.token)
    setToken(data.token)
    setUser(data.user)
  }

  const registerApplicant = async ({ companyName, name, email, password }) => {
    const { data } = await api.post('/auth/register-applicant', { companyName, name, email, password })
    localStorage.setItem('token', data.token)
    setToken(data.token)
    setUser(data.user)
  }

  const logout = () => {
    localStorage.removeItem('token')
    setToken('')
    setUser(null)
  }

  const updateUser = (next) => {
    setUser((prev) => {
      if (!prev) return next
      return { ...prev, ...next }
    })
  }

  const value = useMemo(() => ({ user, token, loading, login, register, registerApplicant, logout, updateUser }), [user, token, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}