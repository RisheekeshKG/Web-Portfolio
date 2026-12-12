/**
 * Plates: one small animated drawing per piece of work, set in the same
 * characters as the hero. Each is a sketch of what the work actually does —
 * waveforms for the verifier, a board for the planner, a distribution for the
 * credit model — so the page shows the work instead of listing it.
 *
 * A scene is a function from a character grid to a frame function. The frame
 * function is called with seconds since the scene started and writes into the
 * grid; <Plate> owns the canvas, the clock and the drawing.
 */

import mapUrl from '@/assets/atlas-map.png'
import roverUrl from '@/assets/rover.webp'
import type { PlateId } from '@/lib/plateIds'

/** Departure Mono's native cell: 7 px wide, 11 px tall. */
export const CELL_W = 7
export const CELL_H = 11

export class Grid {
  readonly cols: number
  readonly rows: number
  readonly ch: string[]
  readonly a: Float32Array
  /** Drawn knocked out: an ink cell with the character in the ground colour. */
  readonly inv: Uint8Array

  constructor(cols: number, rows: number) {
    this.cols = cols
    this.rows = rows
    this.ch = new Array<string>(cols * rows).fill('')
    this.a = new Float32Array(cols * rows)
    this.inv = new Uint8Array(cols * rows)
  }

  clear() {
    this.ch.fill('')
    this.a.fill(0)
    this.inv.fill(0)
  }

  put(x: number, y: number, ch: string, a = 1, inv = false) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return
    const i = y * this.cols + x
    this.ch[i] = ch === ' ' && !inv ? '' : ch
    this.a[i] = a
    this.inv[i] = inv ? 1 : 0
  }

  /** Like put, but a dimmer mark never covers a brighter one. */
  over(x: number, y: number, ch: string, a = 1) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return
    if (this.ch[y * this.cols + x] && this.a[y * this.cols + x] > a) return
    this.put(x, y, ch, a)
  }

  get(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return ''
    return this.ch[y * this.cols + x]
  }

  text(x: number, y: number, s: string, a = 1, inv = false) {
    for (let i = 0; i < s.length; i++) this.put(x + i, y, s[i], a, inv)
  }

  /** Text whose last character lands in column `x`. */
  textEnd(x: number, y: number, s: string, a = 1) {
    this.text(x - s.length + 1, y, s, a)
  }

  box(x: number, y: number, w: number, h: number, a = 1) {
    x = Math.round(x)
    y = Math.round(y)
    for (let i = 1; i < w - 1; i++) {
      this.put(x + i, y, '─', a)
      this.put(x + i, y + h - 1, '─', a)
    }
    for (let j = 1; j < h - 1; j++) {
      this.put(x, y + j, '│', a)
      this.put(x + w - 1, y + j, '│', a)
    }
    this.put(x, y, '┌', a)
    this.put(x + w - 1, y, '┐', a)
    this.put(x, y + h - 1, '└', a)
    this.put(x + w - 1, y + h - 1, '┘', a)
  }

  /** Only the four corners of a box, the way a detector marks a find. */
  corners(x: number, y: number, w: number, h: number, a = 1) {
    x = Math.round(x)
    y = Math.round(y)
    w = Math.round(w)
    h = Math.round(h)
    const arm = Math.max(1, Math.min(3, Math.floor(w / 5)))
    for (let i = 1; i <= arm; i++) {
      this.put(x + i, y, '─', a)
      this.put(x + w - 1 - i, y, '─', a)
      this.put(x + i, y + h - 1, '─', a)
      this.put(x + w - 1 - i, y + h - 1, '─', a)
    }
    this.put(x, y, '┌', a)
    this.put(x + w - 1, y, '┐', a)
    this.put(x, y + h - 1, '└', a)
    this.put(x + w - 1, y + h - 1, '┘', a)
  }
}

/**
 * Draws the scene at `t` seconds. A scene that has to load something first
 * sets `ready`, so a still frame waits for it.
 */
export type Frame = ((t: number) => void) & { ready?: Promise<void> }
type Scene = (g: Grid, rand: () => number) => Frame

/* Small numeric helpers. */

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeInOut = (t: number) => {
  t = clamp(t)
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

const RAMP = ' .:-=+*#%@'
const ramp = (v: number) => RAMP[Math.round(clamp(v) * (RAMP.length - 1))]

/** A seeded generator, so a plate draws the same picture on every visit. */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seedOf(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Murmur3's finaliser over a lattice point: even output even near zero. */
function hash(x: number, y: number) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ 0x9e3779b9
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function noise(x: number, y: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const u = x - xi
  const v = y - yi
  const su = u * u * (3 - 2 * u)
  const sv = v * v * (3 - 2 * v)
  const a = hash(xi, yi)
  const b = hash(xi + 1, yi)
  const c = hash(xi, yi + 1)
  const d = hash(xi + 1, yi + 1)
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv
}

function fbm(x: number, y: number) {
  return (
    noise(x, y) * 0.57 +
    noise(x * 2.03 + 17.1, y * 2.03 + 9.2) * 0.29 +
    noise(x * 4.11 + 3.7, y * 4.11 + 31.3) * 0.14
  )
}

function gaussian(rand: () => number) {
  let u = 0
  while (u === 0) u = rand()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand())
}

/* ------------------------------------------------------------------------ */

/**
 * VigilAI: a logic simulator's timing diagram scrolling past, with the agent's
 * analyse, fix, recompile loop ticking along the bottom. The q lanes carry
 * stretches of unknown value, the thing a verifier is there to catch.
 */
const waveform: Scene = (g, rand) => {
  const names = ['clk', 'rst', 'en', 'd[0]', 'd[1]', 'd[2]', 'q[0]', 'q[1]']
  const top = 3
  const laneH = 4
  const lanes = clamp(Math.floor((g.rows - top - 3) / laneH), 2, names.length)
  const labelW = 6
  const cycles = 256

  const values = names.map((_, lane) => {
    const out: number[] = []
    let prev = 0
    for (let k = 0; k < cycles; k++) {
      let v: number
      if (lane === 1) v = k % 48 < 2 ? 1 : 0
      else if (lane >= 6 && prev !== 2 && rand() < 0.05) v = 2
      else if (prev === 2) v = rand() < 0.5 ? 2 : rand() < 0.5 ? 1 : 0
      else v = rand() < 0.38 ? 1 - prev : prev
      out.push(v)
      prev = v
    }
    return out
  })

  const at = (lane: number, u: number) => {
    if (lane === 0) return ((u % 4) + 4) % 4 < 2 ? 1 : 0
    return values[lane][(((Math.floor(u / 4)) % cycles) + cycles) % cycles]
  }

  const stages = ['analyse', 'fix', 'recompile']
  const cursor = labelW + Math.floor((g.cols - labelW) * 0.7)

  return (t) => {
    g.clear()
    const shift = Math.floor(t * 7)

    g.text(0, 0, 'vigil', 0.9)
    g.text(6, 0, 'sim counter.v', 0.45)
    g.textEnd(g.cols - 1, 0, 'icarus', 0.35)

    for (let lane = 0; lane < lanes; lane++) {
      const yH = top + lane * laneH
      const yM = yH + 1
      const yL = yH + 2
      g.text(0, yM, names[lane], 0.45)

      for (let x = labelW; x < g.cols; x++) {
        const u = x - labelW + shift
        const v = at(lane, u)
        const p = at(lane, u - 1)
        if (v === 2) {
          g.put(x, yH, '─', 0.45)
          g.put(x, yM, '░', 0.4)
          g.put(x, yL, '─', 0.45)
          if (p !== 2) g.put(x, yM, '<', 0.7)
          continue
        }
        if (p === 2) {
          g.put(x, yH, v ? '─' : ' ', 0.9)
          g.put(x, yM, '>', 0.7)
          g.put(x, yL, v ? ' ' : '─', 0.9)
          continue
        }
        if (v !== p) {
          if (v) {
            g.put(x, yL, '┘', 0.9)
            g.put(x, yM, '│', 0.9)
            g.put(x, yH, '┌', 0.9)
          } else {
            g.put(x, yH, '┐', 0.9)
            g.put(x, yM, '│', 0.9)
            g.put(x, yL, '└', 0.9)
          }
        } else g.put(x, v ? yH : yL, '─', 0.9)
      }
    }

    // The cursor a waveform viewer parks at the time being inspected.
    const bottom = top + lanes * laneH - 2
    g.put(cursor, top - 1, '▼', 0.9)
    for (let y = top; y <= bottom; y++) if (!g.get(cursor, y)) g.put(cursor, y, '·', 0.5)

    // Five passes of analyse, fix, recompile, then the report.
    const step = Math.floor(t / 1.1) % 16
    const report = step === 15
    const iter = report ? 5 : Math.floor(step / 3) + 1
    const row = g.rows - 1
    g.text(0, row, `iter ${iter}/5`, 0.7)
    let x = 12
    stages.forEach((stage, index) => {
      const on = !report && step % 3 === index
      g.text(x, row, ` ${stage} `, on ? 1 : 0.3, on)
      x += stage.length + 3
    })
    if (report) g.textEnd(g.cols - 1, row, ' report: pass ', 1)
  }
}

/**
 * Lyf-O: the task board, with the agent moving cards across it and saying so
 * on the line underneath, the way the app's chat drives its files.
 */
const kanban: Scene = (g) => {
  const heads = ['todo', 'doing', 'done']
  const labels = [
    'reply to mail',
    'log a habit',
    'journal',
    'plan the week',
    'review pr',
    'read 20 pages',
    'water plants',
    'ship settings',
  ]
  const pad = 1
  const colW = Math.floor((g.cols - pad * 2) / 3)
  const cardW = Math.max(8, colW - 2)
  const top = 3
  const step = 4
  const fit = Math.max(1, Math.floor((g.rows - top - 3) / step))
  const n = Math.min(labels.length, fit + 1)

  type Card = { label: string; x: number; y: number; fx: number; fy: number; t0: number }
  const cards: Card[] = labels.slice(0, n).map((label) => ({ label, x: 0, y: 0, fx: 0, fy: 0, t0: -1 }))
  let lists: number[][] = []
  let nextMove = 1.2
  let lastMove = -10
  let said = ''
  let moving = -1

  function place(t: number, snap: boolean) {
    lists.forEach((list, col) => {
      list.forEach((card, k) => {
        const tx = pad + col * colW
        const ty = top + k * step
        const c = cards[card]
        if (snap) Object.assign(c, { x: tx, y: ty, fx: tx, fy: ty, t0: -1 })
        else if (c.x !== tx || c.y !== ty) {
          const now = position(c, t)
          Object.assign(c, { fx: now[0], fy: now[1], x: tx, y: ty, t0: t })
        }
      })
    })
  }

  function position(c: Card, t: number): [number, number] {
    if (c.t0 < 0) return [c.x, c.y]
    const k = easeInOut((t - c.t0) / 0.55)
    return [lerp(c.fx, c.x, k), lerp(c.fy, c.y, k)]
  }

  function reset(t: number, snap: boolean) {
    const order = cards.map((_, i) => i)
    lists = [order.slice(0, n - 1), order.slice(n - 1), []]
    place(t, snap)
  }
  reset(0, true)

  return (t) => {
    if (t >= nextMove) {
      if (lists[1].length) {
        moving = lists[1].shift()!
        lists[2].unshift(moving)
        said = `moved "${cards[moving].label}" to done`
        nextMove = t + 1.5
      } else if (lists[0].length) {
        moving = lists[0].shift()!
        lists[1].push(moving)
        said = `started "${cards[moving].label}"`
        nextMove = t + 1.5
      } else {
        said = 'board clear. resetting'
        moving = -1
        reset(t, false)
        nextMove = t + 2
      }
      lastMove = t
      place(t, false)
    }

    g.clear()
    heads.forEach((head, col) => {
      const x = pad + col * colW
      g.text(x + 1, 0, head, 0.75)
      g.textEnd(x + cardW - 2, 0, String(lists[col].length), 0.4)
      for (let i = 0; i < cardW; i++) g.put(x + i, 1, '─', 0.22)
    })

    // Settled cards first, the moving one last so it passes over the rest.
    const order = cards.map((_, i) => i).sort((a, b) => (a === moving ? 1 : b === moving ? -1 : 0))
    for (const index of order) {
      const c = cards[index]
      const [x, y] = position(c, t)
      if (y + 3 > g.rows - 2) continue
      const done = lists[2].includes(index)
      const a = index === moving ? 1 : done ? 0.38 : 0.75
      g.box(x, y, cardW, 3, a)
      for (let i = 1; i < cardW - 1; i++) g.put(x + i, y + 1, ' ', a)
      const label = (done ? '+ ' : '') + c.label
      g.text(Math.round(x) + 2, Math.round(y) + 1, label.slice(0, cardW - 4), a)
    }

    const typed = said.slice(0, Math.floor((t - lastMove) * 48))
    const line = `> agent: ${typed}`
    g.text(0, g.rows - 1, line.slice(0, g.cols - 1), 0.85)
    if (Math.floor(t * 2.4) % 2 === 0) g.put(Math.min(line.length, g.cols - 1), g.rows - 1, '█', 0.85)
  }
}

/**
 * The Atlas Protocol, as it is played: the game's city map seen from above,
 * the character stepping tile by tile along its roads, a robot part turning up
 * now and then in the frame with COLLECT under it, and Atlas explaining what
 * the part is for. The on-screen arrow pad lights with each step.
 *
 * The map comes from the game's own map image, classified by colour into road,
 * pavement, road marking and building (src/assets/atlas-map.png: each pixel is
 * class * 64 + brightness 0..63). Walkable tiles are worked out from it on the
 * same 25 x 25 grid the game uses.
 */
const ROAD = 0
const MARK = 2
const BUILD = 3

const PARTS = [
  { name: 'camera', says: "a camera is the robot's eyes.", icon: [' ┌┐    ', '┌┴┴───┐', '│ (o) │', '└─────┘'] },
  { name: 'gps', says: 'gps tells it where on the map it is.', icon: ['┌───┐', '│ o │', '└┐ ┌┘', ' └▼┘ '] },
  { name: 'alu', says: 'the alu does its maths and logic.', icon: ['┬┬┬┬┬┬┬', '┤ ALU ├', '┴┴┴┴┴┴┴'] },
  { name: 'data storage', says: 'storage keeps what it learns.', icon: ['┌─────┐', '├─────┤', '├─────┤', '└─────┘'] },
  { name: 'nlp', says: 'nlp lets it understand your words.', icon: ['┌─────┐', '│ "hi"│', '└─┐┌──┘', '  └┘   '] },
  { name: 'communication', says: 'comms let it talk to other machines.', icon: ['((┬))', '  │  ', '  │  ', ' ─┴─ '] },
]

/** Where the walk goes, in grid tiles: a loop round the station and the blocks. */
const ROUTE: [number, number][] = [
  [14, 16], [14, 10], [18, 6], [20, 1], [18, 6], [23, 10], [24, 16],
  [22, 20], [8, 20], [7, 23], [4, 20], [14, 19], [14, 16],
]

type Pixels = { w: number; h: number; v: Uint8ClampedArray }
const pixelCache = new Map<string, Promise<Pixels | null>>()

/** The grey levels of an image asset, read once and shared by every plate. */
function loadPixels(url: string) {
  let loading = pixelCache.get(url)
  if (!loading) {
    loading = new Promise((resolve) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(img, 0, 0)
        const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data
        const v = new Uint8ClampedArray(canvas.width * canvas.height)
        for (let i = 0; i < v.length; i++) v[i] = rgba[i * 4]
        resolve({ w: canvas.width, h: canvas.height, v })
      }
      img.onerror = () => resolve(null)
      img.src = url
    })
    pixelCache.set(url, loading)
  }
  return loading
}

