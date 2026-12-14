#!/usr/bin/env node
/*
 * Writes hand-arranged, public-domain starter pieces as MusicXML plus
 * library/curated.json.  The tiny notation DSL:
 *
 *   C4:q  D4:e  [C3,E3,G3]:h  R:w
 *
 * Pitch = letter + optional #/b + octave.  Duration = w h q e s, optional
 * trailing dot.  Measures are separated with |.
 */
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIB = path.join(ROOT, "library");
const SCORES = path.join(LIB, "curated");

const DUR_VALUE = { w: 16, h: 8, q: 4, e: 2, s: 1 };
const DUR_TYPE = { w: "whole", h: "half", q: "quarter", e: "eighth", s: "16th" };
const STEP_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function escapeXml(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function parsePitch(text) {
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(text);
  if (!match) throw new Error("Bad pitch: " + text);
  const alter = match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0;
  const octave = Number(match[3]);
  const midi = 12 * (octave + 1) + STEP_PC[match[1]] + alter;
  return { step: match[1], alter, octave, midi };
}

function parsePart(text) {
  return text.trim().split("|").map((measure) => measure.trim()).filter(Boolean).map((measure) => {
    const events = [];
    let total = 0;
    for (const token of measure.split(/\s+/)) {
      const [head, durRaw] = token.split(":");
      if (!head || !durRaw) throw new Error("Bad token: " + token);
      const dotted = durRaw.endsWith(".");
      const base = dotted ? durRaw.slice(0, -1) : durRaw;
      if (!(base in DUR_VALUE)) throw new Error("Bad duration: " + token);
      const duration = DUR_VALUE[base] * (dotted ? 1.5 : 1);
      total += duration;
      if (head === "R") {
        events.push({ rest: true, duration, type: DUR_TYPE[base], dotted });
      } else {
        const names = head.startsWith("[") ? head.slice(1, -1).split(",") : [head];
        events.push({
          pitches: names.map(parsePitch),
          duration,
          type: DUR_TYPE[base],
          dotted,
          rest: false,
        });
      }
    }
    return { events, total };
  });
}

function keyLabel(fifths, mode) {
  const major = ["Cb", "Gb", "Db", "Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E", "B", "F#", "C#"];
  const minor = ["Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E", "B", "F#", "C#", "G#", "D#", "A#"];
  const i = Math.max(-7, Math.min(7, fifths || 0)) + 7;
  return mode === "minor" ? minor[i] + " minor" : major[i] + " major";
}

function clefFor(measures) {
  let sum = 0;
  let count = 0;
  for (const m of measures) {
    for (const e of m.events) {
      if (e.rest) continue;
      for (const p of e.pitches) {
        sum += p.midi;
        count++;
      }
    }
  }
  const avg = count ? sum / count : 60;
  return avg < 55 ? { sign: "F", line: 4 } : { sign: "G", line: 2 };
}

function noteXml(event, voice) {
  const dot = event.dotted ? "\n      <dot/>" : "";
  if (event.rest) {
    return `      <note>
        <rest/>
        <duration>${event.duration}</duration>
        <voice>${voice}</voice>
        <type>${event.type}</type>${dot}
      </note>`;
  }
  return event.pitches.map((p, i) => `      <note>${i ? "\n        <chord/>" : ""}
        <pitch>
          <step>${p.step}</step>${p.alter ? `\n          <alter>${p.alter}</alter>` : ""}
          <octave>${p.octave}</octave>
        </pitch>
        <duration>${event.duration}</duration>
        <voice>${voice}</voice>
        <type>${event.type}</type>${dot}
      </note>`).join("\n");
}

function partXml(part, index, tune) {
  const id = "P" + (index + 1);
  const measures = part.measures.map((measure, mi) => {
    let attributes = "";
    if (mi === 0) {
      const clef = part.clef;
      attributes = `      <attributes>
        <divisions>4</divisions>
        <key><fifths>${tune.fifths}</fifths><mode>${tune.mode || "major"}</mode></key>
        <time><beats>${tune.beats}</beats><beat-type>${tune.beatType}</beat-type></time>
        <clef><sign>${clef.sign}</sign><line>${clef.line}</line></clef>
      </attributes>`;
      if (index === 0) {
        attributes += `
      <direction placement="above">
        <direction-type>
          <metronome><beat-unit>quarter</beat-unit><per-minute>${tune.tempo}</per-minute></metronome>
        </direction-type>
        <sound tempo="${tune.tempo}"/>
      </direction>`;
      }
    }
    return `    <measure number="${mi + 1}">
${attributes}
${measure.events.map((e) => noteXml(e, 1)).join("\n")}
    </measure>`;
  }).join("\n");

  return `  <part id="${id}">
${measures}
  </part>`;
}

function scoreXml(tune) {
  const partList = tune.parts.map((part, i) => `    <score-part id="P${i + 1}">
      <part-name>${escapeXml(part.name)}</part-name>
      <score-instrument id="P${i + 1}-I1"><instrument-name>${escapeXml(part.name)}</instrument-name></score-instrument>
    </score-part>`).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>${escapeXml(tune.title)}</work-title></work>
  <identification>
    <creator type="composer">${escapeXml(tune.composer)}</creator>
    <encoding><software>Sargam Studio curated library</software></encoding>
  </identification>
  <part-list>
${partList}
  </part-list>
${tune.parts.map((part, i) => partXml(part, i, tune)).join("\n")}
</score-partwise>
`;
}

// Pieces that come from an existing MusicXML file rather than the notation DSL.
const EXTERNAL = [
  {
    slug: "flower-duet",
    source: "sources/flower-duet.musicxml",
    title: "Flower Duet (Lakmé)",
    composer: "Léo Delibes",
    tags: ["classical", "opera", "delibes", "duet"],
  },
  {
    slug: "satie-gymnopedie-1",
    source: "sources/satie-gymnopedie-1.musicxml",
    title: "Gymnopédie No. 1",
    composer: "Erik Satie",
    tags: ["classical", "modernist", "impressionist", "piano"],
  },
];

function analyzeMusicXML(xml) {
  const num = (re, fallback) => {
    const match = re.exec(xml);
    return match ? Number(match[1]) : fallback;
  };
  const fifths = num(/<fifths>(-?\d+)<\/fifths>/, 0);
  const mode = (/<mode>([^<]+)<\/mode>/.exec(xml) || [])[1] || "major";
  const beats = num(/<beats>(\d+)<\/beats>/, 4);
  const beatType = num(/<beat-type>(\d+)<\/beat-type>/, 4);
  const tempo = Math.round(num(/<sound[^>]*tempo="([\d.]+)"/, 100));
  const divisions = num(/<divisions>(\d+)<\/divisions>/, 1);
  let ticks = 0;
  for (const match of xml.matchAll(/<duration>(\d+)<\/duration>/g)) ticks += Number(match[1]);
  const noteCount = (xml.match(/<note[\s>]/g) || []).length;
  const partNames = [...xml.matchAll(/<part-name>([^<]*)<\/part-name>/g)]
    .map((match) => match[1].trim())
    .filter(Boolean);
  const voiceIds = new Set([...xml.matchAll(/<voice>([^<]+)<\/voice>/g)].map((match) => match[1]));
  return {
    fifths,
    mode,
    time: beats + "/" + beatType,
    tempo,
    beats: ticks / divisions,
    notes: noteCount,
    partNames: partNames.length ? partNames : ["Voice"],
    voices: Math.max(1, partNames.length, voiceIds.size),
  };
}

// --------------------------------------------------------------------- tunes

const TUNES = [
  {
    slug: "twinkle",
    title: "Twinkle, Twinkle, Little Star",
    composer: "Traditional",
    fifths: 0, mode: "major", beats: 4, beatType: 4, tempo: 100,
    tags: ["nursery", "starter", "duet"],
    parts: [
      {
        name: "Flute",
        notes: `C4:q C4:q G4:q G4:q | A4:q A4:q G4:h | F4:q F4:q E4:q E4:q | D4:q D4:q C4:h |
                G4:q G4:q F4:q F4:q | E4:q E4:q D4:h | G4:q G4:q F4:q F4:q | E4:q E4:q D4:h |
                C4:q C4:q G4:q G4:q | A4:q A4:q G4:h | F4:q F4:q E4:q E4:q | D4:q D4:q C4:h`,
      },
      {
        name: "Piano",
        notes: `[C3,E3,G3]:h [C3,E3,G3]:h | [C3,E3,G3]:h [C3,E3,G3]:h | [F3,A3,C4]:h [C3,E3,G3]:h | [G3,B3,D4]:h [C3,E3,G3]:h |
                [C3,E3,G3]:h [F3,A3,C4]:h | [C3,E3,G3]:h [G3,B3,D4]:h | [C3,E3,G3]:h [F3,A3,C4]:h | [C3,E3,G3]:h [G3,B3,D4]:h |
                [C3,E3,G3]:h [C3,E3,G3]:h | [C3,E3,G3]:h [C3,E3,G3]:h | [F3,A3,C4]:h [C3,E3,G3]:h | [G3,B3,D4]:h [C3,E3,G3]:h`,
      },
    ],
  },
  {
    slug: "ode-to-joy",
    title: "Ode to Joy",
    composer: "L. van Beethoven",
    fifths: 0, mode: "major", beats: 4, beatType: 4, tempo: 104,
    tags: ["classical", "starter", "duet"],
    parts: [
      {
        name: "Flute",
        notes: `E4:q E4:q F4:q G4:q | G4:q F4:q E4:q D4:q | C4:q C4:q D4:q E4:q | E4:q. D4:e D4:h |
                E4:q E4:q F4:q G4:q | G4:q F4:q E4:q D4:q | C4:q C4:q D4:q E4:q | D4:q. C4:e C4:h`,
      },
      {
        name: "Cello",
        notes: `C3:h C3:h | G2:h G2:h | C3:h C3:h | G2:h G2:h |
                C3:h C3:h | G2:h G2:h | C3:h G2:h | G2:h C3:h`,
      },
    ],
  },
  {
    slug: "happy-birthday",
    title: "Happy Birthday",
    composer: "Traditional",
    fifths: 0, mode: "major", beats: 3, beatType: 4, tempo: 110,
    tags: ["nursery", "starter", "duet"],
    parts: [
      {
        name: "Flute",
        notes: `R:h G4:e G4:e | A4:q G4:q C5:q | B4:h G4:e G4:e | A4:q G4:q D5:q |
                C5:h G4:e G4:e | E5:q C5:q B4:q | A4:h F4:e F4:e | E4:q C5:q B4:q |
                A4:h G4:e G4:e | A4:q G4:q C5:q | B4:h G4:e G4:e | A4:q G4:q D5:q |
                C5:h.`,
      },
      {
        name: "Piano",
        notes: `[C3,E3,G3]:h. | [C3,E3,G3]:h. | [G3,B3,D4]:h. | [G3,B3,D4]:h. |
                [C3,E3,G3]:h. | [C3,E3,G3]:h. | [F3,A3,C4]:h. | [F3,A3,C4]:h. |
                [C3,E3,G3]:h. | [C3,E3,G3]:h. | [G3,B3,D4]:h. | [G3,B3,D4]:h. |
                [C3,E3,G3]:h.`,
      },
    ],
  },
  {
    slug: "jingle-bells",
    title: "Jingle Bells",
    composer: "James Lord Pierpont",
    fifths: 0, mode: "major", beats: 4, beatType: 4, tempo: 120,
    tags: ["holiday", "starter", "duet"],
    parts: [
      {
        name: "Flute",
        notes: `E4:q E4:q E4:h | E4:q E4:q E4:h | E4:q G4:q C4:q D4:q | E4:w |
                F4:q F4:q F4:q F4:q | F4:q E4:q E4:q E4:q | E4:q D4:q D4:q E4:q | D4:h G4:h`,
      },
      {
        name: "Piano",
        notes: `[C3,E3,G3]:h [C3,E3,G3]:h | [C3,E3,G3]:h [C3,E3,G3]:h | [C3,E3,G3]:h [G2,B2,D3]:h | [C3,E3,G3]:h [C3,E3,G3]:h |
                [F3,A3,C4]:h [F3,A3,C4]:h | [C3,E3,G3]:h [C3,E3,G3]:h | [G2,B2,D3]:h [G2,B2,D3]:h | [G2,B2,D3]:h [C3,E3,G3]:h`,
      },
    ],
  },
  {
    slug: "mary-had-a-little-lamb",
    title: "Mary Had a Little Lamb",
    composer: "Traditional",
    fifths: 0, mode: "major", beats: 4, beatType: 4, tempo: 108,
    tags: ["nursery", "starter"],
    parts: [
      {
        name: "Flute",
        notes: `E4:q D4:q C4:q D4:q | E4:q E4:q E4:h | D4:q D4:q D4:h | E4:q G4:q G4:h |
                E4:q D4:q C4:q D4:q | E4:q E4:q E4:q E4:q | D4:q D4:q E4:q D4:q | C4:w`,
      },
    ],
  },
  {
    slug: "frere-jacques",
    title: "Frère Jacques",
    composer: "Traditional",
    fifths: 0, mode: "major", beats: 4, beatType: 4, tempo: 100,
    tags: ["nursery", "round", "two voices"],
    parts: [
      {
        name: "Flute",
        notes: `C4:q D4:q E4:q C4:q | C4:q D4:q E4:q C4:q | E4:q F4:q G4:h | E4:q F4:q G4:h |
                G4:e A4:e G4:e F4:e E4:q C4:q | G4:e A4:e G4:e F4:e E4:q C4:q | C4:q G3:q C4:h | C4:q G3:q C4:h |
                R:w | R:w`,
      },
      {
        name: "Clarinet",
        notes: `R:w | R:w |
                C4:q D4:q E4:q C4:q | C4:q D4:q E4:q C4:q | E4:q F4:q G4:h | E4:q F4:q G4:h |
                G4:e A4:e G4:e F4:e E4:q C4:q | G4:e A4:e G4:e F4:e E4:q C4:q | C4:q G3:q C4:h | C4:q G3:q C4:h`,
      },
    ],
  },
  {
    slug: "row-your-boat",
    title: "Row, Row, Row Your Boat",
    composer: "Traditional",
    fifths: 0, mode: "major", beats: 6, beatType: 8, tempo: 100,
    tags: ["nursery", "starter", "duet"],
    parts: [
      {
        name: "Flute",
        notes: `C4:e C4:e C4:e D4:e E4:q | E4:e D4:e E4:e F4:e G4:q | C5:e C5:e C5:e G4:e G4:e G4:e |
                E4:e E4:e E4:e C4:e C4:e C4:e | G4:e F4:e E4:e D4:e C4:q | C4:h.`,
      },
      {
        name: "Harp",
        notes: `C3:e G3:e E4:e G3:e C4:e G3:e | C3:e G3:e E4:e G3:e C4:e G3:e | C3:e G3:e E4:e G3:e C4:e G3:e |
                C3:e G3:e E4:e G3:e C4:e G3:e | G2:e D3:e B3:e D3:e G3:e D3:e | C3:e G3:e E4:e G3:e C4:e G3:e`,
      },
    ],
  },
  {
    slug: "london-bridge",
    title: "London Bridge Is Falling Down",
    composer: "Traditional",
    fifths: 0, mode: "major", beats: 4, beatType: 4, tempo: 112,
    tags: ["nursery", "starter"],
    parts: [
      {
        name: "Flute",
        notes: `G4:q A4:q G4:q F4:q | E4:q F4:q G4:h | D4:q E4:q F4:h | E4:q F4:q G4:h |
                G4:q A4:q G4:q F4:q | E4:q F4:q G4:h | D4:h G4:h | E4:q C4:h.`,
      },
    ],
  },
  {
    slug: "old-macdonald",
    title: "Old MacDonald Had a Farm",
    composer: "Traditional",
    fifths: 1, mode: "major", beats: 4, beatType: 4, tempo: 112,
    tags: ["nursery", "starter", "G major"],
    parts: [
      {
        name: "Violin",
        notes: `G4:q G4:q G4:q D4:q | E4:q E4:q D4:h | B4:q B4:q A4:q A4:q | G4:h D4:h |
                G4:q G4:q G4:q D4:q | E4:q E4:q D4:h | B4:q B4:q A4:q A4:q | G4:w`,
      },
    ],
  },
  {
    slug: "canon-in-d",
    title: "Canon in D · theme",
    composer: "Johann Pachelbel",
    fifths: 2, mode: "major", beats: 4, beatType: 4, tempo: 72,
    tags: ["classical", "baroque", "trio", "starter"],
    parts: [
      {
        name: "Violin",
        notes: `F#5:h E5:h | D5:h C#5:h | B4:h A4:h | B4:h C#5:h |
                D5:h E5:h | F#5:h G5:h | A5:h B5:h | A5:h F#5:h`,
      },
      {
        name: "Cello",
        notes: `D3:w | A2:w | B2:w | F#2:w | G2:w | D3:w | G2:w | A2:w`,
      },
      {
        name: "Harp",
        notes: `[D3,F#3,A3]:h [D3,F#3,A3]:h | [A2,C#3,E3]:h [A2,C#3,E3]:h | [B2,D3,F#3]:h [B2,D3,F#3]:h | [F#2,A2,C#3]:h [F#2,A2,C#3]:h |
                [G2,B2,D3]:h [G2,B2,D3]:h | [D3,F#3,A3]:h [D3,F#3,A3]:h | [G2,B2,D3]:h [G2,B2,D3]:h | [A2,C#3,E3]:h [A2,C#3,E3]:h`,
      },
    ],
  },
];

