import { useEffect, useId, useRef, useState } from 'react'
import { Decode } from '@/components/Cipher'
import { song } from '@/data/site'

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

type Deck = {
  audio: HTMLAudioElement
  ctx: AudioContext
  analyser: AnalyserNode
  bins: Uint8Array<ArrayBuffer>
}

/**
 * The record: grooves, two bands of sheen so the turn shows, and a label with
 * the title run round it. It turns at 33⅓ while the song plays and stops where
 * it is when it is paused. The tonearm swings on with the first play and
 * creeps inward as the preview runs.
 */
function Platter({ playing, progress, className = '' }: { playing: boolean; progress: number; className?: string }) {
  const ring = `vinyl-${useId().replace(/:/g, '')}`
  const grooves = Array.from({ length: 13 }, (_, i) => 40 + i * 3.8)
  const arm = playing || progress > 0 ? 2 + progress * 10 : -15

  return (
    <svg viewBox="0 0 220 200" aria-hidden="true" className={className}>
      <defs>
        <path id={ring} d="M 100,78 a 22,22 0 1,1 0,44 a 22,22 0 1,1 0,-44" />
      </defs>
      <circle cx="100" cy="100" r="99" className="fill-none stroke-rule" />

      <g
        className="origin-center animate-vinyl [transform-box:fill-box] motion-reduce:animate-none"
        style={{ animationPlayState: playing ? 'running' : 'paused' }}
      >
        <circle cx="100" cy="100" r="95" strokeWidth="1.25" className="fill-panel stroke-ink" />
        {grooves.map((r) => (
          <circle key={r} cx="100" cy="100" r={r} strokeWidth="0.6" className="fill-none stroke-faint opacity-50" />
        ))}
        <path d="M 160.6,64.9 A 70,70 0 0 1 166.9,121.6" strokeWidth="9" className="fill-none stroke-ink opacity-15" />
        <path d="M 39.4,135.1 A 70,70 0 0 1 33.1,78.4" strokeWidth="9" className="fill-none stroke-ink opacity-15" />
        <circle cx="100" cy="100" r="30" className="fill-ink" />
        <text className="fill-ground font-mono text-[6.5px]">
          <textPath href={`#${ring}`} textLength={2 * Math.PI * 22} lengthAdjust="spacing">
            {`${song.title.toUpperCase()} · ${song.artist.toUpperCase()} · `}
          </textPath>
        </text>
        <circle cx="100" cy="100" r="2.5" className="fill-ground" />
      </g>

      <g
        style={{
          transform: `rotate(${arm}deg)`,
          transformOrigin: '205px 20px',
          transition: 'transform 700ms cubic-bezier(0.3, 0.7, 0.2, 1)',
        }}
      >
        <line x1="205" y1="20" x2="207" y2="2" strokeWidth="6" strokeLinecap="round" className="stroke-ink" />
        <circle cx="205" cy="20" r="8" strokeWidth="1.25" className="fill-ground stroke-ink" />
        <polyline points="205,20 201,70 181,131" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" className="fill-none stroke-ink" />
        <line x1="181" y1="131" x2="177" y2="143" strokeWidth="7" strokeLinecap="round" className="stroke-ink" />
      </g>
    </svg>
  )
}

/**
 * The song on repeat, as a deck: the record and tonearm, the title, and a row
 * of lines that jump with the music, read off the audio itself. It plays
 * Apple's official 30-second preview, round and round, and fetches nothing
 * until play is pressed.
 */
