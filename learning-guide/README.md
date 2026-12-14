# Bansuri Sadhana

A complete, playable course in the Indian bamboo flute (bansuri), built as a self-contained static website.

Every musical example is synthesized live in the browser with the Web Audio API: a bansuri-like voice with breath, vibrato and meend; a tanpura drone; and a small tabla for the rhythmic lessons. There are no audio files to download.

## Run it

Open `index.html` in a modern browser. That is the whole build step.

For a local server (optional):

```powershell
npx serve .
# or
npx http-server .
```

## The course

| Module | Page | What is inside |
| --- | --- | --- |
| 01 | `instrument.html` | Anatomy, holding, keys and sizes, buying, care, history and masters |
| 02 | `first-notes.html` | Embouchure, breathing, first sound, long tones, fingering chart, troubleshooting |
| 03 | `sargam.html` | The twelve swaras, the ten thaats, 22 alankars, a phrase builder |
| 04 | `techniques.html` | 24 techniques with practice steps and multiple audio demos |
| 05 | `ragas.html` | 42 ragas with aroha, avaroha, pakad, vadi/samvadi, alap demos and confusable pairs |
| 06 | `taal.html` | Sam, khali, vibhag, theka; ten talas at three tempos, plus loops |
| 07 | `practice.html` | Practice room (tabla metronome, breath trainer, log), ear training, routines, tanpura |
| 08 | `repertoire.html` | Sixteen compositions with full notation and tabla accompaniment |
| 09 | `advanced.html` | Raga families, ati-komal, performance architecture, forms, advanced techniques, a year plan |
| 10 | `reference.html` | Fingering chart, glossary, listening list, FAQ, sources |

## Interactive features

- **Progress tracking** across the ten modules (localStorage), with a ring in the header and a dashboard on the home page.
- **Global search** (`Ctrl/Cmd+K` or `/`) across ragas, techniques, talas, compositions, performances, alankars, glossary terms and pages, with deep links into every section.
- **Practice room** on the practice page: a tabla metronome (all ten talas, 30–240 bpm), a 4-2-8 breath trainer, a saved practice log with CSV export, and a microphone tuner (with a demo tone).
- **Practice planner**: pick your minutes and level, get a balanced routine.
- **Raga of the day** on the home page.
- **Full performances** on the ragas page: ten multi-part sets (khayal, dhrupad-style, bhajan and dhun) with labelled sections, sargam notation and tabla / flute-only playback.
- **Ear training**: identify ragas from their pakad, single swaras, or talas from their theka.
- **Sargam phrase builder** on the sargam page, with save and load.
- **Confusable-raga A/B player** on the ragas page.
- **Flute-key selector** (Sa from bass C3 to high B5) plus tanpura volume/brightness in the header settings, and a **master tempo** (30–240 BPM), **tap tempo** and global **Loop** beside the tanpura in the player bar.

## Project layout

```
learning-guide/
├── index.html
├── instrument.html … advanced.html … reference.html
├── assets/
│   ├── css/style.css        design system
│   ├── favicon.svg
│   └── js/
│       ├── data.js          ragas, techniques, talas, compositions, performances, glossary
│       ├── audio.js         Web Audio synth: bansuri, tanpura, tabla
│       └── ui.js            rendering + interaction for every page
├── tools/check.js           content + link validator
└── README.md
```

## Notation used in the course

- `S R G M P D N` — shuddha (natural) swaras
- `r g d n` — komal (lowered) swaras, underlined
- `M^` — tivra Ma, overlined
- `S'` or a dot above — upper octave; `.N` or a dot below — lower octave
- `~G` in demo data — approach G by a meend

## Audio engine

`assets/js/audio.js` exposes:

- `BansuriAudio.playPhrase("S:2 ~R:1 G:2", { tempo, drone, swell })`
- `BansuriAudio.playTala(tala, bpm, cycles, onBeat)` / `playTalaLoop(tala, bpm, onBeat)`
- `BansuriAudio.playComposition({ score, tala, bpm, withTabla }, onBeat)`
- `BansuriAudio.playPerformance(sections, { tanpura, tempoScale })`
- `BansuriAudio.toggleTanpura()`, `setSa(freq)`, `stopAll()`

The header settings menu (top right) includes a flute-key selector (Sa from bass C3 through high B5), which transposes every demo and the tanpura. The practice page has a second, synced selector with a live Hz readout. Note the naming convention: the key names **Sa** (first three holes closed); the all-closed lowest note is **Pa**, a fourth below, so a G bansuri's lowest note is D and it may also be called a D flute in Western terms. The tanpura is a Karplus–Strong plucked-string model with detuned string pairs and a touch of jawari buzz; the tabla is a small synthesized model.

Durations are in beats; `~` means a slide into the note; `!` makes a note short (tongued).

## Adding content

Add a raga to `RAGAS` in `assets/js/data.js` with its fields and an `alap` phrase, and it appears automatically on the ragas page. Techniques, talas and compositions work the same way.

## Sargam Studio

`converter/` is a separate MusicXML-to-sargam workspace: a 9,000+ piece public-domain score library (including Christmas carols, the Flower Duet and Satie), sargam conversion in the written key, a Playback-key transposition, per-voice and per-part instrument controls, a piano keyboard, search, MusicXML/MIDI import, and orchestral playback with loop, reverb and gate. Open `converter/index.html` directly, or run `node converter/server.mjs` and open http://localhost:4173/converter/. Details are in `converter/README.md`.

## Checking

Run `node tools/check.js` after editing content. It verifies JavaScript syntax, duplicate IDs and missing fields, notation tokens, raga alap note membership, tala divisions, composition lengths, UTF-8, and local links/anchors. It prints a summary and exits non-zero on failure.

## A note on accuracy

Raga and tala details vary between gharanas, regions and teachers. This course follows common teaching versions and marks where traditions differ. The audio is a synthesized approximation, useful for pitch and phrase shape but not a substitute for recordings of master players.

## Sources

Compiled from public references including Wikipedia (*Bansuri*, *Darbari Kanada*), bansuriflute.co.uk, Anubodh Bansuri Flutes, Sound of Bansuri, FluteSangam, Raag Hindustani, the National Flute Association's bansuri article, Chandrakantha, India Instruments and One World Flutes. The full list is on `reference.html`.