const atlas: Scene = (g) => {
  const TILES = 25
  const mapW = g.cols
  const mapH = g.rows - 1
  const tileW = mapW / TILES
  const tileH = mapH / TILES
  const STEP = 0.13
  const STOP = 2.3
  const pad = g.cols >= 56

  let ground: { ch: string[]; a: Float32Array } | null = null
  let path: [number, number][] = []
  let finds: number[] = []
  let total = 1

  function build(px: Pixels) {
    // Each cell takes the commonest class under it; a road marking only needs
    // a quarter of the cell, or thin lane lines would vanish into the road.
    const cls = new Uint8Array(mapW * mapH)
    const lum = new Float32Array(mapW * mapH)
    const sx = px.w / mapW
    const sy = px.h / mapH
    for (let y = 0; y < mapH; y++) {
      for (let x = 0; x < mapW; x++) {
        const votes = [0, 0, 0, 0]
        let light = 0
        let n = 0
        const x0 = Math.floor(x * sx)
        const y0 = Math.floor(y * sy)
        const x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx))
        const y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy))
        for (let v = y0; v < y1 && v < px.h; v++) {
          for (let u = x0; u < x1 && u < px.w; u++) {
            const p = px.v[v * px.w + u]
            votes[p >> 6]++
            light += (p & 63) / 63
            n++
          }
        }
        let c = votes.indexOf(Math.max(...votes))
        if (votes[MARK] >= n * 0.25) c = MARK
        cls[y * mapW + x] = c
        lum[y * mapW + x] = light / Math.max(1, n)
      }
    }

    const ch = new Array<string>(mapW * mapH).fill('')
    const a = new Float32Array(mapW * mapH)
    const at = (x: number, y: number) =>
      x < 0 || y < 0 || x >= mapW || y >= mapH ? -1 : cls[y * mapW + x]
    for (let y = 0; y < mapH; y++) {
      for (let x = 0; x < mapW; x++) {
        const i = y * mapW + x
        const c = cls[i]
        if (c === MARK) {
          // A lone column of marking is a centre line; anything wider is a
          // crosswalk or a lane dash, both drawn as bars.
          const narrow = at(x - 1, y) !== MARK && at(x + 1, y) !== MARK
          const tall = at(x, y - 1) === MARK || at(x, y + 1) === MARK
          ch[i] = narrow && tall ? '|' : '='
          a[i] = 0.9
        } else if (c === BUILD) {
          const l = lum[i]
          ch[i] = l > 0.66 ? '▓' : l > 0.4 ? '▒' : '░'
          a[i] = l > 0.66 ? 0.75 : l > 0.4 ? 0.55 : 0.42
        } else if (c !== ROAD) {
          ch[i] = '·'
          a[i] = 0.3
        }
      }
    }
    // The game's grid, marked where its tile corners fall on open road.
    for (let ty = 1; ty < TILES; ty++) {
      for (let tx = 1; tx < TILES; tx++) {
        const x = Math.round(tx * tileW)
        const y = Math.round(ty * tileH)
        if (at(x, y) === ROAD) {
          ch[y * mapW + x] = '·'
          a[y * mapW + x] = 0.16
        }
      }
    }
    ground = { ch, a }

    // A tile is walkable when most of what is under it is not a building.
    const open: boolean[] = []
    for (let ty = 0; ty < TILES; ty++) {
      for (let tx = 0; tx < TILES; tx++) {
        let n = 0
        let ok = 0
        for (let v = Math.floor(ty * (px.h / TILES)); v < Math.max(Math.floor(ty * (px.h / TILES)) + 1, Math.floor((ty + 1) * (px.h / TILES))); v++) {
          for (let u = Math.floor(tx * (px.w / TILES)); u < Math.floor((tx + 1) * (px.w / TILES)); u++) {
            n++
            if (px.v[v * px.w + u] >> 6 !== BUILD) ok++
          }
        }
        open.push(ok / Math.max(1, n) >= 0.6)
      }
    }

    const nearest = ([tx, ty]: [number, number]): [number, number] => {
      let best: [number, number] = [tx, ty]
      let bestD = Infinity
      for (let i = 0; i < open.length; i++) {
        if (!open[i]) continue
        const d = (i % TILES - tx) ** 2 + (Math.floor(i / TILES) - ty) ** 2
        if (d < bestD) {
          bestD = d
          best = [i % TILES, Math.floor(i / TILES)]
        }
      }
      return best
    }

    // Breadth-first search between waypoints, four ways, as the game moves.
    const walk = (from: [number, number], to: [number, number]) => {
      const prev = new Int32Array(TILES * TILES).fill(-1)
      const start = from[1] * TILES + from[0]
      const goal = to[1] * TILES + to[0]
      prev[start] = start
      const queue = [start]
      while (queue.length) {
        const cur = queue.shift()!
        if (cur === goal) break
        const cx = cur % TILES
        const cy = Math.floor(cur / TILES)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx
          const ny = cy + dy
          const next = ny * TILES + nx
          if (nx < 0 || ny < 0 || nx >= TILES || ny >= TILES || !open[next] || prev[next] >= 0) continue
          prev[next] = cur
          queue.push(next)
        }
      }
      if (prev[goal] < 0) return []
      const steps: [number, number][] = []
      for (let cur = goal; cur !== start; cur = prev[cur]) steps.push([cur % TILES, Math.floor(cur / TILES)])
      return steps.reverse()
    }

    const points = ROUTE.map(nearest)
    path = [points[0]]
    for (let i = 1; i < points.length; i++) path.push(...walk(path[path.length - 1], points[i]))
    finds = PARTS.map((_, k) => Math.floor(((k + 1) * path.length) / (PARTS.length + 1)))
    total = path.length * STEP + finds.length * STOP + 1.6
  }

  /** Where the walk is at a moment: tile position, facing, and any stop. */
  function locate(s: number) {
    let time = 0
    for (let i = 0; i < path.length - 1; i++) {
      const stop = finds.indexOf(i)
      if (stop >= 0) {
        if (s < time + STOP) return { i, k: 0, stop, into: s - time }
        time += STOP
      }
      if (s < time + STEP) return { i, k: (s - time) / STEP, stop: -1, into: 0 }
      time += STEP
    }
    return { i: path.length - 1, k: 0, stop: -1, into: 0, end: s - time }
  }

  const frame: Frame = (t) => {
    g.clear()
    if (!ground || path.length < 2) {
      g.text(0, g.rows - 1, 'atlas: loading the city', 0.5)
      return
    }
    for (let i = 0; i < ground.ch.length; i++) {
      if (ground.ch[i]) g.put(i % mapW, Math.floor(i / mapW), ground.ch[i], ground.a[i])
    }

    const s = t % total
    const where = locate(s)
    const here = path[where.i]
    const next = path[Math.min(path.length - 1, where.i + 1)]
    const tx = lerp(here[0], next[0], where.k)
    const ty = lerp(here[1], next[1], where.k)
    // Kept a cell inside the edges so the whole figure stays on the map.
    const cx = clamp(Math.round((tx + 0.5) * tileW), 1, g.cols - 2)
    const cy = clamp(Math.round((ty + 0.5) * tileH), 2, mapH - 1)
    const moving = where.stop < 0 && where.k > 0 && where.end === undefined
    const dir = next[0] > here[0] ? 'r' : next[0] < here[0] ? 'l' : next[1] > here[1] ? 'd' : 'u'

    // The next part waits on the map as a glint.
    const upcoming = finds.find((f) => f > where.i || (f === where.i && where.stop >= 0))
    if (upcoming !== undefined && !(where.stop >= 0 && where.into > 1.4)) {
      const [fx, fy] = path[upcoming]
      if (Math.floor(t * 3) % 2 === 0) g.put(Math.round((fx + 0.5) * tileW), Math.round((fy + 0.5) * tileH) - 1, '*', 1)
    }

    // The character: head, shoulders, legs apart on alternate steps.
    for (let y = cy - 3; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) g.put(x, y, ' ')
    g.put(cx, cy - 2, '█', 1)
    g.text(cx - 1, cy - 1, '▐█▌', 1)
    g.text(cx - 1, cy, moving && Math.floor(t / 0.13) % 2 ? '▐ ▌' : ' █ ', 1)

    // A stop comes before the step off its tile, so once the walk is stepping
    // off a find's tile that part is already in hand.
    const collected = finds.filter(
      (f, k) => f < where.i || (f === where.i && (where.stop < 0 || (where.stop === k && where.into >= 1.4))),
    ).length

    // The part frame, on the side of the map away from the character.
    if (where.stop >= 0) {
      const part = PARTS[where.stop]
      const iconW = Math.max(...part.icon.map((r) => r.length))
      const fw = Math.max(iconW, part.name.length) + 4
      const fh = 8
      const fx = cx > g.cols / 2 ? 1 : g.cols - fw - 1
      const fy = 1
      for (let y = fy - 1; y <= fy + fh + 2; y++) for (let x = fx - 1; x <= fx + fw; x++) g.put(x, y, ' ')
      for (let i = 1; i < fw - 1; i++) {
        g.put(fx + i, fy, '═', 0.85)
        g.put(fx + i, fy + fh - 1, '═', 0.85)
      }
      for (let j = 1; j < fh - 1; j++) {
        g.put(fx, fy + j, '║', 0.85)
        g.put(fx + fw - 1, fy + j, '║', 0.85)
      }
      g.put(fx, fy, '╔', 0.85)
      g.put(fx + fw - 1, fy, '╗', 0.85)
      g.put(fx, fy + fh - 1, '╚', 0.85)
      g.put(fx + fw - 1, fy + fh - 1, '╝', 0.85)
      if (where.into < 0.25) {
        for (let j = 1; j < fh - 1; j++) for (let i = 1; i < fw - 1; i++) if (Math.random() < 0.5) g.put(fx + i, fy + j, RAMP[1 + Math.floor(Math.random() * 8)], 0.5)
      } else {
        const ix = fx + Math.floor((fw - iconW) / 2)
        part.icon.forEach((row, j) => g.text(ix, fy + 1 + j, row, 1))
        const label = part.name.toUpperCase()
        g.text(fx + Math.floor((fw - label.length) / 2), fy + fh - 2, label, 1)
      }
      const button = ' collect '
      const bx = fx + Math.floor((fw - button.length - 2) / 2)
      const pressed = where.into >= 1.15
      if (pressed) g.text(bx + 1, fy + fh + 1, button, 1, true)
      else {
        g.put(bx, fy + fh + 1, '[', 0.8)
        g.text(bx + 1, fy + fh + 1, button, 0.8)
        g.put(bx + button.length + 1, fy + fh + 1, ']', 0.8)
      }
    }

    // The on-screen arrow pad, lit in the direction of travel.
    if (pad) {
      const px = g.cols - 10
      const py = g.rows - 4
      for (let y = py - 1; y <= py + 1; y++) for (let x = px - 1; x <= px + 9; x++) g.put(x, y, ' ')
      const key = (x: number, y: number, glyph: string, on: boolean) => {
        if (on) g.text(x, y, ` ${glyph} `, 1, true)
        else g.text(x, y, `[${glyph}]`, 0.55)
      }
      key(px + 3, py - 1, '▲', moving && dir === 'u')
      key(px, py, '◄', moving && dir === 'l')
      key(px + 3, py, '▼', moving && dir === 'd')
      key(px + 6, py, '►', moving && dir === 'r')
    }

    // Atlas, along the bottom: the last part explained, typed out.
    const row = g.rows - 1
    for (let x = 0; x < g.cols; x++) g.put(x, row, ' ')
    const last = collected - 1
    let said = 'walk the city. find the parts.'
    let since = s
    if (where.end !== undefined) {
      said = 'robot assembled.'
      since = where.end
    } else if (last >= 0) {
      said = PARTS[last].says
      const k = last
      const foundAt = finds[k]
      let time = 0
      for (let i = 0; i < foundAt; i++) time += STEP + (finds.includes(i) ? STOP : 0)
      since = s - (time + 1.4)
    }
    const counter = ` ${collected}/${PARTS.length} `
    const room = g.cols - counter.length - 1
    const line = `atlas: ${said.slice(0, Math.max(0, Math.floor(since * 32)))}`
    g.text(0, row, line.slice(0, room), 0.9)
    g.text(g.cols - counter.length, row, counter, 1, collected === PARTS.length)
  }

  frame.ready = loadPixels(mapUrl).then((px) => {
    if (px) build(px)
  })
  return frame
}

