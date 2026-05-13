// src/hooks/useHealth.js
import { useState, useEffect, useCallback } from 'react'
import { apiHealth } from '../api/client.js'

export function useHealth(autoRefreshMs = 15000) {
  const [data,    setData]    = useState(null)
  const [status,  setStatus]  = useState('idle') // idle | ok | degraded | initializing | error
  const [loading, setLoading] = useState(false)

  const check = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiHealth()
      setData(res)
      setStatus(res.status)
    } catch {
      setStatus('error')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    check()
    const timer = setInterval(check, autoRefreshMs)
    return () => clearInterval(timer)
  }, [check, autoRefreshMs])

  return { data, status, loading, refresh: check }
}
