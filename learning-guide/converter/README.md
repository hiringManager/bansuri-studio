# Sargam Studio

A browser workspace that turns MusicXML sheet music into **sargam** notation, shows it on a piano keyboard, and plays it back with a synthesized orchestra.

![no build step](https://img.shields.io/badge/build-none-brightgreen) ![vanilla JS](https://img.shields.io/badge/JavaScript-vanilla-f7df1e) ![library](https://img.shields.io/badge/library-public%20domain-33543a)

## Run it

From the project root:

```powershell
node converter/server.mjs
```

Then open **http://localhost:4173/converter/**. The server is a zero-dependency static file server for the whole learning guide; the converter lives at `/converter/`.

You can also open `converter/index.html` directly from disk. The whole library is mirrored in `library/offline/` as small script-tag chunks (since `file://` blocks `fetch`), so everything works without a server. If you change the library, rebuild that pack with `node converter/scripts/build-offline-pack.mjs`. Importing MusicXML or MIDI files works in both modes.

For GitHub Pages, publish the repository as a static site: the app's relative paths work unchanged at `https://<user>.github.io/<repo>/converter/`.

## What it does

- **Sargam conversion** - every note is named relative to the score's written Sa: `S R G M P D N`, with lowercase for komal swaras, an overline for tivra Ma, and a dot for the octave above or below. The notation always stays in the piece's written key; the **Playback key** selector transposes the piano labels and playback only.
- **Sargam / Sheet music toggle** - switch the score panel between the sargam line and the original engraved MusicXML (via [OpenSheetMusicDisplay](https://opensheetmusicdisplay.org/)). The sheet transposes with the Playback key, and clicking a notehead auditions it, reads its swara and moves the playback position. MIDI imports show sargam only.
- **Playback key lock and diatonic transpose** - the lock keeps your chosen key when you load another piece. The **Playback key** is a pure transposition: it moves playback, the piano labels and the sheet music, but never the sargam. The separate **Diatonic transpose** dropdown is a musical transformation, so it changes the sargam as well as playback (2nd through octave, up or down), keeping each note's alteration, following MuseScore's diatonic-transposition logic.
- **Note cursor** - click a sargam token or a sheet notehead, or press ← / →, to step through the notes; arrow keys also audition the note. The cursor marks where playback continues from.
- **Voice selector** - a score's parts and voices are listed individually. Choose the full score, one part, or one voice inside a part.
- **Piano keyboard** - shows the sounding notes as the music plays; keys are clickable for a quick audition. Labels switch between note names and sargam.
- **Orchestral instruments** - piano, harp, violin, viola, cello, double bass, flute, oboe, clarinet, bassoon, trumpet, French horn, trombone and timpani, all synthesized with the Web Audio API. Each part gets its own instrument selector.
- **Search and quick filters** - instant text search across title, composer, key, instruments, collection and tags, plus one-click filters for Curated, Christmas, Jigs, Jazz & ragtime, Modernist, Irish and Bach, and a random-piece button for exploring the 9,000+ scores.
- **Import** - MusicXML is preferred: `.musicxml` / `.xml`, and compressed `.mxl` is unzipped in the browser. Standard MIDI files (`.mid` / `.midi`) are also accepted; MIDI loses notation details, so MusicXML gives the cleaner result.
- **Workspace extras** - favourites and recents saved in the browser, shareable `?piece=` links, copy-sargam-as-text, follow-playback scrolling in the sheet, per-part mute/solo and a master volume.
- **Loop, reverb and gate** - loop the whole piece, add a convolution hall reverb with adjustable mix, or chop the audio with a tempo-synced gate (1/4, 1/8 or 1/16, with depth).
- **Tempo meter** - 20 to 240 bpm, starting at the current score's tempo.

## The library

`library/` holds the MusicXML scores and three manifests:

| Source | Count | What |
| --- | --- | --- |
| `manifest.json` | 9,208 | Public-domain scores extracted from the [music21](https://www.music21.org/) corpus: Bach chorales, Palestrina, Monteverdi, Josquin, Mozart, Schumann, Chopin, Handel, Haydn, Schubert, Webern and Schoenberg, Joplin and early jazz/pop standards, hundreds of Irish jigs and reels, Scottish airs, German folk songs and more. |
| `curated.json` | 12 | Hand-arranged favourites plus public-domain editions: Twinkle Twinkle, Ode to Joy, Happy Birthday, Jingle Bells, Mary Had a Little Lamb, Frère Jacques (round), Row Your Boat, London Bridge, Old MacDonald, Canon in D (trio), Flower Duet (Lakmé), Gymnopédie No. 1. |
| `christmas.json` | 29 | Christmas carols in four-part harmony from the [Open Hymnal Project](https://openhymnal.org/) (public domain): Silent Night, Hark! The Herald Angels Sing, Joy to the World, O Come All Ye Faithful, God Rest Ye Merry Gentlemen, What Child Is This, Away in a Manger and more. |

Every file is plain MusicXML. The corpus files were stripped of engraving-only elements (`print`, `credit`, stems, beams, slurs, layout) to keep them small; pitch, rhythm, voices, key, time and tempo are untouched.

### Why not "scrape the top 1000"?

Most popular sheet music is copyrighted, so scraping and redistributing it is not something this project does. Instead, the library is built from public-domain sources, and the app imports anything you already own. What you get here is a much larger set - 9,000+ public-domain scores - with the curated favourites and Christmas carols pinned first.

### Rebuild the library

```powershell
py -m pip install music21
py converter/scripts/build-corpus-library.py --force
node converter/scripts/build-curated-library.mjs
py converter/scripts/build-christmas-library.py
node converter/scripts/refresh-manifest-metadata.mjs
node converter/scripts/build-offline-pack.mjs
```

The corpus script parses the music21 corpus, filters fragments and giant works, sanitizes the MusicXML and writes the manifest. It takes 30+ minutes for the full set. The Node script validates every measure of the curated arrangements and writes both the XML and `curated.json`. The Christmas script converts the public-domain Open Hymnal ABC sources kept in `scripts/sources/christmas/` into MusicXML and writes `christmas.json`. The metadata script recounts voices from the actual MusicXML, and the offline pack script gzips every score into script-tag chunks so `index.html` also works from `file://`.

## Project layout

```
converter/
├── index.html
├── server.mjs                  zero-dependency static server
├── css/app.css
├── vendor/
│   └── opensheetmusicdisplay.min.js   staff-notation renderer (lazy-loaded)
├── js/
│   ├── sargam.js               swara mapping, Sa anchoring, tempo maths
│   ├── musicxml.js             MusicXML -> flat score model
│   ├── midi.js                 MIDI -> flat score model
│   ├── instruments.js          synthesized orchestra
│   ├── audio.js                scheduler, reverb, gate, transport
│   └── app.js                  UI controller
├── library/
│   ├── manifest.json           corpus library
│   ├── curated.json            curated starter set + Flower Duet
│   ├── christmas.json          Christmas carols
│   ├── scores/…                corpus MusicXML
│   ├── curated/…               curated MusicXML
│   ├── christmas/…             carol MusicXML
│   └── offline/…               gzipped script-tag pack for file:// use
└── scripts/
    ├── build-corpus-library.py
    ├── build-curated-library.mjs
    ├── build-christmas-library.py
    ├── build-offline-pack.mjs
    └── sources/                Flower Duet + Open Hymnal ABC sources
```

## MusicXML and MIDI support

Supported MusicXML: `score-partwise`, multiple parts, multiple voices per part (including `backup`/`forward`), chords, ties, rests, tempo directions and tempo changes, key/time signatures. `score-timewise` and compressed `.mxl` files are not supported; unzip an `.mxl` and import the inner `.xml`.

Supported MIDI: Standard MIDI Files format 0 and 1, with tempo, time-signature and key-signature meta events, running status, track names and General MIDI programs. SMPTE-timed files and format 2 are rejected with a message. MusicXML is preferred because it preserves voices, staves and notation.

## Notation cheat-sheet

| Swara | Semitones above Sa | Western (in C) |
| --- | --- | --- |
| S | 0 | C |
| r | 1 | D♭ |
| R | 2 | D |
| g | 3 | E♭ |
| G | 4 | E |
| M | 5 | F |
| m | 6 | F♯ |
| P | 7 | G |
| d | 8 | A♭ |
| D | 9 | A |
| n | 10 | B♭ |
| N | 11 | B |

## Tests

```powershell
node converter/tests/test-core.mjs
```

A dependency-free suite covering swara mapping, Sa anchoring, key spellings (including a round-trip for every MIDI value in every key), tempo maths and diatonic transposition (key changes keep each note's scale degree; step transposition walks the scale and returns to the original note when reversed).

## Notes

- Transposing instruments are shown as written (sargam and sheet) but played at sounding pitch on the piano and in playback.
- All audio is synthesized live; there are no sample files.
- The playback engine schedules notes with a look-ahead clock and supports pause/resume, looping and tempo changes. The Playback key only transposes the piano and playback; the sargam score stays in the written key.
- The reverb impulse is generated in the browser.
- The music21 corpus is public domain; music21 itself is BSD-licensed. This project only ships the extracted public-domain scores. The Christmas carols come from the Open Hymnal Project's public-domain ABC sources. OpenSheetMusicDisplay is BSD-3-Clause and is vendored locally in `vendor/`.
- The full Flower Duet arrangement was converted from the G. Pollen (1999) MIDI transcription hosted at el-atril.com; Delibes' composition is public domain.
