import { useEffect, useRef, useCallback } from 'react'

const IDLE_EVENTS = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click']

/**
 * Calls onIdle after `timeoutMs` of no user activity (mouse, keyboard, touch, scroll).
 * Resets the timer on any of the tracked events. Cleans up on unmount.
 */
export function useIdleTimeout(timeoutMs: number, onIdle: () => void, enabled: boolean): void {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onIdleRef = useRef(onIdle)
  onIdleRef.current = onIdle

  const resetTimer = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    if (!enabled) return
    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null
      onIdleRef.current()
    }, timeoutMs)
  }, [timeoutMs, enabled])

  useEffect(() => {
    if (!enabled) return
    resetTimer()
    const handleActivity = () => resetTimer()
    IDLE_EVENTS.forEach((ev) => window.addEventListener(ev, handleActivity))
    return () => {
      IDLE_EVENTS.forEach((ev) => window.removeEventListener(ev, handleActivity))
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
    }
  }, [enabled, resetTimer])
}
