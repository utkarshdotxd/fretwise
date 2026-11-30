export type Mic = { ctx: AudioContext; time: AnalyserNode; freq: AnalyserNode; src: AudioNode }

// Below this RMS the input counts as silence (fan, room noise).
export const MIN_RMS = 0.01

// One context for the whole page. Two contexts have unrelated currentTime epochs, so a strum
// at mic time 12.34 could never be lined up against a click at metronome time 9.81 — and
// Chrome caps how many a page may open, which a metronome that made a fresh one per Start hit.
// Created lazily: a context constructed without a user gesture starts suspended.
let shared: AudioContext | null = null
export const audioCtx = () => (shared ??= new AudioContext())

export async function openMic(): Promise<Mic> {
  const ctx = audioCtx() // before the await, so a first-time context is built inside the click
  const stream = await navigator.mediaDevices.getUserMedia({
    // Voice processing mangles instrument sound.
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  })
  const src = ctx.createMediaStreamSource(stream)
  // Short window for pitch, long window for chord spectra (2.9 Hz bins at 48 kHz).
  const time = new AnalyserNode(ctx, { fftSize: 4096 })
  const freq = new AnalyserNode(ctx, { fftSize: 16384, smoothingTimeConstant: 0 })
  src.connect(time)
  src.connect(freq)
  return { ctx, time, freq, src }
}

export const rms = (buf: Float32Array) => Math.sqrt(buf.reduce((sum, v) => sum + v * v, 0) / buf.length)

// One scheduler for the metronome and for playing along to a song. Both need the same thing:
// clicks placed on the audio clock, because timers drift, plus a callback when each one
// actually sounds. `get` is read per click so a tempo change applies to the next beat.
// Returns the stop function.
export function startBeat(get: () => { bpm: number; beats: number; click: boolean }, onBeat: (beat: number, bar: number) => void) {
  const ctx = audioCtx()
  // Everything this run schedules goes through one node, so stopping can cut the clicks
  // already queued ahead on the audio clock. The context is shared and must never be closed.
  const out = new GainNode(ctx)
  out.connect(ctx.destination)
  let alive = true
  let id: ReturnType<typeof setInterval> | undefined

  // The shared context can arrive suspended, and currentTime is frozen while it is — placing
  // clicks against a stopped clock would dump the whole backlog at once on resume.
  void ctx.resume().then(() => {
    if (!alive) return
    let next = ctx.currentTime + 0.05
    let n = 0
    // Schedule 100 ms ahead.
    id = setInterval(() => {
      while (next < ctx.currentTime + 0.1) {
        const { bpm, beats, click } = get()
        const beat = n % beats
        const bar = Math.floor(n / beats)
        n++
        if (click) {
          // Clicks sit above the chord detector's 1400 Hz range.
          const osc = new OscillatorNode(ctx, { frequency: beat ? 1800 : 2400 })
          const gain = new GainNode(ctx)
          gain.gain.setValueAtTime(0.5, next)
          gain.gain.exponentialRampToValueAtTime(0.001, next + 0.05)
          osc.connect(gain).connect(out)
          osc.start(next)
          osc.stop(next + 0.05)
        }
        setTimeout(() => alive && onBeat(beat, bar), (next - ctx.currentTime) * 1000)
        next += 60 / bpm
      }
    }, 25)
  })

  return () => {
    alive = false
    clearInterval(id)
    out.disconnect()
  }
}

// Feed a recorded clip through the same analysers the mic uses, so a reading can be repeated
// exactly instead of depending on how you happened to strum. The clip loops until stopped.
// shortcut: one clip at a time (single-user page), starting a second stops the first.
let stop: (() => void) | null = null

export function replay(mic: Mic, buf: AudioBuffer) {
  stopReplay()
  const node = new AudioBufferSourceNode(mic.ctx, { buffer: buf, loop: true })
  mic.src.disconnect() // otherwise the room is mixed into the clip
  node.connect(mic.time)
  node.connect(mic.freq)
  node.start()
  stop = () => {
    node.stop()
    node.disconnect()
    mic.src.connect(mic.time)
    mic.src.connect(mic.freq)
  }
}

export function stopReplay() {
  stop?.()
  stop = null
}

export const isReplaying = () => stop !== null
