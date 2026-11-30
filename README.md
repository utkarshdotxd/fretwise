# Fretwise

Learn guitar in your browser. Fretwise listens through your laptop's mic, tunes your guitar, and tells you whether the chord you just strummed was the right one, down to which string didn't ring.

**[Try it at utkarshdotxd.github.io/fretwise](https://utkarshdotxd.github.io/fretwise/)**. No install, no account, and the audio never leaves your browser.

<p>
  <img src="docs/chords.png" width="49%" alt="Chords tab: an E major diagram with finger numbers, fret numbers and string names">
  <img src="docs/songs.png" width="49%" alt="Songs tab: A Horse with No Name as a four-bar loop of Em and D, with a Play along button">
</p>

## What it does

- **Tuner.** Pluck a string and it snaps to the nearest one in standard tuning, or pick the string yourself.
- **Chord checker.** 16 chords: the 8 open chords, then 7ths and the first barres (F, Bm). Pick one, strum it, and it says whether it heard that chord. If the chord is close but a string didn't sound, that string is circled on the diagram.
- **Diagrams a beginner can follow.** Fret numbers, string names, and a string-by-string guide in plain words. A chord chart is hard to read until someone tells you which line is which string.
- **Songs.** Four easy songs to play along to: A Horse with No Name, Three Little Birds, Knockin' on Heaven's Door and Stand By Me. You get one bar of clicks, then the current chord lights up on the beat. Chords and tempo only, no lyrics.
- **Metronome.** Keeps ticking while you switch tabs.

Your tempo, last tab and chosen chord are saved in the browser.

## Run it locally

```sh
npm install
npm run dev     # open the printed URL in Chrome, click "Enable mic"
npm test        # chord-detection self-check (Node 23.6+)
```

The mic only works on `localhost` or HTTPS. Plug in headphones if you use the metronome while the chord checker is listening. Tested in Chrome.

## How it hears

- **Tuner** (`Tuner.tsx`): `pitchy` (McLeod pitch method) on a 4096-sample window. It snaps to the nearest string, or the string you pick.
- **Chord checker** (`music.ts`): 16384-point spectrum, then spectral peaks folded into 12 note classes. These are compared against each chord shape's expected profile, overtones included. A chord passes when it is the closest shape in the library and every string's note is audible.
- The detector constants were picked by sweeping synthetic Karplus-Strong strums. They still need checking against a real guitar.

## Help tune the detector

This is the most useful thing you can do if you play. The chord thresholds have only been tested on synthetic strums, so real guitars, rooms and laptop mics will find cases they get wrong.

Open the **Diagnostics** panel under the chord checker. It shows the peak score since the last reset and the closest chords in the library. If it gets a chord wrong, [open an issue](https://github.com/utkarshdotxd/fretwise/issues) with:

- the chord you played and what it heard
- the peak score and the top few chords from the panel
- your setup: guitar type and mic (built-in or USB)

A short recording helps most. The panel can replay an audio clip through the detector, so a clip that fails can be fixed and turned into a test.

## Roadmap

1. **Beginner.** Tuning, the 8 open chords, downstrums with the metronome. *Done:* tuner, chord library and checker, metronome, play-along songs. *Next:* one-minute chord changes (counts clean changes in 60 s), practice log and streak.
2. **Early intermediate.** 7th chords, first barres (F, Bm), strumming patterns. *App:* score each chord change in a song, a strum-timing coach (early or late on each strum), record-and-compare.
3. **Intermediate.** Movable barre chords, power chords, minor pentatonic box 1, fingerpicking, fretboard notes. *App:* scale trainer checked by pitch, fretboard quiz ("play C on string 5"), speed trainer that raises the BPM while you stay clean.
4. **Advanced.** All 5 pentatonic boxes, major scale and CAGED, intervals, ear training, improvising. *App:* ear trainer (the app plays, you find it), improvising over backing loops with note-in-key feedback.

Single-note features (tuner, scales, fretboard, ear training) are very reliable from a mic. Chord features are reliable for known shapes, which is why the app always says which chord it expects.

## License

[MIT](LICENSE)
