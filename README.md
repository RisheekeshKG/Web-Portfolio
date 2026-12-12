# risheekesh.me

Personal site for Risheekesh KG — AI & software engineer. React 19, TypeScript,
Tailwind 4, Vite, deployed to GitHub Pages.

```bash
npm install
npm run dev      # vite dev server
npm run build    # tsc -b && vite build
npm run lint     # oxlint
```

## Design system

The site is built as **plaintext**: a transmission that decodes itself as you
read it. Every project here is a system that pulls a signal out of noise, so
the page does the same — the name is sampled out of static, headings arrive
enciphered and resolve, and each section carries an aside in a real cipher.

**Brightness is the only colour.** Pure black and white, with greys between.
Full ink is signal — a name, a measured value, the thing you came to read —
and every step of grey below it is progressively more noise. Light theme is
the dark theme inverted (the header's half-disc), nothing more.

| token    | dark      | light     | role                                   |
| -------- | --------- | --------- | -------------------------------------- |
| `ground` | `#000000` | `#ffffff` | page                                   |
| `panel`  | `#0c0c0c` | `#f4f4f4` | recessed surface                       |
| `rule`   | `#262626` | `#dddddd` | hairlines                              |
| `ink`    | `#ffffff` | `#000000` | signal: headings, values, body leads   |
| `muted`  | `#949494` | `#5e5e5e` | supporting copy                        |
| `faint`  | `#5a5a5a` | `#9a9a9a` | ciphertext, ticks — never needed text  |

**Two typefaces, deliberately far apart.** Archivo (variable, with a width
axis) sets everything a person reads: pushed to 125% wide and heavy for
headings and figures (the `wide` and `measure` utilities), left at normal
width for prose. Departure Mono, a pixel face drawn on an 11px grid, is the
cipher's voice — the hero field, the plates, the enciphered asides, stack
tags, the clock.
Scale is the classical 11 / 14 / 16 / 21 / 24 / 36 / 48 with one fluid step
for section titles, defined as `--text-*` in `index.css`.

**One motion vocabulary: decoding.** The hero denoises once on load; section
titles decode once as they scroll in; the About statement decodes word by word
as it is read; asides decode when hovered or tapped; plates tune in through
static. The plates and the stack band keep moving while on screen, and under
`prefers-reduced-motion: reduce` everything is shown in its final state, with
each plate as a single still frame.

## The cipher layer

`src/lib/cipher.ts` holds a Vigenère cipher under the key `signal`. Section
titles and asides (`whisper` in `src/data/site.ts`) are shown as real
ciphertext before they decode, so they can be solved by hand. Only letters
shift, so a ciphertext is exactly as long as its plaintext and nothing reflows.

Unlisted behaviour, all in `src/components/Secrets.tsx`:

- typing `decrypt` anywhere opens every aside; `encrypt` closes them;
- the tab title reads `signal lost` while the tab is in the background;
- the browser console prints the key;
- the footer signs off in base64.

Screen readers are always given the plaintext, never the ciphertext.

## Layout primitives

- `CONTAINER` (`src/lib/layout.ts`) — shared content width, so text, nav and
  rules all align to the same edges.
- `SHEET` / `GUTTER` — prose with the measured value hanging in a right-hand
  gutter, used by the Activity panels. Collapses to one column below `md`,
  where the gutter becomes a header row.
- `Section` (`src/components/Section.tsx`) — section shell: decoding title,
  one fact (`meta`) and the enciphered aside, plus the `Result` and `Points`
  pieces used inside entries.

## The hero field

`src/components/SignalField.tsx` fills the first screen with a field of
characters on a canvas, sampled the way a diffusion model samples an image:
pure noise at t = 1000, denoised on a cosine schedule to t = 0, where the name
locks into solid blocks along the bottom edge with the tagline (enciphered)
knocked out of them. Moving the pointer anywhere over it re-noises the field
around it, and once settled a small patch picks up noise every few seconds. A
faint sampling lattice runs behind, and the bottom row hides a line of dim
text. There is deliberately nothing else on the first screen.

The letterforms are Archivo at weight 900, rasterised at 4x per cell and
averaged down. On phones the name stacks as RISHEE / KESH / KG so the letters
stay large. The loop stops once settled, when scrolled out of view, or when
the tab is hidden.

## Plates

Every piece of work has a plate: a small animated drawing, in the same
characters, of what it does. `src/lib/plates.ts` holds the scenes, each a
function from a character grid to a frame function; `src/components/Plate.tsx`
owns the canvas, steps the scene at 30 fps while it is on screen, tunes it in
through static when it scrolls into view or changes, and re-noises it under
the pointer like the hero.

| plate       | work                | what it shows                                                                                |
| ----------- | ------------------- | -------------------------------------------------------------------------------------------- |
| `backlog`   | Payoda              | a requirements doc written out as epics                                                      |
| `gallery`   | Rhodnet AI          | event photos scanned for one face                                                            |
| `rover`     | Mars rover          | the team's rover from a photograph, outlines set by direction, scanned in                    |
| `detect`    | Mars rover          | the rover's camera: the detector boxing an arrow sign, left/right                            |
| `waveform`  | VigilAI             | a timing diagram and the agent's fix loop                                                    |
| `kanban`    | Lyf-O               | the agent moving cards across a board                                                        |
| `atlas`     | The Atlas Protocol  | the game's city map; the character walks its grid, collects robot parts, Atlas explains each |
| `credit`    | DeFi Credit Scoring | real wallets scored line by line by the project's formula, landing on the real score spread  |
| `speech`    | Ei-Gen              | a prompt, then its speech drawn and played                                                   |
| `trace`     | Viz-ED              | a fingertip tracing S, spill marked in crosses                                               |
| `clusters`  | FaceClustering      | scattered faces pulling together into people                                                 |
| `forecast`  | Research            | a PM2.5 field stepped to the 16-hour horizon                                                 |
| `chess`     | Hobbies             | Morphy's Opera Game (Paris, 1858) replayed to mate, moves listed                             |
| `badminton` | Hobbies             | a rally side on: serve, clear, drop, lift, smash, point                                      |
| `drawing`   | Hobbies             | a graphite sphere study, outline to hatching to cast shadow                                  |
| `f1`        | Hobbies             | a Ferrari side on at speed: gears, rev lights, DRS, sparks, braking                          |

A plate is chosen with the `plate` field on a project, role, hobby or the
research entry; a role's `view` sets a second beside it, the way the rover's
camera feed sits beside the rover. Scenes are seeded, so a plate draws the
same picture on every visit. Plates are decorative: everything they show is
also said in text beside them.

The `atlas` plate draws from `src/assets/atlas-map.png`, a 150 × 107 reduction
of the game's own `assets/map.jpg`, classified by colour into road, pavement,
road marking and building (each pixel is `class * 64 + brightness 0..63`).
Walkable tiles are worked out from it on the game's 25 × 25 grid. The `credit`
plate's seven wallets and the spread of all 3,497 scores are taken from the
project's `data/features_with_score.csv`, and the plate runs the project's own
`compute_credit_score` on them, which reproduces every score in that file. The
`f1` plate's car is drawn in half blocks from a modern F1 car's proportions
(5.6 m long, 3.6 m wheelbase, 0.72 m wheels), at four sizes, with a second set
of rows for the rear wing with DRS open. The `rover` plate draws from
`src/assets/rover.webp`, the team's photograph of the rover cut out on black,
in grey, with its red parts lifted so the gripper and leg bands carry; the
plate finds its outlines in the browser at its own size and sets them in
`- \ | / _` by the way they run, with the surfaces between in a ramp by brightness.
Plate names live in `src/lib/plateIds.ts`, apart from the scenes, because the
build's SEO plugin reads `src/data/site.ts` under Node and cannot follow an
image import.

## Activity heatmaps

Neither platform can be called directly from a page: GitHub's contribution API
needs a token, and LeetCode's GraphQL endpoint answers preflight with `405` and
sends no CORS headers at all. Both therefore go through public read-only
proxies, fetched in the browser on mount (`src/hooks/useActivity.ts`):

| source   | proxy                                    |
| -------- | ---------------------------------------- |
| GitHub   | `github-contributions-api.jogruber.de`   |
| LeetCode | `leetcode-api-faisalshohag.vercel.app`   |

These are free third-party services, so either can rate-limit or disappear.
Each is fetched independently behind an 8s timeout: if one fails, that panel
degrades to a link to the profile and the rest of the section is unaffected.
The empty grid renders immediately and fills in when data lands, so the section
never shifts.

To swap a proxy, change the two URL constants at the top of that hook. Both are
expected to return a per-day calendar and a headline total; see `fetchGitHub`
and `fetchLeetCode` for the shapes.

The heatmaps are drawn in steps of ink over the ground, so the busiest days
are simply the whitest. Counts are bucketed by quartile rather than scaled
linearly, so one twenty-commit day cannot flatten every ordinary day to the
bottom of the scale.

## Content

All copy and data live in `src/data/site.ts`, including `manifesto`, the
statement that opens About. A `Result` (the wide white number beside an
entry) should only be added where a real measurement exists —
an empty gutter is honest, an invented figure is not. A section's `whisper`
should be short enough for one line and true: a joke about the work, never a
claim the work does not back.

The Music row plays `song` from the same file as a deck: a record that turns
while it plays, a tonearm, and a row of lines that jump with the music, read
off the audio by the Web Audio analyser. The audio is Apple's official
30-second preview, looped; nothing is requested from Apple before play is
pressed, and the row links to the full song on Apple Music. If the stored
preview address has moved, the player looks up the current one by the
track's iTunes id. To change the song, set `apple`, `preview` and `link` from
the iTunes Search API (`https://itunes.apple.com/lookup?id=<track id>`).