/**
 * DeFi Credit Scoring, as the project scores a wallet: a real wallet from the
 * dataset, its Aave V2 transactions in a row, then the project's own
 * compute_credit_score run a line at a time while a needle follows the score
 * along 0..1000. The wallet lands on the real spread of all 3,497 scores, a
 * spike just past 700 with thin tails, and a line says where it stands.
 *
 * The wallets and the spread are taken from the project's
 * data/features_with_score.csv; the formula reproduces every score in it.
 */
type Wallet = {
  id: string
  /** usd_value_sum / 1000, as the formula reads it. */
  usd: number
  deposit: number
  borrow: number
  repay: number
  redeem: number
  liquidated: number
  days: number
  note: string
}

const WALLETS: Wallet[] = [
  { id: '0x0089..f568', usd: 1.02e15, deposit: 1, borrow: 0, repay: 0, redeem: 0, liquidated: 0, days: 1, note: '926 of 3,497 wallets score exactly 712.' },
  { id: '0x02a1..3e6f', usd: 8.2e18, deposit: 111, borrow: 117, repay: 78, redeem: 34, liquidated: 26, days: 52, note: '26 liquidations. 6 of 3,497 score under 200.' },
  { id: '0x02e0..af3a', usd: 1.51e20, deposit: 20, borrow: 2, repay: 19, redeem: 8, liquidated: 0, days: 86, note: '7 of 3,497 wallets hit the 1000 cap.' },
  { id: '0x0331..c4e7', usd: 1.11e18, deposit: 5, borrow: 3, repay: 5, redeem: 6, liquidated: 0, days: 11, note: 'scores above 76% of wallets.' },
  { id: '0x0176..b044', usd: 12.7466, deposit: 1, borrow: 0, repay: 0, redeem: 0, liquidated: 0, days: 1, note: 'a small deposit. 72 wallets score in the 500s.' },
  { id: '0x01b3..cb8f', usd: 3.2e18, deposit: 39, borrow: 20, repay: 12, redeem: 16, liquidated: 0, days: 102, note: 'scores above 96% of wallets.' },
  { id: '0x0037..ca17', usd: 1.55e17, deposit: 7, borrow: 13, repay: 0, redeem: 7, liquidated: 1, days: 68, note: '101 of 3,497 wallets were ever liquidated.' },
]

/**
 * The spread of the 3,497 scores: exact scores that 30 or more wallets share,
 * then how many of the rest fall in each ten points, 0-10 up to 990-1000.
 */
const SHARED_SCORES: [number, number][] = [
  [702, 68], [703, 172], [709, 31], [712, 926], [713, 82], [715, 106],
  [723, 66], [724, 33], [727, 31], [728, 51], [729, 40], [730, 53],
]
const OTHER_SCORES_BY_TEN = [
  4, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 4, 0, 0, 0,
  0, 0, 1, 2, 0, 1, 2, 1, 2, 0, 2, 16, 37, 5, 2, 3, 2, 3, 0, 2,
  6, 8, 5, 5, 7, 1, 6, 7, 5, 17, 70, 81, 95, 175, 123, 116, 115, 89, 84, 72,
  93, 65, 62, 62, 56, 50, 59, 58, 30, 30, 19, 16, 13, 17, 8, 4, 4, 3, 2, 7,
]

/** The scoring function, line by line: as written, and shortened for narrow plates. */
const SCORE_LINES: [string, string][] = [
  ['score = 500', 'score = 500'],
  ['score += min(row["usd_value_sum"] / 1000, 200)', 'score += min(usd_value / 1000, 200)'],
  ['score += min(row["action_repay_sum"] * 10, 150)', 'score += min(repay * 10, 150)'],
  ['score -= row["action_liquidationcall_sum"] * 100', 'score -= liquidations * 100'],
  ['score -= min(row["action_borrow_sum"] * 5, 150)', 'score -= min(borrow * 5, 150)'],
  ['score += min(row["active_days"], 100)', 'score += min(active_days, 100)'],
  ['score += min(row["amount_count"], 50)', 'score += min(tx_count, 50)'],
  ['score += min(row["deposit_borrow_ratio"] * 10, 100)', 'score += min(dep_borrow * 10, 100)'],
  ['return max(0, min(1000, score))', 'return clip(score, 0, 1000)'],
]

/** A score as the code would print it: whole when it is whole, else one decimal. */
function points(v: number) {
  const r = Math.round(v * 10) / 10
  const abs = Math.abs(r).toFixed(Number.isInteger(r) ? 0 : 1)
  return r < 0 ? `-${abs}` : abs
}

const credit: Scene = (g, rand) => {
  const W = g.cols
  const full = W >= 66 && g.rows >= 26
  const tiny = W < 46
  const lines = SCORE_LINES.map(([long, short]) =>
    full ? long : tiny ? short.replace(/^score ([+-]=)/, '$1') : short,
  )
  const L = lines.length
  const HEAD = 0.7
  const LINE = 0.38
  const DROP = 0.35
  const PER = 6.6
  const LAND = HEAD + L * LINE

  // Header and ledger on top, then the code, then the needle over the spread,
  // the axis and a line of text. Narrow plates scroll the code instead.
  const codeX = full ? 6 : 2
  const codeTop = full ? 4 : 2
  const codeRows = full ? L : clamp(g.rows - 10, 3, L)
  const needleY = codeTop + codeRows + (full ? 1 : 0)
  const axisY = g.rows - 2
  const noteY = g.rows - 1
  const barBottom = axisY - 1
  const barRows = barBottom - needleY

  // The spread, one column per slice of the score range.
  const colOf = (s: number) => clamp(Math.floor((s / 1000) * W), 0, W - 1)
  const column = new Float32Array(W)
  for (const [score, n] of SHARED_SCORES) column[colOf(score)] += n
  for (let b = 0; b < OTHER_SCORES_BY_TEN.length; b++) {
    const lo = b * 10
    const hi = lo + 10
    for (let c = Math.floor((lo / 1000) * W); c < W && (c * 1000) / W < hi; c++) {
      const overlap = Math.min(hi, ((c + 1) * 1000) / W) - Math.max(lo, (c * 1000) / W)
      if (overlap > 0) column[c] += (OTHER_SCORES_BY_TEN[b] * overlap) / 10
    }
  }
  let peak = 0
  for (const v of column) peak = Math.max(peak, v)
  const barHeight = (c: number) => (column[c] / peak) * barRows

  const plans = WALLETS.map((w) => {
    const count = w.deposit + w.borrow + w.repay + w.redeem + w.liquidated
    const ratio = w.deposit / (w.borrow + 1)
    const terms = [
      500,
      Math.min(w.usd, 200),
      Math.min(w.repay * 10, 150),
      -w.liquidated * 100,
      -Math.min(w.borrow * 5, 150),
      Math.min(w.days, 100),
      Math.min(count, 50),
      Math.min(ratio * 10, 100),
    ]
    const running: number[] = []
    let sum = 0
    for (const v of terms) running.push((sum += v))
    const score = clamp(sum, 0, 1000)
    running.push(score)
    const values = [
      ...terms.map((v, k) => (k === 0 ? points(v) : k === 3 || k === 4 ? `-${points(-v)}` : `+${points(v)}`)),
      points(score),
    ]

    // One letter per transaction, in a seeded order that opens on a deposit.
    const tx = [
      ...Array<string>(w.deposit).fill('d'),
      ...Array<string>(w.borrow).fill('b'),
      ...Array<string>(w.repay).fill('r'),
      ...Array<string>(w.redeem).fill('w'),
      ...Array<string>(w.liquidated).fill('x'),
    ]
    for (let i = tx.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[tx[i], tx[j]] = [tx[j], tx[i]]
    }
    const first = tx.indexOf('d')
    if (first > 0) [tx[0], tx[first]] = [tx[first], tx[0]]
    return { w, count, running, score, values, tx }
  })

  const LEDGER: Record<string, number> = { d: 0.85, b: 0.6, r: 0.85, w: 0.5, x: 1 }
  const legend = W >= 58
    ? [['d', 'deposit'], ['b', 'borrow'], ['r', 'repay'], ['w', 'redeem'], ['x', 'liquidated']]
    : [['d', 'dep'], ['b', 'borrow'], ['r', 'repay'], ['w', 'redeem'], ['x', 'liq']]

  return (t) => {
    g.clear()
    const s = t % (PER * plans.length)
    const p = plans[Math.floor(s / PER)]
    const u = s % PER

    // The wallet's address, resolving out of hex, and how many transactions.
    const id = p.w.id
    const resolved = Math.floor(clamp(u / 0.45) * id.length)
    g.text(0, 0, 'wallet', 0.5)
    for (let i = 0; i < id.length; i++) {
      const hex = id[i] === '.' ? '.' : '0123456789abcdef'[Math.floor(Math.random() * 16)]
      g.put(7 + i, 0, i < resolved ? id[i] : hex, i < resolved ? 0.95 : 0.4)
    }
    g.textEnd(W - 1, 0, `${p.count} ${p.count === 1 ? 'tx' : 'txs'}`, 0.5)

    // Its transactions as a tape, filling in.
    const more = p.tx.length > W ? ` +${p.tx.length - (W - 6)}` : ''
    const fits = more ? W - 6 : p.tx.length
    const shown = Math.floor(clamp(u / HEAD) * fits)
    for (let i = 0; i < shown; i++) g.put(i, 1, p.tx[i], LEDGER[p.tx[i]], p.tx[i] === 'x')
    if (more && shown === fits) g.text(fits, 1, more, 0.5)

    // The scoring function, evaluated a line at a time.
    const active = Math.floor((u - HEAD) / LINE)
    const into = u - HEAD - active * LINE
    const top = clamp(Math.min(active, L - 1) - codeRows + 2, 0, L - codeRows)
    if (full) g.text(2, codeTop - 1, 'def compute_credit_score(row):', 0.5)
    for (let r = 0; r < codeRows; r++) {
      const k = top + r
      const y = codeTop + r
      g.text(codeX, y, lines[k], k < active ? 0.62 : k === active ? 1 : 0.28)
      if (k === active) g.put(codeX - 2, y, '►', 1)
      if (k < active || (k === active && into > 0.18)) {
        const v = p.values[k]
        if (k === L - 1) g.text(W - v.length - 2, y, ` ${v} `, 1, true)
        else g.textEnd(W - 1, y, v, k === active ? 1 : 0.7)
      }
    }

    // The spread of every score, the landed wallet's column lit.
    const hit = colOf(p.score)
    const lit = u >= LAND + DROP
    for (let c = 0; c < W; c++) {
      const on = lit && c === hit
      const h = barHeight(c)
      const whole = Math.floor(h)
      const a = on ? 1 : 0.42
      for (let k = 0; k < whole; k++) g.put(c, barBottom - k, '█', a)
      if (h - whole >= 0.5 || (on && whole === 0)) g.put(c, barBottom - whole, '▄', a)
      else if (whole === 0 && column[c] > 0) g.put(c, barBottom, '.', 0.6)
    }

    // The needle, easing to each new running total. Off the scale it waits
    // at the edge, pointing the way the score went.
    if (active >= 0) {
      const k = Math.min(active, L - 1)
      const from = k === 0 ? 500 : p.running[k - 1]
      const e = active >= L ? 1 : easeInOut(into / 0.3)
      const v = lerp(from, p.running[k], e)
      const x = v < 0 ? 0 : v > 1000 ? W - 1 : colOf(v)
      const label = points(e < 1 ? Math.round(v) : v)
      if (v >= 0 && v <= 1000) for (let y = needleY + 1; y <= barBottom; y++) g.over(x, y, '│', 0.22)
      g.put(x, needleY, v < 0 ? '◄' : v > 1000 ? '►' : '▼', 1)
      if (x > W / 2) g.textEnd(x - 2, needleY, label, 0.9)
      else g.text(x + 2, needleY, label, 0.9)
    }

    // The wallet dropping onto its column.
    if (u >= LAND && !lit) {
      const k = (u - LAND) / DROP
      g.put(hit, lerp(needleY + 1, barBottom - Math.floor(barHeight(hit)), k * k), '█', 1)
    }

    for (let x = 0; x < W; x++) g.put(x, axisY, '─', 0.35)
    g.text(0, axisY, '0 ', 0.6)
    g.text(colOf(500) - 2, axisY, ' 500 ', 0.6)
    g.textEnd(W - 1, axisY, ' 1000', 0.6)
    if (lit && g.get(hit, axisY) === '─') g.put(hit, axisY, '┴', 1)

    // What the letters mean while it scores; where it stands once it lands.
    if (lit) {
      const note = p.w.note.slice(0, Math.floor((u - LAND - DROP) * 60))
      g.text(0, noteY, note.slice(0, W), 0.85)
    } else {
      let x = 0
      for (const [letter, word] of legend) {
        g.put(x, noteY, letter, LEDGER[letter], letter === 'x')
        g.text(x + 2, noteY, word, 0.35)
        x += word.length + 4
      }
    }
  }
}

