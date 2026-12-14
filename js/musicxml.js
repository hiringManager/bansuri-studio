/* MusicXML -> a flat, app-friendly score model.
 * Handles score-partwise, multiple parts, multiple voices per part,
 * backup/forward, chords, ties and tempo directions.
 */
(function () {
  "use strict";
  const SG = (window.SG = window.SG || {});

  const STEP_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  const direct = (el, selector) => el.querySelector(":scope > " + selector);
  const text = (el, selector) => {
    const child = direct(el, selector);
    return child ? child.textContent.trim() : "";
  };
  const int = (el, selector, fallback) => {
    const value = parseInt(text(el, selector), 10);
    return Number.isFinite(value) ? value : fallback;
  };

  function parseMusicXML(xmlText, fallbackTitle) {
    const doc = new DOMParser().parseFromString(xmlText, "application/xml");
    if (doc.getElementsByTagName("parsererror").length) {
      throw new Error("The file is not valid XML.");
    }
    const root = doc.documentElement;
    if (root.tagName !== "score-partwise") {
      throw new Error("Only score-partwise MusicXML is supported" +
        (root.tagName === "score-timewise" ? " (this is score-timewise)." : "."));
    }

    const workTitle = root.querySelector("work > work-title");
    const movementTitle = direct(root, "movement-title");
    const title = (movementTitle && movementTitle.textContent.trim()) ||
      (workTitle && workTitle.textContent.trim()) || fallbackTitle || "Untitled piece";
    const creator = root.querySelector('identification > creator[type="composer"]') ||
      root.querySelector("identification > creator");
    const composer = creator ? creator.textContent.trim() : "";

    const partMeta = new Map();
    root.querySelectorAll("part-list > score-part").forEach((sp) => {
      partMeta.set(sp.getAttribute("id"), {
        name: text(sp, "part-name") || "Part",
        instrument: text(sp, "score-instrument > instrument-name"),
      });
    });

    const parts = [];
    const events = [];
    const tempoMap = [{ beat: 0, bpm: 100 }];
    let timeSig = "4/4";
    let fifths = 0;
    let mode = "major";
    let modeExplicit = false;
    let measureCount = 0;
    let maxBeat = 0;

    function addTempo(beat, bpm) {
      const last = tempoMap[tempoMap.length - 1];
      if (beat <= 0.001) {
        if (tempoMap.length === 1) tempoMap[0].bpm = bpm;
        return;
      }
      if (beat > last.beat + 0.001) tempoMap.push({ beat, bpm });
    }

    const partElements = Array.from(root.children).filter((el) => el.tagName === "part");
    partElements.forEach((partEl, partIndex) => {
      const id = partEl.getAttribute("id") || "P" + (partIndex + 1);
      const meta = partMeta.get(id) || { name: "Part " + (partIndex + 1), instrument: "" };
      const part = {
        index: partIndex,
        id,
        name: meta.name,
        instrumentName: meta.instrument,
        playbackTranspose: 0,
        voices: [],
        events: [],
        measures: [],
      };

      const measureElements = Array.from(partEl.children).filter((el) => el.tagName === "measure");
      let divisions = 1;
      let measureStart = 0;
      let lastTimeSig = "4/4";
      const openTies = new Map();

      measureElements.forEach((measureEl, measureIndex) => {
        const measureNo = measureIndex + 1;
        let cursor = 0;
        let maxCursor = 0;
        let lastNoteStart = 0;
        let measureTs = lastTimeSig;

        const attributes = Array.from(measureEl.children).find((el) => el.tagName === "attributes");
        if (attributes) {
          const div = direct(attributes, "divisions");
          if (div) divisions = Math.max(1, parseInt(div.textContent, 10) || 1);
          const keyEl = direct(attributes, "key");
          if (keyEl) {
            if (partIndex === 0) {
              const f = direct(keyEl, "fifths");
              if (f) fifths = parseInt(f.textContent, 10) || 0;
              const m = direct(keyEl, "mode");
              if (m) {
                mode = (m.textContent || "major").trim().toLowerCase();
                modeExplicit = true;
              }
            }
          }
          const timeEl = direct(attributes, "time");
          if (timeEl) {
            const beats = direct(timeEl, "beats");
            const beatType = direct(timeEl, "beat-type");
            if (beats && beatType) {
              measureTs = parseInt(beats.textContent, 10) + "/" + parseInt(beatType.textContent, 10);
              if (partIndex === 0) timeSig = measureTs;
            }
          }
          // Written -> sounding pitch for transposing instruments.
          const transposeEl = direct(attributes, "transpose");
          if (transposeEl) {
            const chromatic = parseInt(text(transposeEl, "chromatic"), 10) || 0;
            const octaveChange = parseInt(text(transposeEl, "octave-change"), 10) || 0;
            part.playbackTranspose = chromatic + 12 * octaveChange;
          }
        }
        lastTimeSig = measureTs;
        const [beatsNum, beatDen] = measureTs.split("/").map(Number);
        const nominalBeats = (beatsNum * 4) / (beatDen || 4);

        const children = Array.from(measureEl.children);
        for (const el of children) {
          if (el.tagName === "note") {
            const isChord = !!direct(el, "chord");
            const isRest = !!direct(el, "rest");
            const isGrace = !!direct(el, "grace");
            const durationDiv = int(el, "duration", 0);
            const startBeat = measureStart + (isChord ? lastNoteStart : cursor) / divisions;
            if (!isChord) lastNoteStart = cursor;
            const durBeats = durationDiv / divisions;
            const voice = text(el, "voice") || "1";
            const type = text(el, "type");
            const dots = el.querySelectorAll(":scope > dot").length;
            const staff = text(el, "staff");

            const pitchEl = direct(el, "pitch");
            let midi = null;
            let pitch = null;
            if (pitchEl) {
              const step = text(pitchEl, "step");
              const octave = parseInt(text(pitchEl, "octave"), 10);
              const alter = parseInt(text(pitchEl, "alter"), 10) || 0;
              if (step in STEP_SEMITONES && Number.isFinite(octave)) {
                midi = 12 * (octave + 1) + STEP_SEMITONES[step] + alter;
                const accidental = alter === 2 ? "##" : alter === 1 ? "#"
                  : alter === -1 ? "b" : alter === -2 ? "bb" : "";
                pitch = { step, alter, octave, midi, name: step + accidental + octave };
              }
            }

            const ties = Array.from(el.querySelectorAll(":scope > tie"))
              .map((tie) => tie.getAttribute("type"));
            const tieStart = ties.includes("start");
            const tieStop = ties.includes("stop");

            if (!isRest && pitch && durBeats > 0 && !isGrace) {
              const tieKey = voice + "|" + midi;
              const open = openTies.get(tieKey);
              if (tieStop && open) {
                open.durBeats = Math.max(open.durBeats, startBeat + durBeats - open.startBeat);
                if (!tieStart) openTies.delete(tieKey);
              } else {
                const ev = {
                  id: "n" + events.length,
                  partIndex,
                  partId: id,
                  partName: part.name,
                  voice,
                  midi,
                  pitch,
                  startBeat,
                  durBeats,
                  measure: measureNo,
                  measureStart,
                  type,
                  dots,
                  staff,
                  rest: false,
                };
                events.push(ev);
                part.events.push(ev);
                if (tieStart) openTies.set(tieKey, ev);
              }
            }

            if (!isChord) cursor += durationDiv;
            maxCursor = Math.max(maxCursor, cursor);
          } else if (el.tagName === "backup") {
            cursor -= int(el, "duration", 0);
          } else if (el.tagName === "forward") {
            cursor += int(el, "duration", 0);
            maxCursor = Math.max(maxCursor, cursor);
          } else if (el.tagName === "direction" || el.tagName === "sound") {
            let tempoAttr = el.tagName === "sound" ? el.getAttribute("tempo") : null;
            if (el.tagName === "direction") {
              const sound = el.querySelector("sound");
              if (sound) tempoAttr = sound.getAttribute("tempo");
            }
            if (tempoAttr) {
              const bpm = parseFloat(tempoAttr);
              if (bpm > 20 && bpm < 400) {
                addTempo(measureStart + cursor / divisions, bpm);
              }
            }
          }
        }

        const contentBeats = Math.max(maxCursor, cursor) / divisions;
        /*
         * Measure length comes from the time signature. A first measure that
         * is shorter is a pickup. Overfull voices (extra notes in one part)
         * must not stretch the measure, or that part drifts ahead of the
         * others for the rest of the piece.
         */
        let measureBeats = nominalBeats;
        if (measureNo === 1 && contentBeats > 0 && contentBeats < nominalBeats - 0.001) {
          measureBeats = contentBeats;
        }
        part.measures.push({ number: measureNo, start: measureStart, beats: measureBeats });
        measureStart += measureBeats;
        measureCount = Math.max(measureCount, measureNo);
      });

      maxBeat = Math.max(maxBeat, measureStart);

      const voiceIds = Array.from(new Set(part.events.map((ev) => ev.voice)));
      voiceIds.sort((a, b) => ((parseInt(a, 10) || 0) - (parseInt(b, 10) || 0)) || a.localeCompare(b));
      part.voices = voiceIds.map((voiceId, i) => ({ id: voiceId, name: "Voice " + (i + 1) }));
      if (!part.voices.length) part.voices = [{ id: "1", name: "Voice 1" }];
      parts.push(part);
    });

    // If a score has a pickup measure, some parts may encode it shorter than
    // others (e.g. a rest-filled full measure). Re-align measure 2 onwards so
    // the parts stay together.
    if (parts.length > 1) {
      const firstLengths = parts
        .map((part) => (part.measures[0] ? part.measures[0].beats : 0))
        .filter((beats) => beats > 0.001);
      if (firstLengths.length > 1) {
        const pickup = Math.min(...firstLengths);
        const longest = Math.max(...firstLengths);
        if (pickup < longest - 0.001) {
          for (const part of parts) {
            const first = part.measures[0];
            if (!first) continue;
            const delta = pickup - first.beats;
            if (Math.abs(delta) < 0.001) continue;
            part.measures.forEach((measure, index) => {
              if (index > 0) measure.start += delta;
            });
            for (const ev of part.events) {
              if (ev.measure > 1) {
                ev.startBeat += delta;
                ev.measureStart += delta;
              }
            }
          }
        }
      }
    }

    // Recompute the length after any alignment shifts.
    maxBeat = 0;
    for (const part of parts) {
      for (const ev of part.events) maxBeat = Math.max(maxBeat, ev.startBeat + ev.durBeats);
      const last = part.measures[part.measures.length - 1];
      if (last) maxBeat = Math.max(maxBeat, last.start + last.beats);
    }

    tempoMap.sort((a, b) => a.beat - b.beat);
    const cleanedTempo = [];
    for (const t of tempoMap) {
      const prev = cleanedTempo[cleanedTempo.length - 1];
      if (!prev || t.beat > prev.beat + 0.01) cleanedTempo.push(t);
    }
    if (!cleanedTempo.length) cleanedTempo.push({ beat: 0, bpm: 100 });
    // A tempo marking inside the first measure applies from its start.
    if (cleanedTempo[0].beat > 0.001) cleanedTempo.unshift({ beat: 0, bpm: cleanedTempo[0].bpm });

    const pitched = events.filter((ev) => !ev.rest);
    let minMidi = 127;
    let maxMidi = 0;
    for (const ev of pitched) {
      minMidi = Math.min(minMidi, ev.midi);
      maxMidi = Math.max(maxMidi, ev.midi);
    }
    if (!pitched.length) {
      minMidi = 60;
      maxMidi = 72;
    }

    // With only a key signature (no <mode>), guess the tonal centre from the
    // final note and the emphasis on the relative minor. Conservative: it only
    // flips to minor when the piece ends on it and gives it real weight.
    if (!modeExplicit && pitched.length) {
      const majorPc = SG.keyToPitchClass(fifths, "major");
      const minorPc = (majorPc + 9) % 12;
      const last = pitched.reduce((a, b) => (
        b.startBeat > a.startBeat + 1e-6 ||
        (Math.abs(b.startBeat - a.startBeat) < 1e-6 && b.midi < a.midi)
      ) ? b : a);
      let weightMinor = 0;
      let weightMajor = 0;
      for (const ev of pitched) {
        if (ev.midi % 12 === minorPc) weightMinor += ev.durBeats;
        if (ev.midi % 12 === majorPc) weightMajor += ev.durBeats;
      }
      if (last.midi % 12 === minorPc && weightMinor >= weightMajor * 0.8) mode = "minor";
    }

    return {
      title,
      composer,
      parts,
      events,
      measures: measureCount,
      totalBeats: Math.max(maxBeat, 1),
      timeSig,
      fifths,
      mode,
      keyPc: SG.keyToPitchClass(fifths, mode),
      keyLabel: SG.keyLabel(fifths, mode),
      tempoMap: cleanedTempo,
      initialTempo: cleanedTempo[0].bpm,
      minMidi,
      maxMidi,
      noteCount: pitched.length,
      voiceCount: parts.reduce((total, part) => total + part.voices.length, 0),
    };
  }

  SG.parseMusicXML = parseMusicXML;
})();
