import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import { useIsDark } from '@/hooks/useIsDark'
import { encipher, randomGlyph } from '@/lib/cipher'

/**
 * The hero: the first screen drawn as a field of characters and sampled the
 * way a diffusion model samples an image. It starts as pure noise at t = 1000
 * and is denoised step by step to t = 0, where the name locks into place along
 * the bottom and everything above it falls quiet. Moving the pointer anywhere
 * over it puts noise back in around the pointer, and the field denoises again
 * once it moves on.
 *
 * Three things are hidden in it:
 * - the letters are solid cells with the tagline knocked out of them,
 *   enciphered under the page's key;
 * - a faint sampling lattice runs behind them;
 * - a line of dim text sits on the bottom row.
 */

/**
 * The name, line by line. A phone is too narrow for RISHEEKESH to be more
 * than a thin strip, so there it breaks at the syllable and stacks, which
 * makes every letter about three times taller.
 */
const LINES = ['RISHEEKESH', 'KG']
const LINES_NARROW = ['RISHEE', 'KESH', 'KG']
const MESSAGE = 'every signal was noise once'
const FILL = encipher(
  'i build ai systems people actually use from the model to the thing you click on',
)
  .replace(/[^a-z]/gi, '')
  .toUpperCase()

/** Characters for the anti-aliased edge of a letter, dim to bright. */
const EDGE = '.:-=+'
const LATTICE = '·'

const HOLD_MS = 280
const DENOISE_MS = 2300
/** How often the noise is resampled. A sampler steps; it does not glide. */
const STEP_MS = 55
const POINTER_RADIUS = 46
const BURST_RADIUS = 18

type Cell = {
  /** Final character, or '' for an empty cell. */
  char: string
  /** Final brightness, 0..1. */
  alpha: number
  /** Inside a letter: drawn as a solid block with `char` knocked out. */
  solid: boolean
  /** Signal strength from the letterforms, 0..1. */
  target: number
  /** Noise level below which this cell stops flickering and shows `char`. */
  lock: number
}

type Field = {
  cols: number
  rows: number
  cellW: number
  cellH: number
  fontSize: number
  cells: Cell[]
  /** Height the name needs, in CSS px, whatever the space it was given. */
  minHeight: number
  /** Per-cell noise sample and the glyph it is currently showing. */
  eps: Float32Array
  glyphs: string[]
  /** Extra noise the pointer has put back in, decaying to zero. */
  disturb: Float32Array
}

/** Cosine noise schedule: the share of signal left at normalised time t. */
function alphaBar(t: number) {
  const s = 0.008
  const f = Math.cos(((t + s) / (1 + s)) * (Math.PI / 2))
  return f * f
}