/**
 * Ei-Gen: a prompt typed into a channel, then the speech it asked for drawn
 * out as a waveform and played back.
 */
const speech: Scene = (g) => {
  const prompts = ['good morning, server', 'the build is green', 'gg. rematch?']
  const cy = Math.round(g.rows * 0.56)
  const maxA = Math.max(2, Math.floor((g.rows - 6) / 2) - 1)
  const CYCLE = 7

  const amp = (x: number, seed: number) => {
    const n = noise(x * 0.11 + seed * 13.1, seed * 3.7)
    const syllable = Math.max(0, Math.sin(x * 0.36 + n * 4)) ** 0.8
    const word = noise(x * 0.06 + seed * 7.3, 5.1 + seed) > 0.34 ? 1 : 0.05
    const jitter = 0.45 + 0.55 * hash(x, 77 + seed)
    const edge = Math.min(1, x / 5, (g.cols - 2 - x) / 5)
    return clamp(syllable * word * jitter * (0.5 + 0.7 * n) * edge)
  }

  return (t) => {
    g.clear()
    const k = Math.floor(t / CYCLE)
    const s = t - k * CYCLE
    const prompt = `/speak ${prompts[k % prompts.length]}`
    const seed = k % prompts.length

    g.text(0, 0, '#general', 0.4)
    const typed = prompt.slice(0, Math.floor(s * 26))
    g.text(0, 1, `> ${typed}`, 0.9)
    if (s < 1.3 && Math.floor(t * 2.4) % 2 === 0) g.put(typed.length + 2, 1, '█', 0.9)

    const genStart = 1.3
    const genEnd = 4.2
    const head = s < genStart ? 0 : Math.floor(clamp((s - genStart) / (genEnd - genStart)) * (g.cols - 2))
    const play = s < genEnd ? -1 : Math.floor(clamp((s - genEnd) / 2.4) * (g.cols - 2))

    for (let x = 1; x < g.cols - 1; x++) {
      if (x > head) {
        g.put(x, cy, '·', 0.2)
        continue
      }
      const h = Math.round(amp(x, seed) * maxA)
      const played = x <= play
      const a = played ? 1 : 0.5
      if (h === 0) g.put(x, cy, '─', a * 0.7)
      for (let dy = -h; dy <= h; dy++) {
        g.put(x, cy + dy, '│', a * (1 - (Math.abs(dy) / (h + 1)) * 0.45))
      }
    }
    if (play >= 0 && play < g.cols - 2) {
      for (let y = cy - maxA - 1; y <= cy + maxA + 1; y++) g.put(play + 1, y, '│', 1)
    }

    const secs = s < genEnd ? '--' : String(Math.min(3, Math.floor((s - genEnd) / 0.8))).padStart(2, '0')
    if (s >= genEnd) g.text(0, g.rows - 1, `ei-gen: speech.mp3  00:${secs}`, 0.75)
    else if (s >= genStart) g.text(0, g.rows - 1, 'ei-gen: generating', 0.55)
  }
}

/**
 * Viz-ED: a fingertip tracing a letter in the air. Inside the stroke the trail
 * is solid; where it wanders out it turns to crosses, the green and red of the
 * real thing in a page without colour.
 */
const trace: Scene = (g) => {
  const W = g.cols * CELL_W
  const H = g.rows * CELL_H
  const L = Math.min(W * 0.62, (g.rows - 4) * CELL_H)
  const ox = (W - L * 0.78) / 2 - L * 0.11
  const oy = (H - L) / 2 + CELL_H * 0.5
  const stroke = L * 0.085

  const pts: [number, number][] = []
  const D = Math.PI / 180
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number) => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n
      pts.push([ox + (cx + r * Math.cos(a)) * L, oy + (cy + r * 0.98 * Math.sin(a)) * L])
    }
  }
  arc(0.5, 0.265, 0.235, -20 * D, -270 * D, 150)
  arc(0.5, 0.735, 0.235, -90 * D, 160 * D, 150)

  const dist = new Float32Array(g.cols * g.rows)
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.cols; x++) {
      const px = (x + 0.5) * CELL_W
      const py = (y + 0.5) * CELL_H
      let best = Infinity
      for (const [qx, qy] of pts) best = Math.min(best, (px - qx) ** 2 + (py - qy) ** 2)
      dist[y * g.cols + x] = Math.sqrt(best)
    }
  }

  const DRAW = 4.4
  const HOLD = 1.8

  return (t) => {
    g.clear()
    const s = t % (DRAW + HOLD)
    const p = clamp(s / DRAW)

    for (let i = 0; i < dist.length; i++) {
      if (dist[i] < stroke) g.put(i % g.cols, Math.floor(i / g.cols), '·', 0.4)
    }

    const end = Math.floor(p * (pts.length - 1))
    let inside = 0
    let total = 0
    let tip: [number, number] = [0, 0]
    for (let i = 0; i <= end; i++) {
      const [x0, y0] = pts[Math.max(0, i - 1)]
      const [x1, y1] = pts[Math.min(pts.length - 1, i + 1)]
      const nx = -(y1 - y0)
      const ny = x1 - x0
      const len = Math.hypot(nx, ny) || 1
      const wob = Math.sin(i * 0.13) * Math.sin(i * 0.041 + 1.3) * stroke * 1.25
      const px = pts[i][0] + (nx / len) * wob
      const py = pts[i][1] + (ny / len) * wob
      const cx = Math.floor(px / CELL_W)
      const cy = Math.floor(py / CELL_H)
      if (cx < 0 || cy < 0 || cx >= g.cols || cy >= g.rows) continue
      const ok = dist[cy * g.cols + cx] < stroke
      g.put(cx, cy, ok ? '█' : '×', ok ? 1 : 0.6)
      total++
      if (ok) inside++
      tip = [cx, cy]
    }

    if (s < DRAW) {
      const [x, y] = tip
      g.put(x - 2, y, '─', 0.7)
      g.put(x + 2, y, '─', 0.7)
      g.put(x, y - 1, '│', 0.7)
      g.put(x, y + 1, '│', 0.7)
      g.put(x, y, '@', 1)
    }

    const score = total ? Math.round((inside / total) * 100) : 0
    g.text(0, 0, 'trace: S', 0.75)
    g.textEnd(g.cols - 1, 0, `inside ${score}%`, 0.75)
    if (s >= DRAW) g.text(0, g.rows - 1, ' pass. next letter unlocked ', 1, true)
    else g.text(0, g.rows - 1, 'webcam 0  mediapipe', 0.4)
  }
}

/**
 * FaceClustering: scattered faces pulling together into people. Each person
 * gets a glyph instead of a colour; the faces HDBSCAN calls noise stay dots.
 */
const clusters: Scene = (g, rand) => {
  const K = 5
  const glyphs = ['o', 'x', '+', '*', '#']
  const W = g.cols * CELL_W
  const H = (g.rows - 3) * CELL_H
  const n = Math.round(clamp((g.cols * g.rows) / 30, 34, 120))
  const spread = Math.min(W, H) * 0.075

  const centers: [number, number][] = []
  for (let k = 0; k < K; k++) {
    let best: [number, number] = [0, 0]
    let bestD = -1
    for (let c = 0; c < 30; c++) {
      const cand: [number, number] = [W * (0.14 + rand() * 0.72), CELL_H * 2 + H * (0.16 + rand() * 0.68)]
      const d = Math.min(...centers.map(([x, y]) => Math.hypot(x - cand[0], y - cand[1])), Infinity)
      if (d > bestD) {
        bestD = d
        best = cand
      }
    }
    centers.push(best)
  }

  type Point = { k: number; sx: number; sy: number; cx: number; cy: number; phase: number }
  const points: Point[] = Array.from({ length: n }, (_, i) => {
    const k = rand() < 0.13 ? -1 : i % K
    const [x, y] = k >= 0 ? centers[k] : [0, 0]
    return {
      k,
      sx: 0,
      sy: 0,
      cx: k >= 0 ? x + gaussian(rand) * spread * 1.15 : W * rand(),
      cy: k >= 0 ? y + gaussian(rand) * spread * 0.8 : CELL_H * 2 + H * rand(),
      phase: rand() * 6.28,
    }
  })
  const scatter = () => {
    for (const p of points) {
      p.sx = W * (0.04 + rand() * 0.92)
      p.sy = CELL_H * 2 + H * (0.04 + rand() * 0.92)
    }
  }
  scatter()
  const sizes = Array.from({ length: K }, (_, k) => points.filter((p) => p.k === k).length)

  const CYCLE = 8
  let cycle = 0

  return (t) => {
    const c = Math.floor(t / CYCLE)
    if (c !== cycle) {
      cycle = c
      scatter()
    }
    const s = t - c * CYCLE
    const m = s < 1.3 ? 0 : s < 3.4 ? easeInOut((s - 1.3) / 2.1) : s < 6.4 ? 1 : 1 - easeInOut((s - 6.4) / 1.6)
    g.clear()

    for (const p of points) {
      const drift = (1 - m) * 6
      const x = lerp(p.sx, p.cx, m) + Math.sin(t * 0.9 + p.phase) * drift
      const y = lerp(p.sy, p.cy, m) + Math.cos(t * 0.7 + p.phase) * drift
      const glyph = p.k < 0 ? '·' : m > 0.55 ? glyphs[p.k] : '.'
      const a = p.k < 0 ? 0.4 : 0.55 + 0.45 * m
      g.put(x / CELL_W, y / CELL_H, glyph, a)
    }

    if (m === 1) {
      centers.forEach(([x, y], k) => {
        const w = (spread * 2.6) / CELL_W
        const h = (spread * 2) / CELL_H
        const bx = x / CELL_W - w / 2
        const by = y / CELL_H - h / 2
        g.corners(bx, by, w + 1, h + 1, 0.4)
        g.text(Math.round(bx), Math.round(by) - 1, `p${k + 1} ${sizes[k]}`, 0.85)
      })
    }

    g.text(0, 0, `faces ${n}`, 0.75)
    g.textEnd(g.cols - 1, 0, m === 1 ? `people ${K}` : 'people ?', m === 1 ? 0.95 : 0.4)
    g.text(0, g.rows - 1, 'arcface  faiss  hdbscan', 0.4)
  }
}

/**
 * The rover: a camera feed over Martian ground, an arrow sign on it, and the
 * detector boxing it and calling the direction. The arrow turns every few
 * seconds and the call follows.
 */
const detect: Scene = (g, rand) => {
  const horizon = Math.round(g.rows * 0.66)
  const ridge = Array.from({ length: g.cols }, (_, x) => horizon - Math.round(fbm(x * 0.05, 2.3) * 5))
  const rocks = Array.from({ length: Math.round(g.cols / 6) }, () => [
    Math.floor(rand() * g.cols),
    horizon + 1 + Math.floor(rand() * Math.max(1, g.rows - horizon - 3)),
  ])
  const PERIOD = 2.9

  return (t) => {
    g.clear()

    // Ground: dithered, thinning toward the horizon.
    for (let x = 0; x < g.cols; x++) {
      for (let y = ridge[x]; y < g.rows - 1; y++) {
        const d = (y - ridge[x]) / (g.rows - ridge[x])
        const v = fbm(x * 0.18 + t * 0.4, y * 0.35) * (0.4 + d)
        if (y === ridge[x]) g.put(x, y, '_', 0.55)
        else if (v > 0.42) g.put(x, y, v > 0.62 ? ':' : '.', 0.18 + d * 0.3)
      }
    }
    for (const [x, y] of rocks) g.put(x, y, '▄', 0.35)

    // Sensor noise.
    for (let i = 0; i < g.cols * g.rows * 0.015; i++) {
      g.over(Math.floor(Math.random() * g.cols), Math.floor(Math.random() * (g.rows - 1)), '.', 0.22)
    }

    const turn = Math.floor(t / PERIOD)
    const dir = turn % 2 === 0 ? 1 : -1
    const s = t - turn * PERIOD
    const Lc = Math.max(12, Math.round(g.cols * 0.3))
    const Hc = Math.max(5, Math.round((Lc * CELL_W * 0.5) / CELL_H))
    const ax = g.cols * 0.5 + Math.sin(t * 0.6) * g.cols * 0.07
    const ay = horizon - Hc / 2 - 3 + Math.sin(t * 1.3) * 0.6

    // The sign: a solid arrow.
    for (let y = Math.floor(ay - Hc / 2); y <= Math.ceil(ay + Hc / 2); y++) {
      for (let x = Math.floor(ax - Lc / 2); x <= Math.ceil(ax + Lc / 2); x++) {
        const u = ((x - ax) / (Lc / 2)) * dir
        const v = (y - ay) / (Hc / 2)
        const shaft = u >= -1 && u <= 0.2 && Math.abs(v) <= 0.34
        const head = u > 0.2 && u <= 1 && Math.abs(v) <= (1 - u) / 0.8
        if (shaft || head) g.put(x, y, '█', 1)
      }
    }

    const bx = ax - Lc / 2 - 2
    const by = ay - Hc / 2 - 1.5
    const bw = Lc + 5
    const bh = Hc + 4
    if (s < 0.45) {
      // Searching: the scan line sweeps before the box locks on.
      const sx = Math.floor((s / 0.45) * g.cols)
      for (let y = 1; y < g.rows - 1; y++) g.over(sx, y, '│', 0.4)
      g.text(0, g.rows - 1, 'searching', 0.5)
    } else {
      const conf = (0.95 + Math.sin(t * 7) * 0.01 + 0.005).toFixed(2)
      const label = ` ${dir > 0 ? 'right' : 'left'} ${conf} `
      g.box(bx, by, bw, bh, 0.95)
      g.text(Math.round(bx), Math.round(by) - 1, label, 1, true)
      g.text(0, g.rows - 1, `turn ${dir > 0 ? 'right' : 'left'}`, 0.9)
    }

    g.put(Math.floor(g.cols / 2), Math.floor((g.rows - 1) / 2), '+', 0.45)
    g.text(0, 0, 'cam0  yolov8', 0.6)
    g.textEnd(g.cols - 1, 0, 'ros', 0.4)
    g.textEnd(g.cols - 1, g.rows - 1, 'aruco 7', 0.4)
  }
}

