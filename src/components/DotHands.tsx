import { useEffect, useRef } from 'react'

const SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261030_025250_100df7b8-31fd-4614-aa4a-c1b7d5b6b273.png&w=1600&q=85'

const SRC = {
  LA: [0, 0.06, 0.47, 0.4],
  RA: [0.53, 0.06, 0.47, 0.4],
  LB: [0, 0.55, 0.47, 0.4],
  RB: [0.53, 0.55, 0.47, 0.4],
} as const

const LOOP = 20
const LEVELS = [0, 0.26, 0.52, 0.78, 1]

function hash(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x))
}

function smooth(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function mixAt(t: number, on: number, off: number, dur: number): number {
  return smooth(on, on + dur, t) * (1 - smooth(off, off + dur, t))
}

export function DotHands() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const fieldA = document.createElement('canvas')
    const fieldB = document.createElement('canvas')
    const fieldCtxA = fieldA.getContext('2d', { willReadFrequently: true })
    const fieldCtxB = fieldB.getContext('2d', { willReadFrequently: true })
    if (!fieldCtxA || !fieldCtxB) return
    const fA = fieldCtxA
    const fB = fieldCtxB

    let cancelled = false
    let raf = 0
    let tiles: HTMLCanvasElement[] | null = null
    let W = 0
    let H = 0
    let cols = 0
    let rows = 0
    let step = 7
    let rowStep = 14
    let ink = '#142b4a'
    let frame = 0
    const start = performance.now()
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    function readInk() {
      const value = getComputedStyle(document.documentElement)
        .getPropertyValue('--ink')
        .trim()
      if (value) ink = value
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      W = rect.width
      H = rect.height
      if (W === 0 || H === 0) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas!.width = Math.max(1, Math.round(W * dpr))
      canvas!.height = Math.max(1, Math.round(H * dpr))
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      step = Math.max(4, W / 260)
      rowStep = step * 1.75
      cols = Math.ceil(W / step)
      rows = Math.ceil(H / rowStep)
      fieldA.width = cols
      fieldA.height = rows
      fieldB.width = cols
      fieldB.height = rows
      readInk()
    }

    function makeTile(
      img: HTMLImageElement,
      rect: readonly [number, number, number, number],
    ): HTMLCanvasElement {
      const tile = document.createElement('canvas')
      const tileW = 420
      const srcW = rect[2] * img.naturalWidth
      const srcH = rect[3] * img.naturalHeight
      tile.width = tileW
      tile.height = Math.max(1, Math.round((tileW * srcH) / srcW))
      const tileCtx = tile.getContext('2d')!
      tileCtx.imageSmoothingEnabled = true
      tileCtx.imageSmoothingQuality = 'high'
      tileCtx.drawImage(
        img,
        rect[0] * img.naturalWidth,
        rect[1] * img.naturalHeight,
        srcW,
        srcH,
        0,
        0,
        tile.width,
        tile.height,
      )
      return tile
    }

    function handTransform(side: 'left' | 'right', t: number) {
      const portrait = H > W
      const a = (2 * Math.PI * t) / LOOP
      const ph = side === 'left' ? 0 : Math.PI
      const hw = W * (portrait ? 0.6 : 0.46)
      const hh = hw * ((0.4 * 1520) / (0.47 * 2688))
      const cy = H * (portrait ? 0.64 : 0.53)
      const reach = (0.035 * Math.sin(a + ph) + 0.012 * Math.sin(2 * a + 1.3 + ph)) * W
      const scale = 1 + 0.07 * Math.sin(a + 0.9 + ph)
      const rot = (side === 'left' ? 1 : -1) * 0.045 * Math.sin(a + 2.1 + ph)
      const x =
        side === 'left' ? reach - W * 0.045 : W - hw + W * 0.045 - reach
      return { hw, hh, cy, x, scale, rot, pivotX: side === 'left' ? x : x + hw }
    }

    function drawPose(
      fieldCtx: CanvasRenderingContext2D,
      leftTile: HTMLCanvasElement,
      rightTile: HTMLCanvasElement,
      t: number,
    ) {
      fieldCtx.setTransform(1, 0, 0, 1, 0, 0)
      fieldCtx.fillStyle = '#ffffff'
      fieldCtx.fillRect(0, 0, cols, rows)
      fieldCtx.setTransform(cols / W, 0, 0, rows / H, 0, 0)
      for (const side of ['left', 'right'] as const) {
        const tr = handTransform(side, t)
        const tile = side === 'left' ? leftTile : rightTile
        fieldCtx.save()
        fieldCtx.translate(tr.pivotX, tr.cy)
        fieldCtx.rotate(tr.rot)
        fieldCtx.scale(tr.scale, tr.scale)
        fieldCtx.translate(-tr.pivotX, -tr.cy)
        fieldCtx.drawImage(tile, tr.x, tr.cy - tr.hh / 2, tr.hw, tr.hh)
        fieldCtx.restore()
      }
    }

    function render(rawT: number) {
      if (!tiles || W === 0 || H === 0) return
      const t = ((rawT % LOOP) + LOOP) % LOOP
      frame += 1
      if (frame % 60 === 0) readInk()

      drawPose(fA, tiles[0], tiles[1], t)
      drawPose(fB, tiles[2], tiles[3], t)
      const dataA = fA.getImageData(0, 0, cols, rows).data
      const dataB = fB.getImageData(0, 0, cols, rows).data

      const dpr = Math.min(2, window.devicePixelRatio || 1)
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx!.clearRect(0, 0, W, H)
      ctx!.fillStyle = ink

      const portrait = H > W
      const R = step * 0.46
      const tick = Math.floor(t * 7)
      const mL = mixAt(t, 6.2, 14.6, 1.6)
      const mR = mixAt(t, 2.4, 10.4, 1.6)

      ctx!.beginPath()
      for (let j = 0; j < rows; j += 1) {
        let shift = 0
        if (hash(j, tick) > 0.965) {
          shift = Math.round((hash(tick, j) - 0.5) * 8)
        }
        for (let i = 0; i < cols; i += 1) {
          const m = i < cols / 2 ? mL : mR
          const srcI = Math.min(cols - 1, Math.max(0, i - shift))
          const idx = (j * cols + srcI) * 4
          const seed = 0.55 * hash(i, j) + 0.45 * hash(j * 3.1, 7.7)
          const lum = (seed < m ? dataB[idx] : dataA[idx]) / 255
          let v = clamp01((1 - lum - 0.1) / 0.34)
          v *= 0.86 + 0.14 * Math.sin(t * 3.2 + seed * 40)
          const cx = Math.abs((i + 0.5) / cols - 0.5)
          v *= smooth(0.035, 0.11, cx)
          const ex = cx / (portrait ? 0.44 : 0.2)
          const ey = ((j + 0.5) * rowStep) / H - (portrait ? 0.33 : 0.385)
          v *= smooth(0.85, 1.25, Math.hypot(ex, ey / 0.085))
          if (m > 0.001 && m < 0.999) {
            const d = Math.abs(seed - m)
            if (d < 0.12) {
              v *= d / 0.12
              if (hash(i + tick, j) <= 0.4) v *= 0.3
            }
          }
          let level = 0
          for (const candidate of LEVELS) {
            if (v >= candidate - 0.13) level = candidate
          }
          if (level === 0) continue
          const r = level === 0.26 ? R * 0.38 : R * level
          ctx!.moveTo((i + 0.5) * step + r, (j + 0.5) * rowStep)
          ctx!.arc((i + 0.5) * step, (j + 0.5) * rowStep, r, 0, Math.PI * 2)
        }
      }
      ctx!.fill()
    }

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (cancelled) return
      tiles = [
        makeTile(img, SRC.LA),
        makeTile(img, SRC.RA),
        makeTile(img, SRC.LB),
        makeTile(img, SRC.RB),
      ]
      if (reducedMotion) {
        render(4)
      } else {
        const loop = (now: number) => {
          if (cancelled) return
          render((now - start) / 1000)
          raf = requestAnimationFrame(loop)
        }
        raf = requestAnimationFrame(loop)
      }
    }
    img.onerror = () => {
      tiles = null
    }
    img.src = SHEET_URL

    resize()
    const resizeObserver = new ResizeObserver(() => {
      resize()
      if (reducedMotion) render(4)
    })
    resizeObserver.observe(canvas)

    const win = window as unknown as {
      __render?: (t: number) => void
    }
    win.__render = (t: number) => render(t)

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      delete win.__render
    }
  }, [])

  return <canvas ref={canvasRef} className="dot-hands-canvas" aria-hidden="true" />
}
