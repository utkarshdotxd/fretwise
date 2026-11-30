// Chord names and tempos only. No lyrics: those are the copyrighted part, a chord sequence is not.
export type Song = {
  title: string
  artist: string
  bpm: number
  beats: number
  // One chord per bar, played on a loop. These are simplified arrangements meant for a beginner
  // to play along to, not transcriptions: a few of the real chords are harder voicings.
  bars: string[]
  strum: string
  why: string
}

// Ordered by how hard they are to play, easiest first. Every chord here must exist in CHORDS —
// music.test.ts checks that, so a typo cannot ship a blank bar.
export const SONGS: Song[] = [
  {
    title: 'A Horse with No Name',
    artist: 'America',
    bpm: 122,
    beats: 4,
    bars: ['Em', 'D', 'Em', 'D'],
    strum: 'One downstrum per beat, four per bar.',
    why: 'Two chords, both easy, and they swap once a bar. The whole song is this loop.',
  },
  {
    title: 'Three Little Birds',
    artist: 'Bob Marley',
    bpm: 76,
    beats: 4,
    bars: ['A', 'A', 'D', 'A', 'A', 'E', 'A', 'A'],
    strum: 'One downstrum per beat. Slow enough to watch your hand.',
    why: 'Three open chords and long gaps between changes.',
  },
  {
    title: "Knockin' on Heaven's Door",
    artist: 'Bob Dylan',
    bpm: 72,
    beats: 4,
    bars: ['G', 'D', 'Am', 'Am', 'G', 'D', 'C', 'C'],
    strum: 'One downstrum per beat. The slowest song here.',
    why: 'Four chords, one change per bar, at a tempo that forgives a slow hand.',
  },
  {
    title: 'Stand By Me',
    artist: 'Ben E. King',
    bpm: 118,
    beats: 4,
    bars: ['G', 'G', 'Em', 'Em', 'C', 'D', 'G', 'G'],
    strum: 'One downstrum per beat to start.',
    why: 'Adds Em and a quick C to D change. The first one that needs real practice.',
  },
]

// Each chord the song asks for, once, in the order it first appears.
export const chordsUsed = (s: Song) => [...new Set(s.bars)]