/**
 * The team's rover, from a photograph of it (src/assets/rover.webp: cut out on
 * black, in grey, its red parts lifted so the gripper and the leg bands
 * carry). It is set the way the plates are set: the picture's outlines found
 * and drawn in - \ | / _ by the way they run, the surfaces between them in a
 * ramp by brightness, worked out afresh for whatever size the plate is. A
 * scan line sweeps down and resolves it, it holds, then it breaks up and the
 * scan runs again.
 */
const rover: Scene = (g) => {
  const LOOP = 10
  const SCAN = 2.4
  const BREAK = 9.2
  /** Two samples a pixel: the outlines are found finer than the cells. */
  const SX = CELL_W * 2
  const SY = CELL_H * 2
  const EDGE = 0.14
  const FILL = ' .:-=+*#%@'
  const DIRS = ['-', '\\', '|', '/']

  let box = { x: 0, y: 0, w: 0, h: 0 }
  let ch: string[] = []
  let al = new Float32Array(0)

  function build(px: Pixels) {
    const roomW = g.cols - 2
    const roomH = g.rows - 3
    const perRow = (px.w / px.h) * (CELL_H / CELL_W)
    let h = roomH
    let w = Math.round(h * perRow)
    if (w > roomW) {
      w = roomW
      h = Math.max(1, Math.round(w / perRow))
    }
    box = { x: Math.floor((g.cols - w) / 2), y: 1 + Math.floor((roomH - h) / 2), w, h }

    // The picture, resampled to SX × SY samples a cell.
    const W = w * SX
    const H = h * SY
    const img = new Float32Array(W * H)
    for (let y = 0; y < H; y++) {
      const fy = clamp(((y + 0.5) / H) * px.h - 0.5, 0, px.h - 1)
      const y0 = Math.floor(fy)
      const y1 = Math.min(px.h - 1, y0 + 1)
      const ty = fy - y0
      for (let x = 0; x < W; x++) {
        const fx = clamp(((x + 0.5) / W) * px.w - 0.5, 0, px.w - 1)
        const x0 = Math.floor(fx)
        const x1 = Math.min(px.w - 1, x0 + 1)
        const tx = fx - x0
        const top = lerp(px.v[y0 * px.w + x0], px.v[y0 * px.w + x1], tx)
        const bottom = lerp(px.v[y1 * px.w + x0], px.v[y1 * px.w + x1], tx)
        img[y * W + x] = lerp(top, bottom, ty) / 255
      }
    }

    // Softened a little, so the outlines are the shapes' and not the grain's.
    const K = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16]
    const pass = new Float32Array(W * H)
    const soft = new Float32Array(W * H)
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let v = 0
        for (let k = -2; k <= 2; k++) v += K[k + 2] * img[y * W + Math.min(W - 1, Math.max(0, x + k))]
        pass[y * W + x] = v
      }
    }
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let v = 0
        for (let k = -2; k <= 2; k++) v += K[k + 2] * pass[Math.min(H - 1, Math.max(0, y + k)) * W + x]
        soft[y * W + x] = v
      }
    }

    ch = new Array<string>(w * h).fill('')
    al = new Float32Array(w * h)
    const votes = [0, 0, 0, 0]
    for (let cy = 0; cy < h; cy++) {
      for (let cx = 0; cx < w; cx++) {
        let sum = 0
        let strong = 0
        let low = 0
        votes.fill(0)
        for (let yy = 0; yy < SY; yy++) {
          const y = cy * SY + yy
          for (let xx = 0; xx < SX; xx++) {
            const x = cx * SX + xx
            const i = y * W + x
            sum += img[i]
            if (x === 0 || y === 0 || x === W - 1 || y === H - 1) continue
            const gx = soft[i + 1] - soft[i - 1]
            const gy = soft[i + W] - soft[i - W]
            const m = Math.hypot(gx, gy)
            if (m <= EDGE) continue
            // The outline runs across the gradient; four ways to draw it.
            const run = (Math.atan2(gy, gx) + Math.PI / 2 + Math.PI) % Math.PI
            votes[Math.floor((run + Math.PI / 8) / (Math.PI / 4)) % 4] += m
            strong++
            low += yy
          }
        }
        const L = sum / (SX * SY)
        const i = cy * w + cx
        if (strong > SX * SY * 0.18) {
          const k = votes.indexOf(Math.max(...votes))
          // A level outline low in its cell sits on the baseline.
          ch[i] = k === 0 && low / strong / SY > 0.62 ? '_' : DIRS[k]
          al[i] = Math.min(1, 0.5 + L * 0.8)
        } else if (L > 0.06) {
          ch[i] = FILL[Math.min(FILL.length - 1, 1 + Math.floor(L * (FILL.length - 1)))]
          al[i] = 0.2 + L * 0.6
        }
      }
    }
  }

  const frame: Frame = (t) => {
    g.clear()
    if (!ch.length) return
    const s = t % LOOP
    const scanning = s < SCAN
    const reached = scanning ? Math.floor((s / SCAN) * (box.h + 1)) : box.h
    const gone = s > BREAK ? (s - BREAK) / (LOOP - BREAK) : 0
    const tick = Math.floor(t * 6)

    for (let r = 0; r < box.h; r++) {
      for (let c = 0; c < box.w; c++) {
        const i = r * box.w + c
        if (!ch[i]) continue
        const x = box.x + c
        const y = box.y + r
        if (r > reached) {
          // Not reached yet: only where something is.
          if ((c + r) % 2 === 0) g.put(x, y, '.', 0.1)
        } else if (r === reached) {
          g.put(x, y, ch[i], 1)
        } else if (hash(c, r) >= gone) {
          g.put(x, y, ch[i], hash(c * 7 + tick, r) > 0.996 ? 1 : al[i])
        }
      }
    }

    if (scanning) {
      for (let x = 0; x < g.cols; x++) g.over(x, box.y + reached, '─', 0.3)
    }
    const pct = scanning ? Math.round((s / SCAN) * 100) : 100
    g.text(0, 0, 'team aurora', 0.6)
    g.text(0, g.rows - 1, `scan ${String(pct).padStart(3, ' ')}%`, scanning ? 0.9 : 0.5)
  }

  frame.ready = loadPixels(roverUrl).then((px) => {
    if (px) build(px)
  })
  return frame
}

/**
 * Research: a PM2.5 field drifting with the wind, stepped forward an hour at a
 * time to the sixteen-hour horizon the model forecasts, then back to now.
 */
const forecast: Scene = (g) => {
  const CYCLE = 10
  const sources = [
    [0.3, 0.55],
    [0.62, 0.38],
  ]

  return (t) => {
    g.clear()
    const s = t % CYCLE
    const hour = Math.min(16, Math.floor((s / (CYCLE - 1.2)) * 17))
    const tau = hour * 0.22

    for (let y = 1; y < g.rows - 1; y++) {
      for (let x = 0; x < g.cols; x++) {
        const X = (x * CELL_W) / 120
        const Y = (y * CELL_H) / 120
        let v = fbm(X - tau * 1.1, Y + tau * 0.35)
        for (const [sx, sy] of sources) {
          const dx = x / g.cols - sx - tau * 0.05
          const dy = y / g.rows - sy + tau * 0.015
          v += Math.exp(-(dx * dx * 26 + dy * dy * 40)) * 0.45
        }
        v = clamp((v - 0.42) * 1.9)
        // Isolines at four levels, brighter than the fill between them, the
        // way a forecast map draws its contours.
        const band = (v * 4) % 1
        if (v > 0.1 && band < 0.09) g.put(x, y, '+', 0.95)
        else if (v > 0.06) g.put(x, y, ramp(v * 0.9), 0.15 + v * 0.7)
        else if (x % 6 === 0 && y % 3 === 0) g.put(x, y, '·', 0.2)
      }
    }

    g.text(0, 0, 'pm2.5', 0.85)
    g.text(6, 0, 'µg/m³', 0.4)
    g.text(g.cols - 7, 0, ` t+${String(hour).padStart(2, '0')}h `, 1, true)
    const legend = RAMP.slice(1)
    g.text(0, g.rows - 1, 'low', 0.45)
    g.text(4, g.rows - 1, legend, 0.8)
    g.text(5 + legend.length, g.rows - 1, 'high', 0.45)
    g.textEnd(g.cols - 1, g.rows - 1, 'convlstm', 0.4)
  }
}

/**
 * Payoda: a requirements document turning into a backlog. Epics and their
 * stories are written out line by line, and the four levels of tracking the
 * dashboard keeps fill in underneath.
 */
const backlog: Scene = (g) => {
  const tree: [number, string, string?][] = [
    [0, 'EPIC-1 onboarding'],
    [1, 'sign up with work email', '3'],
    [1, 'invite the team', '2'],
    [1, 'first-run tour', '5'],
    [0, 'EPIC-2 budgets'],
    [1, 'set a project budget', '3'],
    [1, 'alert at 80% spend', '2'],
    [0, 'EPIC-3 reporting'],
    [1, 'weekly status digest', '5'],
    [1, 'export to pdf', '1'],
    [0, 'EPIC-4 integrations'],
    [1, 'sync issues from jira', '8'],
    [1, 'post updates to slack', '3'],
    [1, 'link github pull requests', '5'],
  ]
  const levels = ['project', 'backlog', 'epics', 'stories']
  const bars = g.rows >= 24 ? levels.length * 2 : 0
  // Each epic opens with a blank row; keep only the lines that fit.
  const room = g.rows - 4 - bars
  const rowOf: number[] = []
  let row = 0
  for (let i = 0; i < tree.length; i++) {
    if (tree[i][0] === 0 && i > 0) row++
    if (row >= room) break
    rowOf.push(row++)
  }
  const lines = tree.slice(0, rowOf.length)
  const RATE = 3.2
  const HOLD = 2.4
  const cycle = lines.length / RATE + HOLD

  return (t) => {
    g.clear()
    const s = t % cycle
    const shown = Math.min(lines.length, s * RATE)

    g.text(0, 0, '> requirements.pdf → backlog', 0.85)

    for (let i = 0; i < Math.floor(shown) + 1 && i < lines.length; i++) {
      const [depth, label, points] = lines[i]
      const lastChild = depth === 1 && (lines[i + 1]?.[0] ?? 0) === 0
      const branch = depth === 0 ? '├─ ' : `│  ${lastChild ? '└─' : '├─'} `
      const partial = i === Math.floor(shown) ? (shown % 1) * 1.4 : 1
      const text = (depth === 1 ? `story: ${label}` : label).slice(0, Math.ceil(partial * (label.length + 7)))
      const y = 2 + rowOf[i]
      g.text(0, y, branch, 0.35)
      g.text(branch.length, y, text, depth === 0 ? 1 : 0.7)
      if (points && partial >= 1) g.textEnd(g.cols - 1, y, `${points} pts`, 0.45)
    }

    if (bars) {
      const y0 = g.rows - bars
      const width = g.cols - 14
      levels.forEach((level, i) => {
        const fill = clamp((shown / lines.length) * (1.15 - i * 0.12))
        const full = Math.round(fill * width)
        const y = y0 + i * 2
        g.text(0, y, level, 0.5)
        for (let x = 0; x < width; x++) g.put(9 + x, y, x < full ? '▄' : '·', x < full ? 0.85 : 0.25)
        g.textEnd(g.cols - 1, y, `${Math.round(fill * 100)}%`, 0.6)
      })
    }

    const synced = shown >= lines.length
    g.text(0, g.rows - 2 - bars, synced ? ' jira  slack  github  synced ' : 'agent: drafting', synced ? 1 : 0.5, synced)
  }
}

/**
 * Rhodnet: an event's photos going through face recognition. The scan moves
 * thumbnail by thumbnail; each processed one shows the faces it found, and the
 * person being searched for is marked out.
 */
const gallery: Scene = (g, rand) => {
  const tw = 9
  const th = 5
  const across = Math.max(2, Math.floor((g.cols + 1) / (tw + 1)))
  const down = Math.max(2, Math.floor((g.rows - 3 + 1) / (th + 1)))
  const n = across * down
  const left = Math.floor((g.cols - (across * (tw + 1) - 1)) / 2)
  const photos = Array.from({ length: n }, () => {
    const faces = 1 + Math.floor(rand() * 3)
    return Array.from({ length: faces }, () => ({
      x: 1 + Math.floor(rand() * (tw - 2)),
      y: 1 + Math.floor(rand() * (th - 2)),
      match: rand() < 0.22,
    }))
  })
  const RATE = 9
  const HOLD = 2
  const cycle = n / RATE + HOLD
  const TOTAL = 2048

  return (t) => {
    g.clear()
    const s = t % cycle
    const done = Math.min(n, Math.floor(s * RATE))
    let matches = 0

    for (let i = 0; i < n; i++) {
      const x = left + (i % across) * (tw + 1)
      const y = 2 + Math.floor(i / across) * (th + 1)
      const scanning = i === done && done < n
      if (i > done) {
        for (let yy = 1; yy < th - 1; yy++) {
          for (let xx = 1; xx < tw - 1; xx++) if ((xx + yy + i) % 3 === 0) g.put(x + xx, y + yy, '░', 0.25)
        }
        g.box(x, y, tw, th, 0.2)
        continue
      }
      g.box(x, y, tw, th, scanning ? 1 : 0.45)
      if (scanning) continue
      for (const face of photos[i]) {
        if (face.match) {
          matches++
          g.put(x + face.x, y + face.y, '■', 1, false)
          g.put(x + face.x - 1, y + face.y, '[', 0.9)
          g.put(x + face.x + 1, y + face.y, ']', 0.9)
        } else g.put(x + face.x, y + face.y, '■', 0.4)
      }
    }

    const images = Math.round((done / n) * TOTAL)
    g.text(0, 0, `images ${images.toLocaleString('en-US')}/${TOTAL.toLocaleString('en-US')}`, 0.85)
    g.textEnd(g.cols - 1, 0, 'cuda', 0.45)
    const row = g.rows - 1
    if (done >= n) g.text(0, row, ` ${matches} matches  37% faster `, 1, true)
    else g.text(0, row, 'deepface: matching', 0.5)
  }
}