export function Song({ className = '' }: { className?: string }) {
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(30)
  const [failed, setFailed] = useState(false)
  const deck = useRef<Deck | null>(null)
  const live = useRef(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const kick = useRef(() => {})

  // The lines: drawn once at rest, and every frame while the song plays and
  // for as long as they take to settle after it stops.
  useEffect(() => {
    const node = canvas.current!
    const ctx = node.getContext('2d')!
    let w = 0
    let h = 0
    let frame = 0
    let levels = new Float32Array(0)

    function draw() {
      const n = Math.max(24, Math.floor(w / 6))
      if (levels.length !== n) levels = new Float32Array(n)
      const d = deck.current
      const on = live.current && d
      if (on) d.analyser.getByteFrequencyData(d.bins)

      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()
      let moving = false
      for (let i = 0; i < n; i++) {
        let target = 0
        if (on) {
          // Spread over the bins by octave, 45 Hz to 16 kHz, so the bass
          // gets as many lines as the treble.
          const lo = Math.floor(2 * 350 ** (i / n))
          const hi = Math.max(lo + 1, Math.floor(2 * 350 ** ((i + 1) / n)))
          let peak = 0
          for (let b = lo; b < hi; b++) peak = Math.max(peak, d.bins[b])
          target = (peak / 255) ** 1.7
        }
        levels[i] += (target - levels[i]) * (target > levels[i] ? 0.55 : 0.16)
        if (levels[i] > 0.004) moving = true
        const bar = Math.max(1, levels[i] * (h - 2))
        ctx.globalAlpha = 0.3 + 0.7 * Math.min(1, levels[i] * 2.5)
        ctx.fillRect(Math.round(((i + 0.5) * w) / n) - 1, Math.round((h - bar) / 2), 2, Math.max(1, Math.round(bar)))
      }
      ctx.globalAlpha = 1
      frame = on || moving ? requestAnimationFrame(draw) : 0
    }

    kick.current = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    const resize = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const box = node.getBoundingClientRect()
      w = box.width
      h = box.height
      node.width = Math.round(w * dpr)
      node.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (!frame) draw()
    })
    resize.observe(node)

    return () => {
      resize.disconnect()
      cancelAnimationFrame(frame)
      deck.current?.audio.pause()
      void deck.current?.ctx.close()
      deck.current = null
    }
  }, [])

  function load() {
    const audio = new Audio()
    audio.crossOrigin = 'anonymous'
    audio.loop = true
    audio.preload = 'auto'
    const ctx = new AudioContext()
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 2048
    analyser.smoothingTimeConstant = 0.7
    ctx.createMediaElementSource(audio).connect(analyser)
    analyser.connect(ctx.destination)

    audio.addEventListener('timeupdate', () => setTime(audio.currentTime))
    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration)
    })
    audio.addEventListener('playing', () => {
      live.current = true
      setPlaying(true)
      kick.current()
    })
    audio.addEventListener('pause', () => {
      live.current = false
      setPlaying(false)
      kick.current()
    })
    // The stored address can move; ask Apple for the current one, once.
    audio.addEventListener(
      'error',
      () => {
        fetch(`https://itunes.apple.com/lookup?id=${song.apple}&country=us`)
          .then((r) => r.json())
          .then((data: { results?: { previewUrl?: string }[] }) => {
            const url = data.results?.[0]?.previewUrl
            if (!url || url === song.preview) throw new Error('no preview')
            audio.src = url
            return audio.play()
          })
          .catch(() => setFailed(true))
      },
      { once: true },
    )
    audio.src = song.preview
    return (deck.current = { audio, ctx, analyser, bins: new Uint8Array(analyser.frequencyBinCount) })
  }

  function toggle() {
    const d = deck.current ?? load()
    if (d.audio.paused) {
      void d.ctx.resume()
      d.audio.play().catch(() => {})
    } else {
      d.audio.pause()
    }
  }

  const progress = duration ? Math.min(1, time / duration) : 0

  return (
    <div
      className={`grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_auto_auto] gap-x-5 gap-y-5 p-5 sm:gap-x-8 sm:p-7 lg:grid-rows-[auto_minmax(0,1fr)_auto] ${className}`}
    >
      <Platter
        playing={playing}
        progress={progress}
        className="size-28 sm:size-40 lg:row-span-3 lg:aspect-[220/200] lg:h-full lg:w-auto"
      />

      <div className="self-center lg:self-start">
        <p className="text-[clamp(1.6rem,3.4vw,3rem)] leading-[0.95] font-extrabold text-balance wide">
          <Decode text={song.title} />
        </p>
        <p className="mt-2 text-small text-muted">{song.artist}</p>
      </div>

      <canvas ref={canvas} aria-hidden="true" className="col-span-2 h-20 w-full lg:col-span-1 lg:h-full" />

      <div className="col-span-2 lg:col-span-1">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggle}
            aria-label={`${playing ? 'Pause' : 'Play'} ${song.title} by ${song.artist.replace(', ', ' and ')}`}
            className="grid size-12 shrink-0 cursor-pointer place-items-center border border-ink bg-ink text-ground transition-colors duration-200 hover:bg-ground hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink sm:size-14"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
              {playing ? (
                <path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" />
              ) : (
                <path d="M7 4v16l13-8z" fill="currentColor" />
              )}
            </svg>
          </button>
          <span className="font-mono text-micro text-muted tabular-nums">{clock(time)}</span>
          <div aria-hidden="true" className="relative h-px flex-1 bg-rule">
            <div className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${progress * 100}%` }} />
          </div>
          <span className="font-mono text-micro text-muted tabular-nums">{clock(duration)}</span>
        </div>
        <p className="mt-3 text-micro text-muted">
          {failed ? 'The preview will not load right now. ' : '30-second preview. '}
          <a href={song.link} target="_blank" rel="noreferrer" className="link">
            Listen on Apple Music
          </a>
        </p>
      </div>
    </div>
  )
}
