import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'

export function CursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [enabled] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    if (!enabled) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Two followers: main glow tracks fairly tightly, outer haze lags more.
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    const posSlow = { x: pos.x, y: pos.y }
    const xTo = gsap.quickTo(pos, 'x', { duration: 0.45, ease: 'power3.out' })
    const yTo = gsap.quickTo(pos, 'y', { duration: 0.45, ease: 'power3.out' })
    const xSlowTo = gsap.quickTo(posSlow, 'x', {
      duration: 0.9,
      ease: 'power3.out',
    })
    const ySlowTo = gsap.quickTo(posSlow, 'y', {
      duration: 0.9,
      ease: 'power3.out',
    })

    let prev = { x: pos.x, y: pos.y }
    let speed = 0
    let lastMove = 0
    let hasMoved = false
    let frame = 0
    let dark = true
    let themeKey = ''

    function readTheme() {
      const meta = document
        .querySelector('meta[name="color-scheme"]')
        ?.getAttribute('content')
      const key = meta ?? ''
      if (key === themeKey && frame > 0) return
      themeKey = key
      dark =
        key === 'dark' ||
        (key !== 'light' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches)
    }

    function resize() {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1)
      canvas!.width = Math.max(1, Math.round(window.innerWidth * dpr))
      canvas!.height = Math.max(1, Math.round(window.innerHeight * dpr))
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      readTheme()
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
      xTo(event.clientX)
      yTo(event.clientY)
      xSlowTo(event.clientX)
      ySlowTo(event.clientY)
      lastMove = performance.now()
      hasMoved = true
    }

    function blob(x: number, y: number, radius: number, alpha: number) {
      if (alpha <= 0.004 || radius <= 0) return
      const grad = ctx!.createRadialGradient(x, y, 0, x, y, radius)
      grad.addColorStop(
        0,
        dark
          ? `rgba(244, 217, 149, ${alpha.toFixed(3)})`
          : `rgba(190, 138, 54, ${alpha.toFixed(3)})`,
      )
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx!.fillStyle = grad
      ctx!.beginPath()
      ctx!.arc(x, y, radius, 0, Math.PI * 2)
      ctx!.fill()
    }

    function onTick(_time: number, deltaMs: number) {
      frame += 1
      if (frame % 90 === 0) readTheme()
      const dt = Math.min(0.05, deltaMs / 1000)
      const now = performance.now()

      const moved = Math.hypot(pos.x - prev.x, pos.y - prev.y)
      speed = speed * 0.85 + (moved / Math.max(dt, 0.001)) * 0.15
      prev = { x: pos.x, y: pos.y }

      const idleFactor = !hasMoved
        ? 0
        : 0.55 +
          0.45 * Math.max(0, 1 - (now - lastMove) / 700)
      ctx!.clearRect(0, 0, window.innerWidth, window.innerHeight)
      if (idleFactor <= 0) return

      const medDist = Math.hypot(
        pos.x - window.innerWidth / 2,
        pos.y - window.innerHeight * 0.4,
      )
      const boost = 1 + Math.max(0, 1 - medDist / 320) * 0.9
      const intensity =
        Math.min(1.1, 0.85 + speed / 1500) *
        idleFactor *
        (dark ? 1 : 0.5) *
        boost

      ctx!.globalCompositeOperation = dark ? 'lighter' : 'source-over'
      blob(posSlow.x, posSlow.y, 230, 0.09 * intensity)
      blob(pos.x, pos.y, 150, 0.18 * intensity)
      blob(pos.x, pos.y, 72, 0.14 * intensity)
      ctx!.globalCompositeOperation = 'source-over'
    }

    resize()
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('resize', resize)
    gsap.ticker.add(onTick)

    return () => {
      gsap.ticker.remove(onTick)
      gsap.killTweensOf(pos)
      gsap.killTweensOf(posSlow)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', resize)
    }
  }, [enabled])

  if (!enabled) return null
  return <canvas ref={canvasRef} className="cursor-trail" aria-hidden="true" />
}