/**
 * Chess: Morphy's Opera Game (Paris, 1858) replayed on a board of characters,
 * the moves written out beside it as they are played, through to mate on
 * move 17. White pieces are knocked out of solid cells; black ones are plain.
 */
const OPERA_GAME: [string, string][] = [
  ['e2e4', 'e4'], ['e7e5', 'e5'], ['g1f3', 'Nf3'], ['d7d6', 'd6'],
  ['d2d4', 'd4'], ['c8g4', 'Bg4'], ['d4e5', 'dxe5'], ['g4f3', 'Bxf3'],
  ['d1f3', 'Qxf3'], ['d6e5', 'dxe5'], ['f1c4', 'Bc4'], ['g8f6', 'Nf6'],
  ['f3b3', 'Qb3'], ['d8e7', 'Qe7'], ['b1c3', 'Nc3'], ['c7c6', 'c6'],
  ['c1g5', 'Bg5'], ['b7b5', 'b5'], ['c3b5', 'Nxb5'], ['c6b5', 'cxb5'],
  ['c4b5', 'Bxb5+'], ['b8d7', 'Nbd7'], ['e1c1', 'O-O-O'], ['a8d8', 'Rd8'],
  ['d1d7', 'Rxd7'], ['d8d7', 'Rxd7'], ['h1d1', 'Rd1'], ['e7e6', 'Qe6'],
  ['b5d7', 'Bxd7+'], ['f6d7', 'Nxd7'], ['b3b8', 'Qb8+'], ['d7b8', 'Nxb8'],
  ['d1d8', 'Rd8#'],
]

const chess: Scene = (g) => {
  const PLY = 0.85
  const SLIDE = 0.3
  const HOLD = 3.6
  const total = OPERA_GAME.length * PLY + HOLD
  const LIST = 16

  // Squares about as wide as they are tall, as big as fit beside the list.
  const SIZES: [number, number][] = [[8, 5], [6, 4], [5, 3], [3, 2], [3, 1]]
  const fits = (w: number, h: number, list: boolean) =>
    8 * h + 1 <= g.rows && 2 + 8 * w + (list ? 2 + LIST : 0) <= g.cols
  let list = true
  let size = SIZES.find(([w, h]) => fits(w, h, true))
  if (!size) {
    list = false
    size = SIZES.find(([w, h]) => fits(w, h, false)) ?? [3, 1]
  }
  const [sw, sh] = size
  const blockW = 2 + 8 * sw + (list ? 2 + LIST : 0)
  const x0 = Math.floor((g.cols - blockW) / 2) + 2
  const y0 = Math.max(0, Math.floor((g.rows - (8 * sh + 1)) / 2))
  const listX = x0 + 8 * sw + 2

  const sq = (s: string) => (Number(s[1]) - 1) * 8 + (s.charCodeAt(0) - 97)
  const start: (string | null)[] = new Array(64).fill(null)
  for (let f = 0; f < 8; f++) {
    start[f] = `w${'RNBQKBNR'[f]}`
    start[8 + f] = 'wP'
    start[48 + f] = 'bP'
    start[56 + f] = `b${'RNBQKBNR'[f]}`
  }
  const moves = OPERA_GAME.map(([uci]) => ({
    from: sq(uci.slice(0, 2)),
    to: sq(uci.slice(2, 4)),
    // The one castle in the game: the rook comes across with the king.
    rook: uci === 'e1c1' ? [sq('a1'), sq('d1')] : null,
  }))
  const boards = [start]
  for (const m of moves) {
    const next = boards[boards.length - 1].slice()
    next[m.to] = next[m.from]
    next[m.from] = null
    if (m.rook) {
      next[m.rook[1]] = next[m.rook[0]]
      next[m.rook[0]] = null
    }
    boards.push(next)
  }

  const centre = (i: number) => ({
    x: x0 + (i % 8) * sw + Math.floor(sw / 2),
    y: y0 + (7 - Math.floor(i / 8)) * sh + Math.floor(sh / 2),
  })
  const piece = (p: string, x: number, y: number, inv = false) => {
    if (p[0] === 'w') g.put(x, y, p[1], 0.95, !inv)
    else g.put(x, y, p[1], 1, inv)
  }

  return (t) => {
    g.clear()
    const s = t % total
    const k = Math.min(moves.length, Math.floor(s / PLY))
    const into = s - k * PLY
    const playing = k < moves.length
    const sliding = playing && into < SLIDE

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        if ((r + f) % 2) continue
        for (let y = 0; y < sh; y++)
          for (let x = 0; x < sw; x++) g.put(x0 + f * sw + x, y0 + (7 - r) * sh + y, '░', 0.3)
      }
      g.put(x0 - 2, y0 + (7 - r) * sh + Math.floor(sh / 2), String(r + 1), 0.35)
    }
    for (let f = 0; f < 8; f++) g.put(x0 + f * sw + Math.floor(sw / 2), y0 + 8 * sh, 'abcdefgh'[f], 0.35)

    // The last move: where it came from, and brackets round where it went.
    const last = sliding ? k - 1 : playing ? k : moves.length - 1
    if (last >= 0) {
      const from = centre(moves[last].from)
      const to = centre(moves[last].to)
      g.put(from.x, from.y, '·', 0.5)
      g.put(to.x - 1, to.y, '[', 0.7)
      g.put(to.x + 1, to.y, ']', 0.7)
    }

    const board = sliding ? boards[k] : boards[playing ? k + 1 : k]
    const moving = sliding ? [moves[k].from, ...(moves[k].rook ? [moves[k].rook[0]] : [])] : []
    const mated = !playing && Math.floor(t * 3) % 2 === 0
    board.forEach((p, i) => {
      if (!p || moving.includes(i)) return
      const { x, y } = centre(i)
      piece(p, x, y, mated && p === 'bK')
    })
    if (sliding) {
      const e = easeInOut(into / SLIDE)
      const slide = (from: number, to: number) => {
        const a = centre(from)
        const b = centre(to)
        piece(boards[k][from]!, Math.round(lerp(a.x, b.x, e)), Math.round(lerp(a.y, b.y, e)))
      }
      slide(moves[k].from, moves[k].to)
      if (moves[k].rook) slide(moves[k].rook[0], moves[k].rook[1])
    }

    if (!list) return
    // The score sheet, newest move at the bottom, scrolling once it is full.
    const played = playing ? k + 1 : moves.length
    const rowsFree = 8 * sh + 1
    const sheet: { y: number; n: number }[] = []
    const lines = Math.ceil(played / 2) + (playing ? 0 : 1)
    const first = Math.max(0, lines - rowsFree)
    for (let n = first; n < lines; n++) sheet.push({ y: y0 + n - first, n })
    for (const { y, n } of sheet) {
      if (n === Math.ceil(moves.length / 2)) {
        g.text(listX, y, '1-0', 1, true)
        continue
      }
      g.text(listX, y, `${n + 1}.`.padStart(3), 0.4)
      for (const side of [0, 1]) {
        const ply = n * 2 + side
        if (ply >= played) break
        g.text(listX + 4 + side * 7, y, OPERA_GAME[ply][1], ply === played - 1 && playing ? 1 : 0.62)
      }
    }
  }
}

/**
 * Badminton, side on: two players and the net, the shuttle flying a rally of
 * serve, clear, clear, drop, lift and smash until the smash lands and the
 * point is scored. The shot is called along the bottom as it is played.
 */
const RALLY: { name: string; dur: number; to: 'front' | 'back' | 'floor'; arc: 'low' | 'high' | 'flat' }[] = [
  { name: 'serve', dur: 0.95, to: 'front', arc: 'low' },
  { name: 'clear', dur: 1.35, to: 'back', arc: 'high' },
  { name: 'clear', dur: 1.35, to: 'back', arc: 'high' },
  { name: 'drop', dur: 1.05, to: 'front', arc: 'low' },
  { name: 'lift', dur: 1.25, to: 'back', arc: 'high' },
  { name: 'smash', dur: 0.4, to: 'floor', arc: 'flat' },
]

const badminton: Scene = (g) => {
  const floorY = g.rows - 3
  const feetY = floorY - 1
  const netX = Math.floor(g.cols / 2)
  // Players drawn in blocks where the plate is tall enough, as sticks where not.
  const big = g.rows >= 20
  const netTop = floorY - (big ? 5 : 3)
  const PAUSE = 1.5
  const RALLIES = 6
  const rallyT = RALLY.reduce((sum, shot) => sum + shot.dur, 0) + PAUSE

  // Places on each side: 0 is the left player, facing right; 1 the right.
  const mirror = (x: number, side: number) => (side ? g.cols - 1 - x : x)
  const spot = (where: 'back' | 'mid' | 'front' | 'serve', side: number) =>
    mirror(Math.round(g.cols * { back: 0.12, mid: 0.25, front: 0.38, serve: 0.31 }[where]), side)
  const facing = (side: number) => (side ? -1 : 1)

  type Leg = { hitter: number; from: number[]; to: number[]; land: number }
  const legsFor = (server: number) => {
    const out: Leg[] = []
    let x = [spot(server ? 'mid' : 'serve', 0), spot(server ? 'serve' : 'mid', 1)]
    RALLY.forEach((shot, i) => {
      const hitter = (server + i) % 2
      const other = 1 - hitter
      const to = x.slice()
      const target = spot(shot.to === 'floor' ? 'mid' : shot.to, other)
      // The smash beats the lunge: the receiver gets most of the way there.
      to[other] = shot.to === 'floor' ? Math.round(lerp(x[other], target + 3 * facing(other), 0.5)) : target
      to[hitter] = spot('mid', hitter)
      out.push({ hitter, from: x, to, land: target })
      x = to
    })
    return out
  }
  const plans = [legsFor(0), legsFor(1)]

  const MIRROR: Record<string, string> = { '/': '\\', '\\': '/', '▐': '▌', '▌': '▐' }
  const figure = (x: number, side: number, swing: boolean, lift: number) => {
    const d = facing(side)
    const y = feetY - lift
    const put = (dx: number, dy: number, c: string) =>
      g.put(x + dx * d, y + dy, d > 0 ? c : (MIRROR[c] ?? c), 1)
    const top = big ? -5 : -3
    for (let dy = top; dy <= 0; dy++) for (let dx = -2; dx <= 4; dx++) g.put(x + dx * d, y + dy, ' ')
    if (big) {
      // Head, shoulders, a body, legs apart; the racket up and back, or
      // brought through level with the chest on the hit.
      put(0, -5, '█')
      put(-1, -4, '▐')
      put(0, -4, '█')
      put(1, -4, '▌')
      put(0, -3, '█')
      put(0, -2, '█')
      for (const dy of [-1, 0]) {
        put(-1, dy, '▐')
        put(1, dy, '▌')
      }
      if (swing) {
        put(2, -4, '─')
        put(3, -4, 'O')
      } else {
        put(2, -5, '/')
        put(3, -6, 'O')
      }
      return
    }
    put(0, -3, 'o')
    put(0, -2, '|')
    put(-1, -2, '/')
    put(0, -1, '|')
    put(-1, 0, '/')
    put(1, 0, '\\')
    if (swing) {
      put(1, -2, '─')
      put(2, -2, 'O')
    } else {
      put(1, -2, '/')
      put(2, -3, 'O')
    }
  }
  const racket = (x: number, side: number, swing: boolean, lift: number) => ({
    x: x + (big ? 3 : 2) * facing(side),
    y: feetY - lift - (big ? (swing ? 4 : 6) : swing ? 2 : 3),
  })

  return (t) => {
    g.clear()
    const s = t % (rallyT * RALLIES)
    const rally = Math.floor(s / rallyT)
    const server = rally % 2
    const legs = plans[server]
    let u = s - rally * rallyT

    // Which shot is in the air, and how far along.
    let i = 0
    while (i < RALLY.length && u >= RALLY[i].dur) u -= RALLY[i++].dur
    const done = i >= RALLY.length
    const leg = legs[Math.min(i, RALLY.length - 1)]
    const shot = RALLY[Math.min(i, RALLY.length - 1)]
    const k = done ? 1 : u / shot.dur
    const move = easeInOut(clamp(k / 0.8))
    const xs = [0, 1].map((p) => Math.round(lerp(leg.from[p], leg.to[p], move)))
    const smashing = shot.name === 'smash' && !done

    // Court: floor, lines, and the net.
    for (let x = 0; x < g.cols; x++) g.put(x, floorY, '─', 0.45)
    for (const x of [spot('back', 0) - 3, spot('front', 0) + 2, spot('front', 1) - 2, spot('back', 1) + 3])
      g.put(x, floorY, '┴', 0.6)
    for (let y = netTop + 1; y < floorY; y++) g.put(netX, y, '│', 0.75)
    g.put(netX, netTop, '┬', 0.9)
    g.put(netX, floorY, '┴', 0.9)

    for (const p of [0, 1]) {
      const hitting = p === leg.hitter && !done && u < 0.22
      figure(xs[p], p, hitting, smashing && p === leg.hitter ? 1 : 0)
    }

    // The shuttle along its arc, slowing as it goes, a fading trail behind.
    if (!done) {
      const start = racket(leg.from[leg.hitter], leg.hitter, true, shot.name === 'smash' ? 1 : 0)
      const other = 1 - leg.hitter
      const end = shot.to === 'floor' ? { x: leg.land, y: floorY - 1 } : racket(leg.to[other], other, false, 0)
      const apex = shot.arc === 'high' ? (start.y + end.y) / 2 - 1 : shot.arc === 'low' ? Math.max(2, (start.y + end.y) / 2 - (netTop - 3)) : 0
      const at = (v: number) => {
        v = clamp(v)
        const along = shot.arc === 'flat' ? v : 1 - (1 - v) ** 1.6
        return { x: lerp(start.x, end.x, along), y: lerp(start.y, end.y, v) - 4 * apex * v * (1 - v) }
      }
      for (let j = 6; j >= 1; j--) {
        const p = at(k - j * 0.035)
        g.over(p.x, p.y, '·', 0.55 - j * 0.07)
      }
      const p = at(k)
      g.put(p.x, p.y, '▪', 1)
    } else {
      // Where the smash came down.
      const fade = u / PAUSE
      if (fade < 0.35) g.text(leg.land - 1, floorY - 1, '\\|/', 1)
      else g.put(leg.land, floorY - 1, '▪', 0.8)
    }

    // The call, and the score once the point is won.
    // The receiver wins every rally here, and the winner serves the next, so
    // even rallies go right and odd ones left.
    const after = (n: number) => (n < 0 ? [0, 0] : [Math.floor((n + 1) / 2), Math.floor(n / 2) + 1])
    const score = after(done ? rally : rally - 1)
    const call = done ? 'point' : shot.name
    g.text(0, g.rows - 1, call.slice(0, Math.floor(u * 30) + 1), done ? 1 : 0.85)
    const board = ` ${score[0]} - ${score[1]} `
    g.text(g.cols - board.length, g.rows - 1, board, 1, done)
  }
}