function buildField(width: number, height: number): Field {
  // Departure Mono is drawn on a 7 x 11 grid, so a 7px cell sets it at its
  // native size. Narrower screens trade legible glyphs for letter shape.
  const lines = width >= 640 ? LINES : LINES_NARROW
  const cellW = width >= 1024 ? 7 : width >= 640 ? 6 : 4
  const fontSize = Math.round(cellW * (11 / 7) * 100) / 100
  const cellH = fontSize
  const cols = Math.max(20, Math.floor(width / cellW))
  const inkWidth = cols * cellW

  // Measure the letterforms at a reference size, then scale so the first,
  // widest line fills the width.
  const probe = document.createElement('canvas').getContext('2d')!
  const fontFor = (size: number) => `900 ${size}px "Archivo Variable", sans-serif`
  probe.font = fontFor(100)
  const m1 = probe.measureText(lines[0])
  const size = (100 * inkWidth * 0.998) / (m1.actualBoundingBoxLeft + m1.actualBoundingBoxRight)
  probe.font = fontFor(size)
  const metrics = lines.map((line) => probe.measureText(line))
  const capH = metrics[0].actualBoundingBoxAscent

  // Lines snap to whole rows so the letters sit square on the lattice.
  const top = cellH
  const gap = Math.max(cellH * 2, capH * 0.2)
  const baselines = lines.map(
    (_, index) => Math.round((top + capH * (index + 1) + gap * index) / cellH) * cellH,
  )
  const last = lines.length - 1
  const nameRows = Math.ceil(baselines[last] / cellH) + 3

  // The field fills the height it is given, with the name sitting on the
  // bottom edge and open noise above it.
  const rows = Math.max(nameRows, Math.floor(height / cellH))
  const drop = (rows - nameRows) * cellH
  for (let index = 0; index < baselines.length; index++) baselines[index] += drop

  const messageRow = rows - 1
  const messageCol = cols - MESSAGE.length

  // Rasterise the name at 4x per cell and average coverage back down.
  const S = 4
  const raster = document.createElement('canvas')
  raster.width = cols * S
  raster.height = rows * S
  const ctx = raster.getContext('2d', { willReadFrequently: true })!
  ctx.setTransform(S / cellW, 0, 0, S / cellH, 0, 0)
  ctx.font = fontFor(size)
  ctx.fillStyle = '#fff'
  lines.forEach((line, index) => {
    ctx.fillText(line, metrics[index].actualBoundingBoxLeft, baselines[index])
  })
  const data = ctx.getImageData(0, 0, raster.width, raster.height).data

  const cells: Cell[] = []
  let fill = 0
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      let sum = 0
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          sum += data[((row * S + y) * raster.width + col * S + x) * 4 + 3]
        }
      }
      const target = sum / (S * S * 255)

      let char = ''
      let alpha = 0
      let solid = false
      const messageIndex = col - messageCol
      if (row === messageRow && messageIndex >= 0) {
        char = MESSAGE[messageIndex] === ' ' ? '' : MESSAGE[messageIndex]
        alpha = 0.42
      } else if (target > 0.55) {
        char = FILL[fill++ % FILL.length]
        alpha = 1
        solid = true
      } else if (target > 0.12) {
        char = EDGE[Math.min(EDGE.length - 1, Math.floor(((target - 0.12) / 0.43) * EDGE.length))]
        alpha = 0.2 + target * 0.7
      } else if (col % 4 === 0 && row % 2 === 0) {
        char = LATTICE
        alpha = 0.18
      }

      cells.push({ char, alpha, solid, target, lock: 0.04 + Math.random() * 0.6 })
    }
  }

  return {
    cols,
    rows,
    cellW,
    cellH,
    fontSize,
    cells,
    minHeight: nameRows * cellH,
    eps: new Float32Array(cells.length).map(() => Math.random() * 2 - 1),
    glyphs: cells.map(() => randomGlyph()),
    disturb: new Float32Array(cells.length),
  }
}

