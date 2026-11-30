import { useEffect, useState } from 'react'
import { startBeat } from './audio.ts'
import { chordsUsed, SONGS, type Song } from './songs.ts'
import { save } from './store.ts'

export function Songs() {
  const [pick, setPick] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [beat, setBeat] = useState(-1)
  const [bar, setBar] = useState(-1)
  const song = SONGS[pick]

  useEffect(() => {
    if (!playing) return
    const stop = startBeat(
      () => ({ bpm: song.bpm, beats: song.beats, click: true }),
      (b, n) => {
        setBeat(b)
        // Bar 0 is a free count-in, so you are not already behind when the first chord lands.
        setBar(n < 1 ? -1 : (n - 1) % song.bars.length)
      },
    )
    return () => {
      stop()
      setBeat(-1)
      setBar(-1)
    }
    // Changing song mid-play restarts the clock, which is what you want: the new song has its
    // own tempo and its own bar count.
  }, [playing, song])

  return (
    <section className="songs">
      <div className="row song-pick">
        {SONGS.map((s, i) => (
          <button
            key={s.title}
            aria-pressed={i === pick}
            onClick={() => {
              setPick(i)
              setBar(-1)
            }}
          >
            {s.title}
          </button>
        ))}
      </div>

      <h3>{song.title}</h3>
      <p className="sub">
        {song.artist} · {song.bpm} BPM · {song.beats} beats per bar
      </p>
      <p className="why">{song.why}</p>

      <h4>Chords you need</h4>
      <div className="row">
        {chordsUsed(song).map((c) => (
          // Straight to that shape in the trainer, with the mic checking it.
          <button key={c} onClick={() => save({ tab: 'Chords', chord: c })}>
            {c}
          </button>
        ))}
      </div>

      <h4>The loop</h4>
      <Bars song={song} at={bar} />
      <p className="sub">{song.strum}</p>

      <div className="beats" aria-hidden>
        {Array.from({ length: song.beats }, (_, i) => (
          <span key={i} className={(i === beat ? 'on' : '') + (i === 0 ? ' accent' : '')} />
        ))}
      </div>
      <button className="primary" onClick={() => setPlaying((p) => !p)}>
        {playing ? 'Stop' : 'Play along'}
      </button>
      <p className="sub">
        You get one free bar of clicks before the first chord. Change at the <b>end</b> of a bar, so your hand is already
        in place when the next one starts.
      </p>
    </section>
  )
}

function Bars({ song, at }: { song: Song; at: number }) {
  // A repeated chord gets its bar left blank, the way a real chart is written: it means
  // "keep holding", and printing the name again makes it look like a change.
  return (
    <ol className="song-bars">
      {song.bars.map((c, i) => (
        <li key={i} className={i === at ? 'on' : ''}>
          <b>{i > 0 && song.bars[i - 1] === c ? '' : c}</b>
        </li>
      ))}
    </ol>
  )
}