/**
 * Drawing: a sphere study in graphite, the way it is taught. The outline goes
 * round, the light and the terminator are found, then hatching, cross-hatching
 * and the core shadow are laid in pass over pass, the reflected light left
 * paler, and last the cast shadow on the ground. Then the page is wiped.
 */
const drawing: Scene = (g) => {
  const W = g.cols * CELL_W
  const H = g.rows * CELL_H
  const R = Math.min(W * 0.25, H * 0.33)
  const cx = W * 0.42
  const cy = H * 0.44
  const groundY = cy + R
  const L = (() => {
    const v = [-0.55, -0.62, 0.56]
    const n = Math.hypot(...v)
    return v.map((c) => c / n)
  })()
  const smooth = (a: number, b: number, v: number) => {
    const k = clamp((v - a) / (b - a))
    return k * k * (3 - 2 * k)
  }

  const STEPS = [
    { name: 'outline', at: 0 },
    { name: 'light and terminator', at: 1.8 },
    { name: 'hatching', at: 2.7 },
    { name: 'cross-hatching', at: 3.9 },
    { name: 'core shadow', at: 4.9 },
    { name: 'cast shadow', at: 5.7 },
    { name: 'finished', at: 6.7 },
  ]
  const WIPE = 9
  const TOTAL = 9.7

  type Mark = { x: number; y: number; ch: string; a: number; at: number }
  const marks: Mark[] = []
  const terminator: { x: number; y: number }[] = []
  const passes: [number, number, number, string, number][] = [
    // from, to (seconds), darkness needed, mark, alpha
    [2.7, 3.9, 0.12, '.', 0.45],
    [2.7, 3.9, 0.3, '/', 0.6],
    [3.9, 4.9, 0.52, 'x', 0.75],
    [4.9, 5.7, 0.78, '#', 0.9],
  ]
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.cols; x++) {
      const px = (x + 0.5) * CELL_W
      const py = (y + 0.5) * CELL_H
      const nx = (px - cx) / R
      const ny = (py - cy) / R
      const rr = nx * nx + ny * ny
      const jitter = hash(x, y) * 0.08
      if (rr < 0.92) {
        const nz = Math.sqrt(1 - rr)
        const lit = nx * L[0] + ny * L[1] + nz * L[2]
        // Lit side shades off towards the terminator; past it the core shadow
        // is darkest, and the far edge picks up light bounced off the ground.
        const dark = lit > 0 ? 0.62 * (1 - lit) ** 1.4 : 0.98 - 0.36 * smooth(-0.2, -0.75, lit)
        if (Math.abs(lit) < 0.08) terminator.push({ x, y })
        // Each pass is laid in as a sweep across the sphere, top left first.
        const across = clamp(((nx + 1) + (ny + 1)) / 4 * 0.92 + jitter)
        for (const [from, to, need, ch, a] of passes) {
          if (dark >= need) marks.push({ x, y, ch, a, at: from + across * (to - from) })
        }
      } else if (py > groundY - R * 0.25) {
        // The cast shadow: an ellipse off to the side away from the light.
        const ex = (px - (cx + R * 0.62)) / (R * 1.25)
        const ey = (py - (groundY + R * 0.02)) / (R * 0.2)
        const e = ex * ex + ey * ey
        if (e < 1 && rr > 1.02) {
          const dark = 0.98 - 0.55 * e - 0.25 * clamp((px - cx) / (R * 2.4))
          const ch = dark > 0.78 ? '#' : dark > 0.55 ? 'x' : dark > 0.32 ? '/' : '.'
          marks.push({ x, y, ch, a: dark > 0.78 ? 0.9 : 0.65, at: 5.7 + (x / g.cols) * 0.9 + jitter })
        }
      }
    }
  }
  marks.sort((a, b) => a.at - b.at)

  // The outline as a contour: each cell on the circle gets the stroke that
  // follows the curve there.
  const outline: { x: number; y: number; ch: string; at: number }[] = []
  const seen = new Set<number>()
  const steps = Math.ceil((2 * Math.PI * R) / 3)
  for (let i = 0; i <= steps; i++) {
    const th = Math.PI * 1.15 + (i / steps) * Math.PI * 2
    const x = Math.floor((cx + Math.cos(th) * R) / CELL_W)
    const y = Math.floor((cy + Math.sin(th) * R) / CELL_H)
    if (seen.has(y * g.cols + x)) continue
    seen.add(y * g.cols + x)
    const tangent = ((Math.atan2(Math.cos(th) * CELL_W, -Math.sin(th) * CELL_H) * 180) / Math.PI + 360) % 180
    const ch = tangent < 22 || tangent >= 158 ? '-' : tangent < 68 ? '\\' : tangent < 112 ? '|' : '/'
    outline.push({ x, y, ch, at: 0.1 + (i / steps) * 1.5 })
  }
  const groundRow = Math.min(g.rows - 3, Math.round(groundY / CELL_H))

  const pencil = (x: number, y: number) => {
    for (let k = 1; k <= 3; k++) g.put(x + k, y - k, '▞', 0.95)
  }

  return (t) => {
    g.clear()
    const s = t % TOTAL
    let tip: { x: number; y: number } | null = null

    // The ground, sketched in lightly once the outline is round.
    for (let x = 0; x < g.cols; x++) {
      if (s > 1.5 + (x / g.cols) * 0.4 && hash(x, 7) > 0.2) g.put(x, groundRow, '_', 0.28)
    }
    for (const o of outline) {
      if (s < o.at) {
        tip ??= o
        continue
      }
      g.put(o.x, o.y, o.ch, 0.85)
    }
    if (s > 1.8) {
      const show = clamp((s - 1.8) / 0.8)
      terminator.forEach((p, i) => {
        if (i / terminator.length < show) g.over(p.x, p.y, '.', 0.5)
      })
      // Where the light comes from.
      const lx = Math.max(1, Math.round((cx - R * 1.45) / CELL_W))
      const ly = Math.max(1, Math.round((cy - R * 1.2) / CELL_H))
      g.put(lx, ly, '+', 0.8)
      for (let k = 1; k <= 2; k++) if (show > k / 3) g.put(lx + k, ly + k, '\\', 0.4)
    }
    let latest: Mark | null = null
    for (const m of marks) {
      if (m.at > s) break
      g.put(m.x, m.y, m.ch, m.a)
      latest = m
    }
    if (!tip && latest && s < STEPS[6].at) tip = latest

    // The wipe: the page cleared from left to right before it starts again.
    if (s > WIPE) {
      const edge = Math.floor(((s - WIPE) / (TOTAL - WIPE - 0.1)) * (g.cols + 4))
      for (let y = 0; y < g.rows; y++) for (let x = 0; x < Math.min(g.cols, edge); x++) g.put(x, y, ' ')
      if (edge < g.cols) for (let y = 0; y < g.rows - 1; y++) g.put(edge, y, '│', 0.25)
    }

    if (tip && s < WIPE) pencil(tip.x, tip.y)
    else if (s < WIPE) pencil(g.cols - 6, g.rows - 3)

    const step = [...STEPS].reverse().find((st) => s >= st.at)!
    const row = g.rows - 1
    for (let x = 0; x < g.cols; x++) g.put(x, row, ' ')
    if (s < WIPE) g.text(0, row, step.name.slice(0, Math.floor((s - step.at) * 30) + 1), 0.85)
  }
}

/**
 * Formula 1: a Ferrari at speed, side on, the camera tracking it the way an
 * onboard shot does. The circuit streams past behind and in front, the wheels
 * turn, the rev lights fill and the gears climb out of a slow corner, DRS
 * opens the rear wing down the straight, sparks come off the floor at the top
 * of it, and then it brakes for the next corner and does it again.
 *
 * The car is drawn from a modern F1 car's proportions (5.6 m long, 3.6 m
 * wheelbase, 0.72 m wheels) in half blocks, at four sizes; `open` is the same
 * car with the DRS flap open. Hubs and the number's place are in cells.
 */
