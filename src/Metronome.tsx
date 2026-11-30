import { useEffect, useRef, useState } from 'react'
import { startBeat } from './audio.ts'
import { save, useSaved } from './store.ts'

export function Metronome() {
  const { bpm, beats } = useSaved()
  const [beat, setBeat] = useState(-1)
  const [running, setRunning] = useState(false)
  const live = useRef({ bpm, beats })
  useEffect(() => {
    live.current = { bpm, beats }
  }, [bpm, beats])

  useEffect(() => {
    if (!running) return
    // live.current, not bpm/beats, so dragging the tempo does not restart the clock.
    const stop = startBeat(() => ({ ...live.current, click: true }), setBeat)
    return () => {
      stop()
      setBeat(-1)
    }
  }, [running])

  return (
    <section className="metronome">
      <div className="beats" aria-hidden>
        {Array.from({ length: beats }, (_, i) => (
          <span key={i} className={(i === beat ? 'on' : '') + (i === 0 ? ' accent' : '')} />
        ))}
      </div>
      <div className="bpm">
        {bpm}
        <small> BPM</small>
      </div>
      <div className="row">
        <button aria-label="Slower" onClick={() => save({ bpm: Math.max(40, bpm - 5) })}>
          −5
        </button>
        <input type="range" min={40} max={220} value={bpm} onChange={(e) => save({ bpm: +e.target.value })} aria-label="Tempo" />
        <button aria-label="Faster" onClick={() => save({ bpm: Math.min(220, bpm + 5) })}>
          +5
        </button>
      </div>
      <label>
        Beats per bar{' '}
        <select value={beats} onChange={(e) => save({ beats: +e.target.value })}>
          {[2, 3, 4, 6].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <button className="primary" onClick={() => setRunning((r) => !r)}>
        {running ? 'Stop' : 'Start'}
      </button>
    </section>
  )
}
