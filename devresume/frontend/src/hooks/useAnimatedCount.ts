import { useState, useEffect, useRef } from 'react'

export function useAnimatedCount(target: number, duration = 1000): number {
  const [count, setCount] = useState(0)
  const startTimeRef = useRef<number | null>(null)
  const reqRef = useRef<number | null>(null)

  useEffect(() => {
    // If target is 0 or negative, set immediately
    if (target <= 0) {
      setCount(0)
      return
    }

    // Check prefers-reduced-motion safely for jsdom / SSR
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(target)
      return
    }

    const start = 0
    startTimeRef.current = null

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp
      const elapsed = timestamp - startTimeRef.current
      const progress = Math.min(elapsed / duration, 1)

      // Ease out cubic: 1 - pow(1 - x, 3)
      const easeProgress = 1 - Math.pow(1 - progress, 3)
      const currentVal = Math.round(start + (target - start) * easeProgress)

      setCount(currentVal)

      if (progress < 1) {
        reqRef.current = requestAnimationFrame(animate)
      } else {
        setCount(target)
      }
    }

    reqRef.current = requestAnimationFrame(animate)

    return () => {
      if (reqRef.current) cancelAnimationFrame(reqRef.current)
    }
  }, [target, duration])

  return count
}