const F1_CARS: {
  hubs: [number, number][]
  rim: [number, number]
  number: [number, number]
  shut: string[]
  open: string[]
}[] = [
  {
    hubs: [[14.5, 8.17], [86.5, 8.17]],
    rim: [3.2, 2.04],
    number: [39, 6],
    shut: [
      ' ████████                                    ▄▄▄▄▄▄▄▄  ▄▄▄▄▄▄▄▄▄',
      '█████████                                   ▄███████  ▀▀▀▀▀▀▀▀▀▀▀█',
      '█████████                                 ▄████████████  ▄███▄   ▀█▄',
      '█████████   ▄▄▄▄▄▄                    ▄▄▄███████████████ █████    ▀█▄               ▄▄▄▄▄▄',
      '████████  ▄████████▄            ▄▄▄███████████████████████████▄▄▄▄▄▄█             ▄████████▄',
      '     ██▀ ███▀    ▀███   ▄▄▄▄▄████████████████████████████████████████████▄▄▄     ███▀    ▀███',
      '     ██ ██▀        ▀██ ███████████████████████████████████████████████  ███████ ██▀        ▀██',
      '     ██ ██    ██    ██ ███████████████████████████████████████████████▄▄███████ ██    ██    ██',
      '      █ ██    ▀▀    ██ ████████████████████▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀               ▀▀▀▀█ ██    ▀▀    ██ ▄▄▄▄▄▄▄▄▄▄▄▄▄▄',
      '      █ ███        ███ █████████████▀▀▀▀                                      █ ███        ███ ███████████████▄',
      '      ▀  ███▄    ▄███ ▄██████▀▀▀▀                                             █▄ ███▄    ▄███  ▀▀▀▀▀███████████▄',
      '          ▀████████▀ ▄█████▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▀   ▀████████▀         ███████████',
      '            ▀▀▀▀▀▀                                                                  ▀▀▀▀▀▀',
    ],
    open: [
      ' ████████                                    ▄▄▄▄▄▄▄▄  ▄▄▄▄▄▄▄▄▄',
      '██▀▀▀▀▀▀▀                                   ▄███████  ▀▀▀▀▀▀▀▀▀▀▀█',
      '██▄▄▄▄▄▄▄                                 ▄████████████  ▄███▄   ▀█▄',
      '█████████   ▄▄▄▄▄▄                    ▄▄▄███████████████ █████    ▀█▄               ▄▄▄▄▄▄',
      '████████  ▄████████▄            ▄▄▄███████████████████████████▄▄▄▄▄▄█             ▄████████▄',
      '     ██▀ ███▀    ▀███   ▄▄▄▄▄████████████████████████████████████████████▄▄▄     ███▀    ▀███',
      '     ██ ██▀        ▀██ ███████████████████████████████████████████████  ███████ ██▀        ▀██',
      '     ██ ██    ██    ██ ███████████████████████████████████████████████▄▄███████ ██    ██    ██',
      '      █ ██    ▀▀    ██ ████████████████████▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀               ▀▀▀▀█ ██    ▀▀    ██ ▄▄▄▄▄▄▄▄▄▄▄▄▄▄',
      '      █ ███        ███ █████████████▀▀▀▀                                      █ ███        ███ ███████████████▄',
      '      ▀  ███▄    ▄███ ▄██████▀▀▀▀                                             █▄ ███▄    ▄███  ▀▀▀▀▀███████████▄',
      '          ▀████████▀ ▄█████▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▀   ▀████████▀         ███████████',
      '            ▀▀▀▀▀▀                                                                  ▀▀▀▀▀▀',
    ],
  },
  {
    hubs: [[12.36, 6.82], [74.07, 6.82]],
    rim: [2.74, 1.75],
    number: [33, 5],
    shut: [
      '▄███████                              ▄█████▀  ▄▄▄▄▄▄▄▄▄',
      '████████                             ▄██████▄▄▄   ▄▄    █▄',
      '████████   ▄▄▄                    ▄▄███████████▄ ████   ▀█▄              ▄▄▄',
      '███████  ▄██████▄           ▄▄▄██████████████████████▄▄▄▄▄█           ▄███████▄',
      '    ▀█▀▄██▀    ▀██   ▄▄▄▄█████████████████████████████████████▄▄▄▄   ▄██▀   ▀▀██',
      '     █ ██       ▀██ ████████████████████████████████████████  █████▀ ██       ▀█▄',
      '     █ ██   ██   ██ ████████████████████████████████████▀▀▀▀  █████ ██   ███   ██',
      '     █ ██   ▀    ██ ██████████████▀▀▀                              ▄▀██   ▀   ▄█▀ ███████████▄',
      '     █ ▀██     ▄██▀▄███████▀▀▀                                     █ ██▄     ▄██ ▀█████████████',
      '        ▀████████ ▄████▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▀  ▀███████▀        █████████',
      '          ▀▀▀▀▀                                                         ▀▀▀▀▀',
    ],
    open: [
      '▄███████                              ▄█████▀  ▄▄▄▄▄▄▄▄▄',
      '█                                    ▄██████▄▄▄   ▄▄    █▄',
      '████████   ▄▄▄                    ▄▄███████████▄ ████   ▀█▄              ▄▄▄',
      '███████  ▄██████▄           ▄▄▄██████████████████████▄▄▄▄▄█           ▄███████▄',
      '    ▀█▀▄██▀    ▀██   ▄▄▄▄█████████████████████████████████████▄▄▄▄   ▄██▀   ▀▀██',
      '     █ ██       ▀██ ████████████████████████████████████████  █████▀ ██       ▀█▄',
      '     █ ██   ██   ██ ████████████████████████████████████▀▀▀▀  █████ ██   ███   ██',
      '     █ ██   ▀    ██ ██████████████▀▀▀                              ▄▀██   ▀   ▄█▀ ███████████▄',
      '     █ ▀██     ▄██▀▄███████▀▀▀                                     █ ██▄     ▄██ ▀█████████████',
      '        ▀████████ ▄████▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▀  ▀███████▀        █████████',
      '          ▀▀▀▀▀                                                         ▀▀▀▀▀',
    ],
  },
  {
    hubs: [[9.14, 5.8], [55.43, 5.8]],
    rim: [2.06, 1.31],
    number: [25, 4],
    shut: [
      ' ▄▄▄▄▄                        ▄▄▄▄',
      '██████                      ▄████ ▄▀▀▀▀▀▀▀▄',
      '██████  ▄▄▄              ▄▄█████████ ███  ▀▄          ▄▄▄▄',
      '▀████ ▄█▀▀▀██      ▄▄▄██████████████████▄▄▄█▄▄      ▄██▀▀██▄',
      '   █▀██     ██ ██████████████████████████████▀▀███▄▄█▀    ▀█',
      '   ▀ ██  █▄  █ ████████████████████████▀▀▀▀▀▀  ▀█████  ██  ██',
      '     ██     ▄█ ████████▀▀▀▀                       ▄▀█     ▄█ ██████████',
      '      ██▄▄▄██▀████▀▀                              ▀ ▀█▄▄▄▄█▀    ▀███████',
      '        ▀▀▀▀  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀    ▀▀▀▀        ▀▀▀▀▀▀',
    ],
    open: [
      ' ▄▄▄▄▄                        ▄▄▄▄',
      '█▀▀▀▀▀                      ▄████ ▄▀▀▀▀▀▀▀▄',
      '██████  ▄▄▄              ▄▄█████████ ███  ▀▄          ▄▄▄▄',
      '▀████ ▄█▀▀▀██      ▄▄▄██████████████████▄▄▄█▄▄      ▄██▀▀██▄',
      '   █▀██     ██ ██████████████████████████████▀▀███▄▄█▀    ▀█',
      '   ▀ ██  █▄  █ ████████████████████████▀▀▀▀▀▀  ▀█████  ██  ██',
      '     ██     ▄█ ████████▀▀▀▀                       ▄▀█     ▄█ ██████████',
      '      ██▄▄▄██▀████▀▀                              ▀ ▀█▄▄▄▄█▀    ▀███████',
      '        ▀▀▀▀  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀    ▀▀▀▀        ▀▀▀▀▀▀',
    ],
  },
  {
    hubs: [[5.39, 3.95], [33.68, 3.95]],
    rim: [1.26, 0.8],
    number: [15, 3],
    shut: [
      '▄▄▄               ▄▄',
      '████            ▄███▄▄▄█ ▀▄',
      '▀▀█▄█▀▀█   ▄▄▄███████████▄█▄▄   █▀▀█▄',
      '   █ ▄  ███████████████████ ▀███  ▄ █',
      '   ▀▄  ▄▀███▀▀▀▀               ▀▄  ▄█▀▀████▄',
      '    ▀▀▀ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀   ▀▀▀    ▀▀▀▀',
    ],
    open: [
      '▄▄▄               ▄▄',
      '█▄▄             ▄███▄▄▄█ ▀▄',
      '▀▀█▄█▀▀█   ▄▄▄███████████▄█▄▄   █▀▀█▄',
      '   █ ▄  ███████████████████ ▀███  ▄ █',
      '   ▀▄  ▄▀███▀▀▀▀               ▀▄  ▄█▀▀████▄',
      '    ▀▀▀ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀   ▀▀▀    ▀▀▀▀',
    ],
  },
]

const f1: Scene = (g) => {
  const widthOf = (c: (typeof F1_CARS)[number]) => Math.max(...c.shut.map((r) => r.length))
  const car =
    F1_CARS.find((c) => widthOf(c) <= g.cols - 4 && c.shut.length + 10 <= g.rows) ??
    F1_CARS[F1_CARS.length - 1]
  const carW = widthOf(car)
  const carH = car.shut.length
  const groundY = g.rows - Math.max(4, Math.round(g.rows * 0.22))
  const carX = Math.floor((g.cols - carW) / 2)
  const carY = groundY - carH + 1
  const kerbY = groundY + 2

  // One lap of the loop: out of a slow corner, up through the gears with DRS
  // open on the straight, hard on the brakes, through the apex.
  const LOOP = 8.8
  const speedAt = (s: number) => {
    const top = 91 + 236 * (1 - Math.exp(-6.5 / 2.1))
    if (s < 6.5) return 91 + 236 * (1 - Math.exp(-s / 2.1))
    if (s < 8) return lerp(top, 86, 1 - (1 - (s - 6.5) / 1.5) ** 2)
    return 86 + (s - 8) * 6
  }
  const SHIFTS = [120, 155, 190, 225, 260, 292, 335]
  // Distance covered, in metres, so everything that scrolls stays in step.
  const STEP = 0.01
  const metres = [0]
  for (let s = STEP; s <= LOOP + STEP; s += STEP) metres.push(metres[metres.length - 1] + (speedAt(s) / 3.6) * STEP)
  const lapM = metres[Math.round(LOOP / STEP)]
  const travelled = (t: number) => Math.floor(t / LOOP) * lapM + metres[Math.round((t % LOOP) / STEP)]

  // A grandstand skyline and light towers, far off behind the fence.
  const SKY = 240
  const stand = new Uint8Array(SKY)
  for (let x = 0; x < SKY; ) {
    const w = 6 + Math.floor(hash(x, 1) * 10)
    const h = 1 + Math.floor(hash(x, 2) * Math.min(6, carY - 5))
    for (let k = 0; k < w && x < SKY; k++) stand[x++] = hash(x, 3) < 0.12 ? 0 : h
  }

  return (t) => {
    g.clear()
    const s = t % LOOP
    const kmh = speedAt(s)
    const m = travelled(t)
    const drs = s >= 2.3 && s < 6.5
    const fast = clamp((kmh - 80) / 240)

    // Far to near: the grandstands, the catch fence, the air streaking past.
    const far = Math.floor(m * 0.12)
    for (let x = 0; x < g.cols; x++) {
      const i = (((x + far) % SKY) + SKY) % SKY
      const h = stand[i]
      for (let k = 0; k < h; k++) g.put(x, groundY - 5 - k, '█', 0.09)
      if (h) g.put(x, groundY - 5 - h, '▄', 0.16)
      if (i % 60 === 0) {
        for (let y = groundY - 5 - h - 4; y < groundY - 4; y++) g.put(x, y, '│', 0.18)
        g.text(x - 1, groundY - 5 - h - 5, '▀▀▀', 0.3)
      }
    }
    const fence = Math.floor(m * 0.55)
    for (let x = 0; x < g.cols; x++) {
      g.put(x, groundY - 3, '─', 0.2)
      if ((x + fence) % 9 === 0) for (let y = groundY - 3; y <= groundY; y++) g.put(x, y, '│', 0.2)
    }
    for (let lane = 0; lane < 7; lane++) {
      const y = carY - 3 + Math.floor(hash(lane, 9) * (carH + 2))
      const span = g.cols + 40
      const len = Math.round(2 + fast * 10)
      for (let k = 0; k < 2; k++) {
        const x = ((((hash(lane, k) * span - m * 1.6 * (0.8 + hash(lane, 5) * 0.6)) % span) + span) % span) - 20
        for (let j = 0; j < len; j++) g.over(x + j, y, '─', 0.12 + 0.25 * fast * (j / len))
      }
    }

    // The track in front: asphalt, the kerb in alternate stripes, the grass.
    const near = m * 0.9
    for (let x = 0; x < g.cols; x++) {
      const u = Math.floor(x + near)
      if (hash(u, 11) > 0.86) g.put(x, groundY + 1, hash(u, 12) > 0.5 ? '·' : '-', 0.3)
      g.put(x, kerbY, '▀', Math.floor((x + near) / 7) % 2 ? 0.3 : 0.9)
      for (let y = kerbY + 1; y < g.rows; y++) {
        const v = Math.floor(x + m * (1.1 + (y - kerbY) * 0.15))
        if (hash(v, y) > 0.93) g.put(x, y, '·', 0.22)
      }
    }

    // The car, solid from its top to its bottom in every column so nothing
    // behind shows through the floor or the rims; then what moves on it.
    const art = drs ? car.open : car.shut
    for (let x = 0; x < carW; x++) {
      let top = -1
      let bottom = -1
      art.forEach((row, y) => {
        if ((row[x] ?? ' ') === ' ') return
        if (top < 0) top = y
        bottom = y
      })
      for (let y = top; top >= 0 && y <= bottom; y++) g.put(carX + x, carY + y, ' ')
    }
    art.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] !== ' ') g.put(carX + x, carY + y, row[x], 1)
    })
    const turn = m * 0.45
    for (const [hx, hy] of car.hubs) {
      g.put(carX + hx + Math.cos(turn) * car.rim[0], carY + hy + Math.sin(turn) * car.rim[1] - 0.5, '▪', 1)
      g.put(carX + hx + Math.cos(turn + Math.PI) * car.rim[0], carY + hy + Math.sin(turn + Math.PI) * car.rim[1] - 0.5, '▪', 1)
    }
    g.text(carX + car.number[0], carY + car.number[1], '16', 1, true)

    // Sparks off the plank at the top of the straight, flying back and down.
    if (s > 4 && s < 6.5) {
      const burst = Math.floor((s - 4) / 0.55)
      const age0 = s - 4 - burst * 0.55
      for (let j = 0; j < 12; j++) {
        const age = age0 - j * 0.015
        if (age < 0 || age > 0.4) continue
        const vx = 40 + hash(burst, j) * 50
        const vy = -4 + hash(j, burst) * 8
        const x = carX + Math.round(carW * 0.3) - vx * age
        const y = groundY + vy * age + 22 * age * age
        if (y > kerbY) continue
        g.put(x, y, age < 0.08 ? '*' : '·', 1 - age * 2)
      }
    }
    // Smoke off a locked front tyre as it bites under braking.
    if (s > 6.55 && s < 7.4) {
      const [hx] = car.hubs[1]
      for (let j = 0; j < 8; j++) {
        const age = s - 6.55 - j * 0.05
        if (age < 0 || age > 0.5) continue
        g.over(carX + hx - age * 30 - j, groundY - age * 3 - (j % 2), '░', 0.4 - age * 0.6)
      }
    }

    // The steering-wheel read-outs: rev lights, speed, gear, DRS.
    const gear = 2 + SHIFTS.slice(0, -1).filter((v) => kmh >= v).length
    const lo = gear === 2 ? 80 : SHIFTS[gear - 3]
    const hi = SHIFTS[gear - 2]
    const revs = clamp((kmh - lo) / (hi - lo))
    const lights = 15
    const shiftNow = revs > 0.94 && s < 6.5 && Math.floor(t * 12) % 2 === 0
    const rx = Math.floor((g.cols - (lights * 2 - 1)) / 2)
    for (let k = 0; k < lights; k++) {
      const on = shiftNow || k < Math.round(revs * lights)
      g.put(rx + k * 2, 0, on ? '■' : '□', on ? 1 : 0.3)
    }
    g.text(0, 0, `${Math.round(kmh)} km/h`.padStart(8), 0.9)
    g.text(0, 1, `gear ${gear}`, 0.6)
    if (drs) g.text(g.cols - 5, 0, ' drs ', 1, true)
    else g.text(g.cols - 4, 0, 'drs', 0.3)
  }
}

export const scenes = {
  backlog,
  gallery,
  waveform,
  kanban,
  atlas,
  credit,
  speech,
  trace,
  clusters,
  detect,
  rover,
  forecast,
  chess,
  badminton,
  drawing,
  f1,
} satisfies Record<PlateId, Scene>

export type { PlateId }