export function SignalField({
  onStep,
  className = '',
}: {
  /** Called every frame with the sampler's step, 1000 down to 0. */
  onStep?: (t: number) => void
  /** Sizes the field; it fills the box it is given. */
  className?: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const redraw = useRef<() => void>(() => {})
  const reducedMotion = useReducedMotion()
  const isDark = useIsDark()
  const callbacks = useRef({ onStep })

  useEffect(() => {
    callbacks.current = { onStep }
  }, [onStep])

  useEffect(() => {
    const host = wrap.current
    const node = canvas.current
    if (!host || !node) return
    const ctx = node.getContext('2d')!

    let field: Field | null = null
    let started = 0
    let lastStep = 0
    let lastFrame = 0
    let raf = 0
    let visible = true
    let cancelled = false
    let width = 0
    let height = 0

    function progressAt(now: number) {
      if (reducedMotion) return 1
      return Math.min(1, Math.max(0, (now - started - HOLD_MS) / DENOISE_MS))
    }

    /** Global noise level now: 1 at t = 1000, 0 once denoised. */
    function sigmaAt(now: number) {
      return Math.sqrt(1 - alphaBar(1 - progressAt(now)))
    }

    function layout() {
      const nextW = Math.floor(host!.clientWidth)
      const nextH = Math.floor(host!.clientHeight)
      if (!nextW || (nextW === width && nextH === height)) return
      width = nextW
      height = nextH
      field = buildField(width, height)
      // A short window cannot fit the name; let the box grow to hold it.
      host!.style.minHeight = `${field.minHeight}px`
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      node!.width = field.cols * field.cellW * dpr
      node!.height = field.rows * field.cellH * dpr
      node!.style.width = `${field.cols * field.cellW}px`
      node!.style.height = `${field.rows * field.cellH}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function draw(now: number) {
      if (!field) return
      const { cols, cellW, cellH, cells, eps, glyphs, disturb } = field
      const sigma = sigmaAt(now)
      const resample = now - lastStep >= STEP_MS
      if (resample) lastStep = now

      const style = getComputedStyle(document.documentElement)
      const ink = style.getPropertyValue('--ink').trim()
      const ground = style.getPropertyValue('--ground').trim()
      ctx.clearRect(0, 0, node!.width, node!.height)
      ctx.font = `${field.fontSize}px "Departure Mono", monospace`
      ctx.textBaseline = 'top'

      // Three passes, so the fill colour changes three times a frame rather
      // than once per cell: blocks, the characters knocked out of locked
      // blocks, then every loose character.
      //
      // A letter cell's block fades in with the signal — grey and buried in
      // noise early, solid once it locks — so the name emerges the way a
      // sampled image does instead of appearing all at once at the end.
      const blocks: number[] = []
      const blockAlpha = new Float32Array(cells.length)
      const knocked: number[] = []
      const loose: number[] = []
      const looseAlpha = new Float32Array(cells.length)
      const looseChar: string[] = []

      for (let index = 0; index < cells.length; index++) {
        const cell = cells[index]
        const noise = Math.max(sigma, disturb[index])
        if (resample && noise > 0.02) {
          eps[index] = Math.random() * 2 - 1
          glyphs[index] = randomGlyph()
        }

        const locked = noise <= cell.lock
        const signal = Math.sqrt(1 - noise * noise)
        // Noise falls away faster than signal arrives, as it does in a sampler
        // once the coarse structure is in.
        const static_ = noise ** 1.5 * Math.abs(eps[index]) * 0.8

        if (cell.solid) {
          const block = locked ? cell.alpha : signal * signal * 0.8
          if (block > 0.03) {
            blocks.push(index)
            blockAlpha[index] = block
          }
          if (locked) knocked.push(index)
          else if (static_ > 0.04) {
            loose.push(index)
            looseAlpha[index] = Math.min(1, static_ + 0.2)
            looseChar[index] = glyphs[index]
          }
          continue
        }

        const char = locked ? cell.char : glyphs[index]
        if (!char) continue
        const alpha = Math.min(1, signal * (locked ? cell.alpha : cell.target) + static_)
        if (alpha < 0.04) continue
        loose.push(index)
        looseAlpha[index] = alpha
        looseChar[index] = char
      }

      const x = (index: number) => (index % cols) * cellW
      const y = (index: number) => Math.floor(index / cols) * cellH

      ctx.fillStyle = ink
      for (const index of blocks) {
        ctx.globalAlpha = blockAlpha[index]
        ctx.fillRect(x(index), y(index), cellW, cellH)
      }

      ctx.globalAlpha = 1
      ctx.fillStyle = ground
      for (const index of knocked) {
        ctx.fillText(cells[index].char, x(index), y(index) + 1)
      }

      ctx.fillStyle = ink
      for (const index of loose) {
        ctx.globalAlpha = looseAlpha[index]
        ctx.fillText(looseChar[index], x(index), y(index) + 1)
      }
      ctx.globalAlpha = 1
    }

    function tick(now: number) {
      raf = 0
      if (!field || !visible) return
      const dt = lastFrame ? now - lastFrame : 16
      lastFrame = now

      let disturbed = false
      const decay = Math.exp(-dt / 260)
      for (let index = 0; index < field.disturb.length; index++) {
        if (field.disturb[index] > 0.01) {
          field.disturb[index] *= decay
          disturbed = true
        } else field.disturb[index] = 0
      }

      draw(now)
      const progress = progressAt(now)
      callbacks.current.onStep?.(Math.round((1 - progress) * 1000))
      if (progress < 1 || disturbed) raf = requestAnimationFrame(tick)
      else lastFrame = 0
    }

    function kick() {
      if (!raf && visible) raf = requestAnimationFrame(tick)
    }

    /** Put noise back in around a point, strongest at its centre. */
    function disturbAt(px: number, py: number, radius: number, strength: number) {
      if (!field) return
      const { cols, rows, cellW, cellH, disturb } = field
      const reach = Math.ceil(radius * 2.2)
      const c0 = Math.max(0, Math.floor((px - reach) / cellW))
      const c1 = Math.min(cols - 1, Math.ceil((px + reach) / cellW))
      const r0 = Math.max(0, Math.floor((py - reach) / cellH))
      const r1 = Math.min(rows - 1, Math.ceil((py + reach) / cellH))
      for (let row = r0; row <= r1; row++) {
        for (let col = c0; col <= c1; col++) {
          const dx = (col + 0.5) * cellW - px
          const dy = (row + 0.5) * cellH - py
          const influence = strength * Math.exp(-(dx * dx + dy * dy) / (2 * radius ** 2))
          const index = row * cols + col
          if (influence > disturb[index]) disturb[index] = Math.min(0.97, influence)
        }
      }
      kick()
    }

    function onPointerMove(event: PointerEvent) {
      const rect = node!.getBoundingClientRect()
      disturbAt(event.clientX - rect.left, event.clientY - rect.top, POINTER_RADIUS, 1)
    }

    // Once settled the field is not quite still: now and then a small patch
    // picks up noise and denoises again, like interference on a quiet line.
    let burst = 0
    function scheduleBurst() {
      burst = window.setTimeout(
        () => {
          if (field && visible && !document.hidden) {
            disturbAt(
              Math.random() * field.cols * field.cellW,
              Math.random() * field.rows * field.cellH,
              BURST_RADIUS,
              0.8,
            )
          }
          scheduleBurst()
        },
        1600 + Math.random() * 2600,
      )
    }

    redraw.current = () => {
      if (!raf) draw(performance.now())
    }

    const resize = new ResizeObserver(() => {
      layout()
      if (!raf) draw(performance.now())
    })

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) kick()
    })

    // Both faces must be loaded before the letterforms are measured, or the
    // name is rasterised in a fallback face and never corrected.
    Promise.all([
      document.fonts.load('900 100px "Archivo Variable"'),
      document.fonts.load('11px "Departure Mono"'),
    ])
      .catch(() => {})
      .then(() => {
        if (cancelled) return
        layout()
        started = performance.now()
        lastStep = 0
        if (reducedMotion) {
          draw(started)
          callbacks.current.onStep?.(0)
        } else {
          kick()
          node.addEventListener('pointermove', onPointerMove)
          scheduleBurst()
        }
        resize.observe(host)
        seen.observe(node)
      })

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      clearTimeout(burst)
      resize.disconnect()
      seen.disconnect()
      node.removeEventListener('pointermove', onPointerMove)
    }
  }, [reducedMotion])

  // A theme flip changes the ink; repaint whatever is on screen in the new one.
  useEffect(() => {
    redraw.current()
  }, [isDark])

  return (
    <div ref={wrap} className={`relative w-full ${className}`}>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="absolute bottom-0 left-0 block touch-pan-y"
      />
    </div>
  )
}
