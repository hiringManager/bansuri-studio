/* Standard MIDI File -> the same score model that the MusicXML parser
 * produces, so every studio feature (sargam, voices, instruments, piano)
 * works on imported MIDI too.
 */
(function () {
  "use strict";
  const SG = (window.SG = window.SG || {});

  // General MIDI program names, used for part names and instrument guessing.
  const GM_NAMES = (
    "Acoustic Grand Piano,Bright Acoustic Piano,Electric Grand Piano,Honky-tonk Piano," +
    "Electric Piano 1,Electric Piano 2,Harpsichord,Clavinet,Celesta,Glockenspiel,Music Box," +
    "Vibraphone,Marimba,Xylophone,Tubular Bells,Dulcimer,Drawbar Organ,Percussive Organ," +
    "Rock Organ,Church Organ,Reed Organ,Accordion,Harmonica,Tango Accordion," +
    "Acoustic Guitar (nylon),Acoustic Guitar (steel),Electric Guitar (jazz)," +
    "Electric Guitar (clean),Electric Guitar (muted),Overdriven Guitar,Distortion Guitar," +
    "Guitar Harmonics,Acoustic Bass,Electric Bass (finger),Electric Bass (pick),Fretless Bass," +
    "Slap Bass 1,Slap Bass 2,Synth Bass 1,Synth Bass 2,Violin,Viola,Cello,Contrabass," +
    "Tremolo Strings,Pizzicato Strings,Orchestral Harp,Timpani,String Ensemble 1," +
    "String Ensemble 2,Synth Strings 1,Synth Strings 2,Choir Aahs,Voice Oohs,Synth Voice," +
    "Orchestra Hit,Trumpet,Trombone,Tuba,Muted Trumpet,French Horn,Brass Section," +
    "Synth Brass 1,Synth Brass 2,Soprano Sax,Alto Sax,Tenor Sax,Baritone Sax,Oboe," +
    "English Horn,Bassoon,Clarinet,Piccolo,Flute,Recorder,Pan Flute,Blown Bottle,Shakuhachi," +
    "Whistle,Ocarina,Lead 1 (square),Lead 2 (sawtooth),Lead 3 (calliope),Lead 4 (chiff)," +
    "Lead 5 (charang),Lead 6 (voice),Lead 7 (fifths),Lead 8 (bass + lead),Pad 1 (new age)," +
    "Pad 2 (warm),Pad 3 (polysynth),Pad 4 (choir),Pad 5 (bowed),Pad 6 (metallic),Pad 7 (halo)," +
    "Pad 8 (sweep),FX 1 (rain),FX 2 (soundtrack),FX 3 (crystal),FX 4 (atmosphere)," +
    "FX 5 (brightness),FX 6 (goblins),FX 7 (echoes),FX 8 (sci-fi),Sitar,Banjo,Shamisen,Koto," +
    "Kalimba,Bagpipe,Fiddle,Shanai,Tinkle Bell,Agogo,Steel Drums,Woodblock,Taiko Drum," +
    "Melodic Tom,Synth Drum,Reverse Cymbal,Guitar Fret Noise,Breath Noise,Seashore," +
    "Bird Tweet,Telephone Ring,Helicopter,Applause,Gunshot"
  ).split(",");

  function typeForDuration(beats) {
    if (beats >= 4) return "whole";
    if (beats >= 2) return "half";
    if (beats >= 1) return "quarter";
    if (beats >= 0.5) return "eighth";
    return "16th";
  }

  function pitchForMidi(midi, fifths) {
    return SG.pitchFromMidi(midi, fifths);
  }

  function readText(bytes) {
    try {
      return new TextDecoder("utf-8").decode(bytes).replace(/\0+$/, "").trim();
    } catch (err) {
      return "";
    }
  }

  function parseMIDI(arrayBuffer, fallbackTitle) {
    const bytes = new Uint8Array(arrayBuffer);
    let pos = 0;
    const ascii = (offset, length) => String.fromCharCode(...bytes.subarray(offset, offset + length));

    if (bytes.length < 14 || ascii(0, 4) !== "MThd") throw new Error("Not a Standard MIDI File.");
    pos = 4;
    const headerLength = (bytes[pos++] << 24 >>> 0) + (bytes[pos++] << 16) + (bytes[pos++] << 8) + bytes[pos++];
    const format = (bytes[pos++] << 8) | bytes[pos++];
    const trackCount = (bytes[pos++] << 8) | bytes[pos++];
    const division = (bytes[pos++] << 8) | bytes[pos++];
    pos = 8 + headerLength;
    if (division & 0x8000) throw new Error("SMPTE-timed MIDI files are not supported.");
    if (!division) throw new Error("MIDI file has no ticks-per-quarter value.");
    if (format === 2) throw new Error("MIDI format 2 (independent sequences) is not supported.");

    const tempoEvents = [];
    const timeSigEvents = [];
    let keySig = null;
    const tracks = [];

    for (let t = 0; t < trackCount && pos + 8 <= bytes.length; t++) {
      const id = ascii(pos, 4);
      pos += 4;
      const length = (bytes[pos++] << 24 >>> 0) + (bytes[pos++] << 16) + (bytes[pos++] << 8) + bytes[pos++];
      const end = Math.min(bytes.length, pos + length);
      if (id !== "MTrk") {
        pos = end;
        continue;
      }
      const track = {
        index: t,
        name: "",
        instrumentName: "",
        notes: [],
      };
      const programs = new Map();
      const open = new Map();
      let p = pos;
      let running = 0;
      let tick = 0;
      let lastTick = 0;

      const readVar = () => {
        let value = 0;
        let b;
        do {
          b = bytes[p++];
          value = (value << 7) | (b & 0x7f);
        } while (b & 0x80);
        return value;
      };

      while (p < end) {
        tick += readVar();
        lastTick = tick;
        if (p >= end) break;
        let status = bytes[p];
        if (status & 0x80) {
          running = status;
          p++;
        } else {
          status = running;
        }
        if (!status) break;

        if (status === 0xff) {
          const type = bytes[p++];
          const length = readVar();
          const payload = bytes.subarray(p, p + length);
          p += length;
          if (type === 0x03 && !track.name) track.name = readText(payload);
          else if (type === 0x04 && !track.instrumentName) track.instrumentName = readText(payload);
          else if (type === 0x51 && length === 3) {
            tempoEvents.push({ tick, usec: (payload[0] << 16) | (payload[1] << 8) | payload[2] });
          } else if (type === 0x58 && length >= 2) {
            timeSigEvents.push({ tick, numerator: payload[0], denominator: Math.pow(2, payload[1]) });
          } else if (type === 0x59 && length >= 2) {
            if (!keySig) keySig = { sharps: (payload[0] << 24) >> 24, minor: payload[1] === 1 };
          }
        } else if (status === 0xf0 || status === 0xf7) {
          const length = readVar();
          p += length;
        } else {
          const kind = status & 0xf0;
          const channel = status & 0x0f;
          const data1 = bytes[p++];
          let data2 = 0;
          if (kind !== 0xc0 && kind !== 0xd0) data2 = bytes[p++];

          if (kind === 0x90 && data2 > 0) {
            open.set(channel + ":" + data1, { start: tick, velocity: data2, channel, midi: data1 });
          } else if (kind === 0x80 || (kind === 0x90 && data2 === 0)) {
            const key = channel + ":" + data1;
            const on = open.get(key);
            if (on) {
              open.delete(key);
              track.notes.push({ start: on.start, end: tick, midi: data1, channel, velocity: on.velocity });
            }
          } else if (kind === 0xc0) {
            programs.set(channel, data1);
          }
        }
      }

      // Close notes that never received a note-off.
      for (const [, on] of open) {
        track.notes.push({ start: on.start, end: lastTick, midi: on.midi, channel: on.channel, velocity: on.velocity });
      }
      track.programs = programs;
      tracks.push(track);
      pos = end;
    }

    // ------------------------------------------------------------ timing
    const totalTicks = tracks.reduce(
      (max, track) => track.notes.reduce((m, note) => Math.max(m, note.end), max),
      1
    );
    const toBeat = (tick) => tick / division;

    tempoEvents.sort((a, b) => a.tick - b.tick);
    const tempoMap = [];
    for (const event of tempoEvents) {
      const bpm = Math.max(20, Math.min(400, Math.round((60000000 / event.usec) * 10) / 10));
      const beat = toBeat(event.tick);
      const last = tempoMap[tempoMap.length - 1];
      if (!last || beat > last.beat + 0.01) tempoMap.push({ beat, bpm });
      else if (beat <= 0.01) last.bpm = bpm;
    }
    if (!tempoMap.length || tempoMap[0].beat > 0.01) tempoMap.unshift({ beat: 0, bpm: 120 });

    timeSigEvents.sort((a, b) => a.tick - b.tick);
    const timeSigs = [];
    for (const event of timeSigEvents) {
      const beat = toBeat(event.tick);
      const last = timeSigs[timeSigs.length - 1];
      if (!last || beat > last.beat + 0.01) {
        timeSigs.push({ beat, numerator: event.numerator, denominator: event.denominator });
      }
    }

    const totalBeats = Math.max(totBeatNotes(tracks, division), toBeat(totalTicks));

    // Measure spans (shared by every part).
    const spans = [];
    {
      let beat = 0;
      let index = 0;
      let current = { numerator: 4, denominator: 4, beat: 0 };
      while (beat < totalBeats - 1e-6 && spans.length < 20000) {
        while (index < timeSigs.length && timeSigs[index].beat <= beat + 1e-6) {
          current = timeSigs[index];
          index++;
        }
        const full = (current.numerator * 4) / current.denominator;
        const nextChange = index < timeSigs.length ? timeSigs[index].beat : Infinity;
        const length = nextChange > beat && nextChange < beat + full ? nextChange - beat : full;
        spans.push({ number: spans.length + 1, start: beat, beats: length });
        beat += length;
      }
      if (!spans.length) spans.push({ number: 1, start: 0, beats: 4 });
    }

    function measureFor(beat) {
      let lo = 0;
      let hi = spans.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (spans[mid].start <= beat + 1e-6) lo = mid;
        else hi = mid - 1;
      }
      return spans[lo];
    }

    // -------------------------------------------------------------- parts
    const fifths = keySig ? keySig.sharps : 0;
    const mode = keySig && keySig.minor ? "minor" : "major";
    const parts = [];
    const events = [];
    const grouped = new Map();
    for (const track of tracks) {
      for (const note of track.notes) {
        const key = track.index + ":" + note.channel;
        if (!grouped.has(key)) grouped.set(key, { track, channel: note.channel, notes: [] });
        grouped.get(key).notes.push(note);
      }
    }

    const sortedGroups = Array.from(grouped.values()).sort((a, b) =>
      a.track.index - b.track.index || a.channel - b.channel
    );

    sortedGroups.forEach((group, partIndex) => {
      const channel = group.channel;
      const program = group.track.programs.get(channel);
      const gmName = channel === 9 ? "Percussion" : GM_NAMES[program || 0] || "Instrument";
      const trackName = group.track.name || ("Track " + (group.track.index + 1));
      const severalChannels = group.track.notes.some((n) => n.channel !== channel);
      const partName = channel === 9
        ? "Percussion"
        : severalChannels || !group.track.name
          ? (group.track.name ? trackName + " · " + gmName : gmName)
          : trackName;
      const id = "T" + group.track.index + "C" + channel;
      const part = {
        index: partIndex,
        id,
        name: partName,
        instrumentName: gmName,
        voices: [{ id: "1", name: "Voice 1" }],
        events: [],
        measures: spans,
      };

      for (const note of group.notes) {
        const startBeat = toBeat(note.start);
        const durBeats = Math.max(1 / 64, toBeat(note.end - note.start));
        const span = measureFor(startBeat);
        const ev = {
          id: "m" + events.length,
          partIndex,
          partId: id,
          partName,
          voice: "1",
          midi: note.midi,
          pitch: pitchForMidi(note.midi, fifths),
          startBeat,
          durBeats,
          measure: span.number,
          measureStart: span.start,
          type: typeForDuration(durBeats),
          dots: 0,
          staff: "",
          rest: false,
          velocity: note.velocity,
        };
        events.push(ev);
        part.events.push(ev);
      }
      if (part.events.length) parts.push(part);
    });

    if (!events.length) throw new Error("The MIDI file contains no notes.");

    // Reindex parts in case some were dropped.
    parts.forEach((part, i) => {
      part.index = i;
      part.events.forEach((ev) => { ev.partIndex = i; });
    });
    events.sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);

    const pitched = events.map((ev) => ev.midi);
    const minMidi = pitched.reduce((m, v) => Math.min(m, v), 127);
    const maxMidi = pitched.reduce((m, v) => Math.max(m, v), 0);
    const title = fallbackTitle || "Imported MIDI";

    return {
      title,
      composer: "",
      parts,
      events,
      measures: spans.length,
      totalBeats,
      timeSig: timeSigs.length ? timeSigs[0].numerator + "/" + timeSigs[0].denominator : "4/4",
      fifths,
      mode,
      keyPc: SG.keyToPitchClass(fifths, mode),
      keyLabel: SG.keyLabel(fifths, mode),
      tempoMap,
      initialTempo: tempoMap[0].bpm,
      minMidi,
      maxMidi,
      noteCount: events.length,
      voiceCount: parts.length,
      format: "midi",
    };
  }

  function totBeatNotes(tracks, division) {
    let max = 0;
    for (const track of tracks) for (const note of track.notes) max = Math.max(max, note.end / division);
    return max;
  }

  SG.parseMIDI = parseMIDI;
  SG.GM_NAMES = GM_NAMES;
})();
