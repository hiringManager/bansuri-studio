/* Sargam theory helpers: pitch names, Sa anchoring and swara mapping. */
(function () {
  "use strict";
  const SG = (window.SG = window.SG || {});

  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const SARGAM = ["S", "r", "R", "g", "G", "M", "m", "P", "d", "D", "n", "N"];
  const SARGAM_FULL = ["Sa", "komal Re", "Re", "komal Ga", "Ga", "Ma", "tivra Ma",
    "Pa", "komal Dha", "Dha", "komal Ni", "Ni"];

  SG.NOTE_NAMES = NOTE_NAMES;
  SG.FLAT_NAMES = FLAT_NAMES;
  SG.SARGAM_TOKENS = SARGAM;

  SG.midiToName = function (midi) {
    const pc = ((midi % 12) + 12) % 12;
    return NOTE_NAMES[pc] + (Math.floor(midi / 12) - 1);
  };

  /* Spell a pitch with flats or sharps according to the key signature. */
  SG.spellMidi = function (midi, fifths) {
    const pc = ((midi % 12) + 12) % 12;
    const names = (fifths || 0) < 0 ? FLAT_NAMES : NOTE_NAMES;
    return names[pc] + (Math.floor(midi / 12) - 1);
  };

  SG.pitchFromMidi = function (midi, fifths) {
    const name = SG.spellMidi(midi, fifths);
    const match = /^([A-G])([#b]{0,2})(-?\d+)$/.exec(name);
    const accidental = match ? match[2] : "";
    const alter = accidental === "##" ? 2 : accidental === "#" ? 1
      : accidental === "bb" ? -2 : accidental === "b" ? -1 : 0;
    return {
      step: match ? match[1] : "C",
      alter,
      octave: match ? Number(match[3]) : 4,
      midi,
      name,
    };
  };

  SG.midiToFreq = function (midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  };

  /* Pitch class of the tonic implied by a key signature. */
  SG.keyToPitchClass = function (fifths, mode) {
    const major = (((fifths * 7) % 12) + 12) % 12;
    return mode === "minor" ? (major + 9) % 12 : major;
  };

  SG.keyLabel = function (fifths, mode) {
    const majorNames = ["Cb", "Gb", "Db", "Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E", "B", "F#", "C#"];
    const minorNames = ["Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E", "B", "F#", "C#", "G#", "D#", "A#"];
    const idx = Math.max(-7, Math.min(7, fifths || 0)) + 7;
    return mode === "minor" ? minorNames[idx] + " minor" : majorNames[idx] + " major";
  };

  /*
   * Put Sa in the octave nearest middle C. A fixed anchor is predictable
   * across pieces and keeps octave dots readable.
   */
  SG.saMidiFor = function (midis, saPc) {
    return saPc + 12 * Math.round((60 - saPc) / 12);
  };

  SG.toSargam = function (midi, saMidi) {
    const rel = midi - saMidi;
    const octave = Math.floor(rel / 12);
    const pc = ((rel % 12) + 12) % 12;
    return {
      pc,
      octave,
      token: SARGAM[pc],
      full: SARGAM_FULL[pc],
      komal: pc === 1 || pc === 3 || pc === 8 || pc === 10,
      tivra: pc === 6,
      name: SG.midiToName(midi),
    };
  };

  /* Sargam HTML for a pitch, including the octave dot. */
  SG.sargamHTML = function (midi, saMidi, extraClass, nameOverride) {
    const s = SG.toSargam(midi, saMidi);
    const cls = ["sg-note"];
    if (s.komal) cls.push("komal");
    if (s.tivra) cls.push("tivra");
    if (extraClass) cls.push(extraClass);
    const oct = Math.max(-2, Math.min(2, s.octave));
    return `<span class="${cls.join(" ")}" data-oct="${oct}" title="${s.full} (${nameOverride || s.name})">` +
      `<i class="oct"></i>${s.token}</span>`;
  };

  /* ------------------------------------------------------------------ *
   * Diatonic transposition (MuseScore's transposeTpcDiatonicByKey idea):
   * a note is located as a scale degree + alteration in the source key,
   * moved by a number of degrees, and re-spelled in the target key with
   * its alteration kept.
   * ------------------------------------------------------------------ */
  const LETTER_ORDER = "CDEFGAB";
  const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
  const MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10];

  SG.diatonicTranspose = function (midi, pitch, fromFifths, toFifths, mode, extraSteps) {
    const scale = mode === "minor" ? MINOR_STEPS : MAJOR_STEPS;
    const fromPc = SG.keyToPitchClass(fromFifths, mode);
    const toPc = SG.keyToPitchClass(toFifths, mode);
    const fromLetter = LETTER_ORDER.indexOf(SG.keyLabel(fromFifths, mode)[0]);
    const toLetter = LETTER_ORDER.indexOf(SG.keyLabel(toFifths, mode)[0]);
    const spelledLetter = pitch && pitch.step && LETTER_ORDER.includes(pitch.step)
      ? LETTER_ORDER.indexOf(pitch.step)
      : LETTER_ORDER.indexOf(SG.spellMidi(midi, fromFifths)[0]);

    // Shortest interval between the two tonics, used only to keep the octave.
    let chromatic = ((toPc - fromPc) % 12 + 12) % 12;
    if (chromatic > 6) chromatic -= 12;

    // The note's degree inside its key and how far it is altered from it.
    const degree = ((spelledLetter - fromLetter) % 7 + 7) % 7;
    let alteration = ((midi - fromPc - scale[degree]) % 12 + 12) % 12;
    if (alteration > 6) alteration -= 12;
    alteration = Math.max(-2, Math.min(2, alteration));

    /*
     * A key change keeps every note on its scale degree (the key moves, the
     * degree does not). extraSteps additionally walks up or down the scale.
     */
    const steps = extraSteps || 0;
    const scalePos = (d) => {
      const octave = Math.floor(d / 7);
      const dd = ((d % 7) + 7) % 7;
      return octave * 12 + scale[dd];
    };
    const delta = scalePos(degree + steps) - scalePos(degree);
    const newDegree = ((degree + steps) % 7 + 7) % 7;
    const newPc = ((toPc + scale[newDegree] + alteration) % 12 + 12) % 12;
    const naive = midi + chromatic + delta;
    const newMidi = newPc + 12 * Math.round((naive - newPc) / 12);

    const letter = LETTER_ORDER[(toLetter + newDegree) % 7];
    const letterPc = LETTER_PC[letter];
    let accidental = ((newPc - letterPc) % 12 + 12) % 12;
    if (accidental > 6) accidental -= 12;

    return {
      midi: newMidi,
      step: letter,
      alter: accidental,
      octave: Math.round((newMidi - letterPc - accidental) / 12) - 1,
      degree: newDegree,
      steps,
    };
  };

  /* Move a pitch by scale degrees inside its key (keeps alterations). */
  SG.diatonicMidi = function (midi, fifths, mode, steps) {
    if (!steps) return midi;
    return SG.diatonicTranspose(midi, SG.pitchFromMidi(midi, fifths), fifths, fifths, mode, steps).midi;
  };

  /* Convert quarter-note beats to seconds through a tempo map. */  SG.beatToSec = function (tempoMap, beat) {
    if (!tempoMap || !tempoMap.length) return beat * 0.5;
    let sec = 0;
    let lastBeat = tempoMap[0].beat;
    let bpm = tempoMap[0].bpm;
    for (let i = 1; i < tempoMap.length; i++) {
      const t = tempoMap[i];
      if (t.beat >= beat) break;
      sec += (t.beat - lastBeat) * 60 / bpm;
      lastBeat = t.beat;
      bpm = t.bpm;
    }
    return sec + (beat - lastBeat) * 60 / bpm;
  };

  SG.formatTime = function (seconds) {
    if (!isFinite(seconds) || seconds < 0) seconds = 0;
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return m + ":" + String(s).padStart(2, "0");
  };
})();
