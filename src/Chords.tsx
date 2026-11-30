import { useEffect, useRef, useState } from 'react'
import { isReplaying, MIN_RMS, replay, rms, stopReplay, type Mic } from './audio.ts'
import { CHORDS, checkChord, chroma, NOTE_NAMES, stringLabel, stringNote, type Check, type Chord } from './music.ts'
import { save, useSaved } from './store.ts'

const LEVELS: Record<number, string> = { 1: 'Open chords', 2: '7ths & first barres' }

// A chart prints finger numbers, but a number is not something a beginner can act on.
const FINGERS = ['', 'index', 'middle', 'ring', 'little']

// Strings one finger has to cover at once.
const barreOf = (c: Chord) => c.fingers.flatMap((f, s) => (f === 1 ? [s] : []))

export function Chords({ mic }: { mic: Mic | null }) {
  const saved = useSaved()
  const chord = CHORDS.find((c) => c.name === saved.chord) ?? CHORDS[0]
  // Lifted out of Checker so the diagram can ring them, but only ever set when the set
  // actually changes — never per animation frame.
  const [missing, setMissing] = useState<Check['missing']>([])

  return (
    <section className="chords">
      <div className="chord-picker">
        {Object.entries(LEVELS).map(([level, label]) => (
          <div key={level}>
            <h2>
              Level {level} · {label}
            </h2>
            <div className="row">
              {CHORDS.filter((c) => c.level === +level).map((c) => (
                <button
                  key={c.name}
                  aria-pressed={c === chord}
                  onClick={() => {
                    save({ chord: c.name })
                    setMissing([])
                  }}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="chord-detail">
        <div>
          <h3>{chord.name}</h3>
          <ChordDiagram chord={chord} missing={missing} />
          <HowTo chord={chord} />
        </div>
        {mic ? (
          <Checker key={chord.name} mic={mic} chord={chord} onMissing={setMissing} />
        ) : (
          <p className="sub">Turn on the mic to check your chord.</p>
        )}
      </div>
    </section>
  )
}

// The chart on its own cannot be acted on by someone who does not yet know which line is
// which string. It has to be said in words, one string at a time, in strumming order.
function HowTo({ chord }: { chord: Chord }) {
  const barre = barreOf(chord)
  const first = 6 - chord.frets.findIndex((f) => f >= 0)

  return (
    <>
      <p className="orient">
        The chart is the neck stood upright and turned to face you. The left line is the thickest string, the one nearest
        the ceiling as you play. Fret 1 is the gap closest to the top.
      </p>
      <ol className="steps">
        {chord.frets.map((f, s) => (
          <li key={s} className={f < 0 ? 'skip' : f === 0 ? 'opens' : ''}>
            <b>
              String {6 - s} ({stringNote(s)})
            </b>{' '}
            {f < 0 ? 'do not play it' : f === 0 ? 'play it open, no finger on it' : `${FINGERS[chord.fingers[s]]} finger, fret ${f}`}
          </li>
        ))}
      </ol>
      {barre.length > 1 && (
        <p className="sub">
          Your index finger lies flat across {barre.length} strings at fret {chord.frets[barre[0]]}, not on its tip. This
          shape is hard, and buzzing for the first few weeks is normal.
        </p>
      )}
      <p className="sub">Then strum downwards, starting at string {first}.</p>
    </>
  )
}

function ChordDiagram({ chord, missing = [] }: { chord: Chord; missing?: Check['missing'] }) {
  const x = (s: number) => 20 + s * 24
  const y = (fret: number) => 34 + fret * 30
  const barre = barreOf(chord)
  const lines = [0, 1, 2, 3, 4, 5]
  const spoken = chord.frets.map((f, s) => `string ${6 - s} ${f < 0 ? 'muted' : f === 0 ? 'open' : `fret ${f}`}`).join(', ')

  return (
    // The box starts left of and below the fretboard to make room for the fret numbers and the
    // string labels. Without those the chart cannot be matched to the strings under your hand.
    <svg className="diagram" viewBox="-18 0 178 234" role="img" aria-label={`${chord.name}: ${spoken}`}>
      {lines.map((f) => (
        <line key={'f' + f} x1={x(0)} x2={x(5)} y1={y(f)} y2={y(f)} strokeWidth={f ? 1.5 : 5} />
      ))}
      {lines.map((s) => (
        <line key={'s' + s} x1={x(s)} x2={x(s)} y1={y(0)} y2={y(5)} strokeWidth={1.5} />
      ))}
      {[1, 2, 3, 4, 5].map((f) => (
        <text key={'fn' + f} className="fretnum" x={0} y={y(f - 0.5) + 4}>
          {f}
        </text>
      ))}
      {barre.length > 1 && (
        <rect className="dot" x={x(barre[0]) - 9} y={y(chord.frets[barre[0]] - 0.5) - 9} width={x(barre.at(-1)!) - x(barre[0]) + 18} height={18} rx={9} />
      )}
      {chord.frets.map((f, s) =>
        f < 0 ? (
          <text key={s} className="mark" x={x(s)} y={22}>
            ×
          </text>
        ) : f === 0 ? (
          <circle key={s} className="open" cx={x(s)} cy={17} r={5} />
        ) : (
          <g key={s}>
            <circle className="dot" cx={x(s)} cy={y(f - 0.5)} r={9} />
            <text className="finger" x={x(s)} y={y(f - 0.5) + 4.5}>
              {chord.fingers[s]}
            </text>
          </g>
        ),
      )}
      {/* Both names each string goes by: the note it rings open, and the number used in tab.
          Dimmed where the shape says not to play it, so "which one" is answerable at a glance. */}
      {lines.map((s) => (
        <g key={'lbl' + s} className={chord.frets[s] < 0 ? 'off' : undefined}>
          <text className="sname" x={x(s)} y={204}>
            {stringNote(s)}
          </text>
          <text className="snum" x={x(s)} y={221}>
            {6 - s}
          </text>
        </g>
      ))}
      {/* Negative only. A ring means that note was not heard. There is deliberately no "good"
          ring: a strum's spectrum cannot prove a string sounded, only that a note is absent. */}
      {missing.map((n) => (
        <circle key={'miss' + n.s} className="missing" cx={x(n.s)} cy={n.fret ? y(n.fret - 0.5) : 17} r={n.fret ? 13 : 9} />
      ))}
    </svg>
  )
}

function Checker({ mic, chord, onMissing }: { mic: Mic; chord: Chord; onMissing: (m: Check['missing']) => void }) {
  const [level, setLevel] = useState(0)
  const [notes, setNotes] = useState<number[]>(() => new Array(12).fill(0))
  const [result, setResult] = useState<Check | null>(null)
  // Best score since the last reset. A live score peaks for a moment on the strum and then
  // decays, so it cannot be read off the screen; this is the number to write down.
  const [peak, setPeak] = useState(0)
  // The running chroma average, held in a ref so a reset can clear it: checkChord reads this,
  // so a peak is only honest if the previous strum's spectrum goes with it.
  const smoothed = useRef<number[] | null>(null)
  const lastMissing = useRef('')

  const reset = () => {
    smoothed.current = null
    lastMissing.current = ''
    setPeak(0)
    setResult(null)
    onMissing([])
  }

  useEffect(() => {
    const time = new Float32Array(mic.time.fftSize)
    const freq = new Float32Array(mic.freq.frequencyBinCount)
    smoothed.current = null
    let id = 0
    const tick = () => {
      mic.time.getFloatTimeDomainData(time)
      const r = rms(time)
      setLevel(r)
      if (r > MIN_RMS) {
        mic.freq.getFloatFrequencyData(freq)
        const c = chroma(freq, mic.ctx.sampleRate)
        const avg = smoothed.current ? smoothed.current.map((v, i) => v * 0.8 + c[i] * 0.2) : c
        smoothed.current = avg
        setNotes(avg)
        const check = checkChord(avg, chord)
        setResult(check)
        setPeak((p) => Math.max(p, check.score))
        // A discrete event, not a per-frame value: push only when the set actually changes.
        // Claim a missing string only when the detector agrees this is the chord at all —
        // against a different chord entirely, a per-string claim is noise.
        const show = check.heard === chord.name ? check.missing : []
        const key = show.map((n) => `${n.s}:${n.fret}`).join()
        if (key !== lastMissing.current) {
          lastMissing.current = key
          onMissing(show)
        }
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [mic, chord, onMissing])

  // What the detector is actually weighing: the closest shapes in the library, best first.
  const ranked = (result?.scores ?? [])
    .map((v, i) => ({ name: CHORDS[i].name, v }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 5)

  const loadClip = async (file?: File) => {
    if (!file) return
    replay(mic, await mic.ctx.decodeAudioData(await file.arrayBuffer()))
    reset()
    // The freq analyser still holds 341 ms of the previous clip (fftSize 16384 at 48 kHz),
    // so clear once more after that has flushed, or the old chord lands in this clip's peak.
    setTimeout(reset, 450)
  }

  return (
    <div>
      <div className={'level' + (level > MIN_RMS ? ' on' : '')} aria-hidden>
        <div style={{ width: `${Math.min(100, level * 400)}%` }} />
      </div>
      {!result ? (
        <p className="verdict">Strum {chord.name}…</p>
      ) : result.ok ? (
        // Not "clean": the detector matched a chord, it did not verify six strings.
        <p className="verdict good">
          That&apos;s {/^[AEF]/.test(chord.name) ? 'an' : 'a'} {chord.name}
        </p>
      ) : (
        <>
          <p className="verdict bad">Not quite</p>
          <p className="sub">Sounds like {result.heard}</p>
          {/* String tips only help on a near miss, not a different chord — and "near miss"
              means the detector still calls it this chord, not an arbitrary count. */}
          {result.heard === chord.name && result.missing.length > 0 && (
            <ul className="tips">
              {result.missing.map((n) => (
                <li key={n.s}>
                  Can't hear {NOTE_NAMES[n.pc]}: check {stringLabel(n.s)}
                  {n.fret ? `, fret ${n.fret}` : ', open'}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <div className="chroma" aria-hidden>
        {notes.map((v, pc) => (
          <div key={pc} className={chord.tones.includes(pc) ? 'tone' : ''}>
            <span style={{ height: `${v * 110}px` }} />
            <small>{NOTE_NAMES[pc]}</small>
          </div>
        ))}
      </div>
      <details className="debug">
        <summary>Diagnostics</summary>
        <div className="debug-peak">
          <div>
            <b>{peak.toFixed(3)}</b>
            <small>peak since reset</small>
          </div>
          <div>
            <b>{result ? result.score.toFixed(3) : '–'}</b>
            <small>live</small>
          </div>
          <button onClick={reset}>Reset</button>
        </div>
        <ol className="debug-scores">
          {ranked.map(({ name, v }) => (
            <li key={name} className={name === chord.name ? 'good' : ''}>
              <span>{name}</span>
              <span>{v.toFixed(3)}</span>
            </li>
          ))}
        </ol>
        <p className="sub">
          {!result
            ? 'Strum to measure.'
            : result.missing.length
              ? `Not heard: ${result.missing.map((n) => NOTE_NAMES[n.pc]).join(' ')}`
              : 'Every chord tone is audible somewhere in the spectrum.'}
        </p>
        <div className="row">
          <label className="debug-file">
            Replay a clip <input type="file" accept="audio/*" onChange={(e) => loadClip(e.target.files?.[0])} />
          </label>
          {isReplaying() && <button onClick={stopReplay}>Stop clip</button>}
        </div>
      </details>
    </div>
  )
}