// ------------------------------------------------------------------- build

async function main() {
  await mkdir(SCORES, { recursive: true });
  const entries = [];
  const nominal = TUNES.map((tune) => (tune.beats * 4) / tune.beatType);

  for (let ti = 0; ti < TUNES.length; ti++) {
    const tune = TUNES[ti];
    const beatsPerMeasure = nominal[ti];
    const parts = tune.parts.map((part) => {
      const measures = parsePart(part.notes);
      measures.forEach((measure, mi) => {
        const beats = measure.total / 4;
        if (Math.abs(beats - beatsPerMeasure) > 1e-6) {
          throw new Error(`${tune.slug} / ${part.name} measure ${mi + 1}: ${beats} beats, expected ${beatsPerMeasure}`);
        }
      });
      return { ...part, measures, clef: clefFor(measures) };
    });
    const measureCount = parts[0].measures.length;
    parts.forEach((part) => {
      if (part.measures.length !== measureCount) {
        throw new Error(`${tune.slug}: parts have different measure counts (${part.name})`);
      }
    });

    const resolved = { ...tune, parts };
    const xml = scoreXml(resolved);
    const file = `curated/${tune.slug}.musicxml`;
    await writeFile(path.join(SCORES, tune.slug + ".musicxml"), xml, "utf8");

    let noteCount = 0;
    for (const part of parts) {
      for (const measure of part.measures) {
        for (const event of measure.events) {
          if (!event.rest) noteCount += event.pitches.length;
        }
      }
    }
    const totalBeats = measureCount * beatsPerMeasure;
    const level = noteCount > 400 ? 3 : noteCount > 120 ? 2 : 1;
    entries.push({
      id: "curated-" + tune.slug,
      title: tune.title,
      composer: tune.composer,
      collection: "Curated favourites",
      key: keyLabel(tune.fifths, tune.mode),
      fifths: tune.fifths,
      mode: tune.mode,
      time: tune.beats + "/" + tune.beatType,
      tempo: tune.tempo,
      parts: parts.map((p) => p.name),
      partCount: parts.length,
      voiceCount: parts.length,
      notes: noteCount,
      beats: totalBeats,
      level,
      tags: ["curated", ...tune.tags],
      file,
    });
  }

  for (const ext of EXTERNAL) {
    const sourcePath = path.join(ROOT, "scripts", ext.source);
    const xml = await readFile(sourcePath, "utf8");
    const info = analyzeMusicXML(xml);
    const destName = ext.slug + ".musicxml";
    await copyFile(sourcePath, path.join(SCORES, destName));
    const level = info.notes > 400 ? 3 : info.notes > 120 ? 2 : 1;
    entries.push({
      id: "curated-" + ext.slug,
      title: ext.title,
      composer: ext.composer,
      collection: "Curated favourites",
      key: keyLabel(info.fifths, info.mode),
      fifths: info.fifths,
      mode: info.mode,
      time: info.time,
      tempo: info.tempo,
      parts: info.partNames,
      partCount: info.partNames.length,
      voiceCount: info.voices,
      notes: info.notes,
      beats: Math.round(info.beats),
      level,
      tags: ["curated", ...(ext.tags || [])],
      file: "curated/" + destName,
    });
  }

  const manifest = {
    name: "Curated favourites",
    source: "Hand-arranged melodies and public-domain editions",
    count: entries.length,
    generated: new Date().toISOString().slice(0, 10),
    pieces: entries,
  };
  await writeFile(path.join(LIB, "curated.json"), JSON.stringify(manifest, null, 1), "utf8");
  console.log(`Wrote ${entries.length} curated pieces and library/curated.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
