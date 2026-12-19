import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { io } from 'socket.io-client'
import { getStoredAuth } from '../services/api'

const SocketContext = createContext(null)

const PRODUCTION_BACKEND_URL = 'https://invigiai-backend.onrender.com'

const isLocalHost = hostname =>
  /^(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/i.test(
    hostname || ''
  )

const defaultBackendOrigin =
  typeof window !== 'undefined'
    ? isLocalHost(window.location.hostname)
      ? `${window.location.protocol}//${window.location.hostname}:5000`
      : PRODUCTION_BACKEND_URL
    : 'http://localhost:5000'

const configuredApiOrigin = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '').replace(/\/api$/, '')
const API_BASE_URL = configuredApiOrigin || defaultBackendOrigin
const SOCKET_BASE_URL = (import.meta.env.VITE_SOCKET_URL || '').trim().replace(/\/+$/, '') || API_BASE_URL

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [sessions, setSessions] = useState([])

  const fetchInitialData = useCallback(async () => {
    const auth = getStoredAuth()
    if (!auth?.token) {
      setAlerts([])
      setSessions([])
      return
    }

    try {
      const headers = { Authorization: `Bearer ${auth.token}` }
      const [alertsRes, sessionsRes] = await Promise.allSettled([
        fetch(`${API_BASE_URL}/api/alerts`, { headers }),
        fetch(`${API_BASE_URL}/api/sessions`, { headers })
      ])

      if (alertsRes.status === 'fulfilled' && alertsRes.value.ok) {
        const data = await alertsRes.value.json()
        if (Array.isArray(data)) {
          setAlerts(data)
        }
      }

      if (sessionsRes.status === 'fulfilled' && sessionsRes.value.ok) {
        const data = await sessionsRes.value.json()
        if (Array.isArray(data)) {
          setSessions(data)
        }
      }
    } catch (err) {
      console.warn('[SocketContext] Could not fetch initial state:', err.message)
    }
  }, [])

  useEffect(() => {
    const handleAuthSync = () => {
      if (!getStoredAuth()?.token) {
        setAlerts([])
        setSessions([])
      } else {
        fetchInitialData()
      }
    }

    window.addEventListener('storage', handleAuthSync)
    window.addEventListener('auth-changed', handleAuthSync)

    fetchInitialData()

    const client = io(SOCKET_BASE_URL, {
      autoConnect: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    })

    client.on('alert:new', alert => {
      if (!getStoredAuth()?.token) return
      setAlerts(current => {
        const exists = current.some(a => (a._id && a._id === alert._id) || (a.id && a.id === alert.id))
        if (exists) return current
        return [alert, ...current].slice(0, 50)
      })
    })

    client.on('alerts:cleared', () => {
      setAlerts([])
    })

    client.on('session:new', session => {
      if (!getStoredAuth()?.token) return
      setSessions(current => {
        const exists = current.some(s => (s._id && s._id === session._id) || (s.id && s.id === session.id))
        if (exists) return current
        return [session, ...current]
      })
    })

    client.on('session:updated', updatedSession => {
      if (!getStoredAuth()?.token) return
      setSessions(current =>
        current.map(s => {
          if ((s._id && s._id === updatedSession._id) || (s.id && s.id === updatedSession.id)) {
            return { ...s, ...updatedSession }
          }
          return s
        })
      )
    })

    client.on('session:deleted', ({ id }) => {
      if (!getStoredAuth()?.token) return
      setSessions(current => current.filter(s => s._id !== id && s.id !== id))
    })

    client.on('sessions:cleared', () => {
      setSessions([])
    })

    setSocket(client)

    return () => {
      window.removeEventListener('storage', handleAuthSync)
      window.removeEventListener('auth-changed', handleAuthSync)
      client.disconnect()
    }
  }, [fetchInitialData])

  const clearAllAlerts = useCallback(async () => {
    try {
      await fetch(`${API_BASE_URL}/api/alerts`, { method: 'DELETE' })
      setAlerts([])
    } catch (_) {
      setAlerts([])
    }
  }, [])

  const clearAllSessions = useCallback(async () => {
    try {
      await fetch(`${API_BASE_URL}/api/sessions`, { method: 'DELETE' })
      setSessions([])
    } catch (_) {
      setSessions([])
    }
  }, [])

  const value = useMemo(
    () => ({
      socket,
      alerts,
      setAlerts,
      sessions,
      setSessions,
      refreshData: fetchInitialData,
      clearAllAlerts,
      clearAllSessions
    }),
    [socket, alerts, sessions, fetchInitialData, clearAllAlerts, clearAllSessions]
  )

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}

export const useSocket = () => useContext(SocketContext)
