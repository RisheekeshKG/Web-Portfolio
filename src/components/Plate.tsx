import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import { useIsDark } from '@/hooks/useIsDark'
import { randomGlyph } from '@/lib/cipher'
import { CELL_H, CELL_W, Grid, scenes, seedOf, seeded, type Frame, type PlateId } from '@/lib/plates'

/** Plates step at a terminal's pace rather than gliding at the display's. */
const FRAME_MS = 1000 / 30
/** How long a plate shows static while it tunes in to a new scene. */
const TUNE_MS = 520
/** With reduced motion, the one frame shown is the scene at this moment. */
const POSTER_S = 5.2
const POINTER_RADIUS = 34

/**
 * The canvas a scene from src/lib/plates.ts plays on. It tunes in through
 * static when it first scrolls into view and whenever its scene changes, only
 * runs while on screen, and, like the hero, takes noise back in under the
 * pointer.
 *
 * Decorative: the work it illustrates is always described in text beside it.
 */
export function Plate({ scene, className = '' }: { scene: PlateId; className?: string }) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const reducedMotion = useReducedMotion()
  const isDark = useIsDark()
  const sceneRef = useRef(scene)
  const api = useRef<{ setScene: (id: PlateId) => void; repaint: () => void } | null>(null)

  useEffect(() => {
    sceneRef.current = scene
    api.current?.setScene(scene)
  }, [scene])

  useEffect(() => {
    api.current?.repaint()
  }, [isDark])

  useEffect(() => {
    const wrap = host.current
    const node = canvas.current
    if (!wrap || !node) return
    const ctx = node.getContext('2d')!

    let grid: Grid | null = null
    let frame: Frame | null = null
    let disturb = new Float32Array(0)
    let started = 0
    let tuned = -Infinity
    let lastFrame = 0
    let lastTick = 0
    let raf = 0
    let visible = false
    let width = 0
    let height = 0
    let ox = 0
    let oy = 0
    let cancelled = false

    function build(now: number) {
      if (!width || !height) return
      const cols = Math.max(12, Math.floor(width / CELL_W))
      const rows = Math.max(8, Math.floor(height / CELL_H))
      ox = Math.floor((width - cols * CELL_W) / 2)
      oy = Math.floor((height - rows * CELL_H) / 2)
      grid = new Grid(cols, rows)
      disturb = new Float32Array(cols * rows)
      const next = scenes[sceneRef.current](grid, seeded(seedOf(sceneRef.current)))
      frame = next
      started = now
      tuned = now
      const poster = () => {
        for (let s = 0; s <= POSTER_S; s += 1 / 30) next(s)
      }
      if (reducedMotion) poster()
      else next(0)
      // A scene drawn from an image cannot show a still frame until the image
      // is in; paint it again once it is.
      next.ready?.then(() => {
        if (frame !== next || !reducedMotion) return
        poster()
        render(performance.now())
      })
    }

    function layout() {
      const w = Math.floor(wrap!.clientWidth)
      const h = Math.floor(wrap!.clientHeight)
      if (!w || !h || (w === width && h === height)) return
      width = w
      height = h
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      node!.width = w * dpr
      node!.height = h * dpr
      node!.style.width = `${w}px`
      node!.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      build(performance.now())
    }

    function render(now: number) {
      if (!grid) return
      const { cols, ch, a, inv } = grid
      const style = getComputedStyle(document.documentElement)
      const ink = style.getPropertyValue('--ink').trim()
      const ground = style.getPropertyValue('--ground').trim()
      const tune = reducedMotion ? 0 : Math.max(0, 1 - (now - tuned) / TUNE_MS)

      ctx.clearRect(0, 0, width, height)
      ctx.font = `11px "Departure Mono", monospace`
      ctx.textBaseline = 'top'
      const x = (i: number) => ox + (i % cols) * CELL_W
      const y = (i: number) => oy + Math.floor(i / cols) * CELL_H

      // Knocked-out cells: ink blocks first, their characters last.
      ctx.fillStyle = ink
      for (let i = 0; i < ch.length; i++) {
        if (!inv[i] || Math.random() < tune) continue
        ctx.globalAlpha = a[i]
        ctx.fillRect(x(i), y(i), CELL_W, CELL_H)
      }

      for (let i = 0; i < ch.length; i++) {
        const noisy = tune > 0 && Math.random() < tune * 0.9
        const shaken = disturb[i] > 0.02 && Math.random() < disturb[i]
        if (noisy || shaken) {
          ctx.globalAlpha = 0.25 + Math.random() * 0.4 * Math.max(tune, disturb[i])
          ctx.fillText(randomGlyph(), x(i), y(i) + 1)
          continue
        }
        if (!ch[i] || inv[i] || tune >= 1) continue
        ctx.globalAlpha = a[i]
        // Block elements are filled to the cell edge, so solid shapes join
        // into one surface instead of showing the font's line gaps.
        if (ch[i] === '█') ctx.fillRect(x(i), y(i), CELL_W, CELL_H)
        else if (ch[i] === '▄') ctx.fillRect(x(i), y(i) + CELL_H / 2, CELL_W, CELL_H / 2)
        else if (ch[i] === '▀') ctx.fillRect(x(i), y(i), CELL_W, CELL_H / 2)
        else if (ch[i] === '▌') ctx.fillRect(x(i), y(i), Math.ceil(CELL_W / 2), CELL_H)
        else if (ch[i] === '▐') ctx.fillRect(x(i) + Math.floor(CELL_W / 2), y(i), Math.ceil(CELL_W / 2), CELL_H)
        else if (ch[i] === '│') ctx.fillRect(x(i) + 3, y(i), 1, CELL_H)
        else ctx.fillText(ch[i], x(i), y(i) + 1)
      }

      ctx.fillStyle = ground
      for (let i = 0; i < ch.length; i++) {
        if (!inv[i] || !ch[i] || Math.random() < tune) continue
        ctx.globalAlpha = 1
        ctx.fillText(ch[i], x(i), y(i) + 1)
      }
      ctx.globalAlpha = 1
    }

    function tick(now: number) {
      raf = 0
      if (!visible || !frame) return
      const dt = lastTick ? now - lastTick : 16
      lastTick = now
      const decay = Math.exp(-dt / 300)
      for (let i = 0; i < disturb.length; i++) disturb[i] = disturb[i] > 0.01 ? disturb[i] * decay : 0

      if (now - lastFrame >= FRAME_MS) {
        lastFrame = now
        frame((now - started) / 1000)
        render(now)
      }
      raf = requestAnimationFrame(tick)
    }

    function kick() {
      if (!raf && visible && !reducedMotion) {
        lastTick = 0
        raf = requestAnimationFrame(tick)
      }
    }

    function onPointerMove(event: PointerEvent) {
      if (!grid) return
      const rect = node!.getBoundingClientRect()
      const px = event.clientX - rect.left - ox
      const py = event.clientY - rect.top - oy
      const { cols, rows } = grid
      const reach = POINTER_RADIUS * 2
      const c0 = Math.max(0, Math.floor((px - reach) / CELL_W))
      const c1 = Math.min(cols - 1, Math.ceil((px + reach) / CELL_W))
      const r0 = Math.max(0, Math.floor((py - reach) / CELL_H))
      const r1 = Math.min(rows - 1, Math.ceil((py + reach) / CELL_H))
      for (let row = r0; row <= r1; row++) {
        for (let col = c0; col <= c1; col++) {
          const dx = (col + 0.5) * CELL_W - px
          const dy = (row + 0.5) * CELL_H - py
          const k = Math.exp(-(dx * dx + dy * dy) / (2 * POINTER_RADIUS ** 2)) * 0.9
          const i = row * cols + col
          if (k > disturb[i]) disturb[i] = k
        }
      }
    }

    api.current = {
      setScene() {
        const now = performance.now()
        build(now)
        if (reducedMotion) render(now)
        else kick()
      },
      repaint() {
        if (!raf) render(performance.now())
      },
    }

    const resize = new ResizeObserver(() => {
      layout()
      if (!raf) render(performance.now())
    })

    const seen = new IntersectionObserver(([entry]) => {
      const was = visible
      visible = entry.isIntersecting
      // Tune in each time it comes back into view, not only the first time.
      if (visible && !was) tuned = performance.now()
      kick()
    })

    function onVisibility() {
      if (document.hidden) {
        cancelAnimationFrame(raf)
        raf = 0
      } else kick()
    }

    document.fonts
      .load('11px "Departure Mono"')
      .catch(() => {})
      .then(() => {
        if (cancelled) return
        layout()
        render(performance.now())
        resize.observe(wrap)
        seen.observe(node)
        if (!reducedMotion) node.addEventListener('pointermove', onPointerMove)
        document.addEventListener('visibilitychange', onVisibility)
      })

    return () => {
      cancelled = true
      api.current = null
      cancelAnimationFrame(raf)
      resize.disconnect()
      seen.disconnect()
      node.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [reducedMotion])

  return (
    <div ref={host} className={`relative overflow-hidden ${className}`}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 block touch-pan-y" />
    </div>
  )
}
