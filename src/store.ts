import { useSyncExternalStore } from 'react'

// Everything the app remembers between visits, as one versioned blob.
// Bump `v` and extend migrate() when this shape changes; never widen it silently.
export type Saved = {
  v: 1
  tab: string
  chord: string
  bpm: number
  beats: number
}

const KEY = 'fretwise'
const DEFAULTS: Saved = { v: 1, tab: 'Tuner', chord: 'E', bpm: 80, beats: 4 }

const num = (v: unknown, lo: number, hi: number, dflt: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : dflt

// Hand-edited or half-written storage must not be able to crash the app on load,
// so every field is validated rather than spread in.
function migrate(raw: string | null): Saved {
  if (!raw) return DEFAULTS
  try {
    const got = JSON.parse(raw)
    if (got?.v !== 1) return DEFAULTS
    return {
      v: 1,
      tab: typeof got.tab === 'string' ? got.tab : DEFAULTS.tab,
      chord: typeof got.chord === 'string' ? got.chord : DEFAULTS.chord,
      bpm: num(got.bpm, 40, 220, DEFAULTS.bpm),
      beats: [2, 3, 4, 6].includes(got.beats) ? got.beats : DEFAULTS.beats,
    }
  } catch {
    return DEFAULTS
  }
}

const read = () => {
  try {
    return migrate(localStorage.getItem(KEY))
  } catch {
    return DEFAULTS // storage can throw outright when site data is blocked
  }
}

let state = read()
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setTimeout> | undefined

function flush() {
  timer = undefined
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Private mode or a full quota. Losing the remembered tab is not worth breaking the app.
  }
}

export function save(patch: Partial<Saved>) {
  state = { ...state, ...patch }
  for (const l of listeners) l()
  // Debounced, so dragging the tempo slider writes once instead of sixty times.
  if (timer === undefined) timer = setTimeout(flush, 1000)
}

// beforeunload does not fire reliably; visibilitychange covers tab switch, close and background.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && timer !== undefined) {
    clearTimeout(timer)
    flush()
  }
})

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}

export const useSaved = () => useSyncExternalStore(subscribe, () => state)
