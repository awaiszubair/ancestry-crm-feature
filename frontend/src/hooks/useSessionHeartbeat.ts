import { useEffect, useRef } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

const IDLE_EVENTS = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click']
const HEARTBEAT_INTERVAL = 5 * 60 * 1000 // 5 minutes

/**
 * Sends a lightweight GET to /api/auth/check/ every 5 minutes while the user
 * is active, keeping the Django session alive. Stops pinging when there is no
 * user activity, so the session will still expire after 30 min of true idleness.
 */
export function useSessionHeartbeat(enabled: boolean): void {
  const lastActivityRef = useRef(Date.now())
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!enabled) return

    const markActive = () => {
      lastActivityRef.current = Date.now()
    }

    IDLE_EVENTS.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }))

    intervalRef.current = setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current
      // Only ping if user was active in the last 10 minutes
      if (idleMs < 10 * 60 * 1000) {
        axios.get(`${API_URL}/auth/check/`, { withCredentials: true }).catch(() => {})
      }
    }, HEARTBEAT_INTERVAL)

    return () => {
      IDLE_EVENTS.forEach((ev) => window.removeEventListener(ev, markActive))
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [enabled])
}
