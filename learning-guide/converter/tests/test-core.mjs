/*
 * Unit tests for the pure music logic in js/sargam.js.
 * Run with:  node converter/tests/test-core.mjs
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = { window: {} };
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(readFileSync(path.join(ROOT, "js", "sargam.js"), "utf8"), sandbox, { filename: "sargam.js" });
const SG = sandbox.window.SG;

let passed = 0;
const failures = [];

function eq(actual, expected, label) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) passed++;
  else failures.push(`${label}: expected ${e}, got ${a}`);
}

function check(condition, label) {
  if (condition) passed++;
  else failures.push(label);
}

// ---------------------------------------------------------------- key names
eq(SG.keyLabel(0, "major"), "C major", "key C major");
eq(SG.keyLabel(-5, "major"), "Db major", "key Db major");
eq(SG.keyLabel(-2, "major"), "Bb major", "key Bb major");
eq(SG.keyLabel(3, "major"), "A major", "key A major");
eq(SG.keyLabel(0, "minor"), "A minor", "key A minor");
eq(SG.keyLabel(3, "minor"), "F# minor", "key F# minor");
eq(SG.keyLabel(-7, "major"), "Cb major", "key Cb major");
eq(SG.keyLabel(7, "major"), "C# major", "key C# major");

// ------------------------------------------------------------ pitch classes
eq(SG.keyToPitchClass(0, "major"), 0, "tonic C major");
eq(SG.keyToPitchClass(0, "minor"), 9, "tonic A minor");
eq(SG.keyToPitchClass(2, "major"), 2, "tonic D major");
eq(SG.keyToPitchClass(-5, "major"), 1, "tonic Db major");

// -------------------------------------------------------------- note names
eq(SG.midiToName(60), "C4", "midi 60 name");
eq(SG.midiToName(69), "A4", "midi 69 name");
eq(SG.spellMidi(61, -5), "Db4", "spell Db in flat key");
eq(SG.spellMidi(61, 2), "C#4", "spell C# in sharp key");
eq(SG.spellMidi(58, -5), "Bb3", "spell Bb");
eq(SG.spellMidi(58, 0), "A#3", "spell A#");

const parsed = SG.pitchFromMidi(61, -5);
eq({ step: parsed.step, alter: parsed.alter, octave: parsed.octave }, { step: "D", alter: -1, octave: 4 }, "pitchFromMidi Db4");

// --------------------------------------------------------------- Sa anchor
eq(SG.saMidiFor([], 0), 60, "Sa C4");
eq(SG.saMidiFor([], 9), 57, "Sa A3");
eq(SG.saMidiFor([64], 0), 60, "Sa anchor near middle C");
eq(SG.saMidiFor([64], 9), 57, "Sa A3 stays near middle C");

// ----------------------------------------------------------------- sargam
const swara = (midi) => {
  const s = SG.toSargam(midi, 60);
  return [s.token, s.octave];
};
eq(swara(60), ["S", 0], "Sa");
eq(swara(62), ["R", 0], "Re");
eq(swara(63), ["g", 0], "komal Ga");
eq(swara(66), ["m", 0], "tivra Ma");
eq(swara(59), ["N", -1], "Ni below Sa");
eq(swara(72), ["S", 1], "upper Sa");
eq(swara(48), ["S", -1], "lower Sa");
const html = SG.sargamHTML(61, 60, null, "Db4");
check(html.includes('data-oct="0"') && html.includes("Db4") && html.includes(">r<"), "sargamHTML contains token and name");

// ------------------------------------------------------------------ timing
const tempoMap = [{ beat: 0, bpm: 120 }, { beat: 4, bpm: 60 }];
eq(SG.beatToSec(tempoMap, 2), 1, "beatToSec before tempo change");
eq(SG.beatToSec(tempoMap, 6), 4, "beatToSec after tempo change");
eq(SG.beatToSec([], 4), 2, "beatToSec default tempo");
eq(SG.formatTime(65), "1:05", "formatTime 65");
eq(SG.formatTime(0), "0:00", "formatTime 0");
eq(SG.formatTime(-3), "0:00", "formatTime negative");

// ---------------------------------------------------- diatonic transposition
const dt = (midi, step, alter, octave, from, to, extra) => {
  const r = SG.diatonicTranspose(midi, { step, alter, octave }, from, to, "major", extra || 0);
  return [r.midi, r.step, r.alter, r.octave];
};
// Key change: the same scale degree is relabelled in the new key.
eq(dt(71, "B", 0, 4, 0, 2), [73, "C", 1, 5], "B4 in C -> C#5 in D");
eq(dt(70, "B", -1, 4, 0, 2), [72, "C", 0, 5], "Bb4 in C -> C5 in D");
eq(dt(69, "A", 0, 4, 0, 2), [71, "B", 0, 4], "A4 in C -> B4 in D");
eq(dt(62, "D", 0, 4, 2, 0), [60, "C", 0, 4], "D4 in D -> C4 in C");
eq(dt(60, "C", 0, 4, 0, 1), [55, "G", 0, 3], "C4 in C -> G3 in G (shortest)");
// Steps within the key.
eq(dt(60, "C", 0, 4, 0, 0, 1), [62, "D", 0, 4], "step up one degree");
eq(dt(64, "E", 0, 4, 0, 0, 1), [65, "F", 0, 4], "E up one degree stays natural F");
eq(dt(71, "B", 0, 4, 0, 0, 1), [72, "C", 0, 5], "B up one degree wraps to C5");
eq(dt(60, "C", 0, 4, 0, 0, -1), [59, "B", 0, 3], "C down one degree wraps to B3");
eq(dt(60, "C", 0, 4, 0, 0, 7), [72, "C", 0, 5], "up seven degrees is an octave");
eq(dt(64, "E", 0, 4, 2, 2, 2), [67, "G", 0, 4], "D major: E up a third to G");

// ------------------------------------------- diatonic shift, single key
eq(SG.diatonicMidi(60, 0, "major", 1), 62, "diatonicMidi C +1 -> D");
eq(SG.diatonicMidi(64, 0, "major", 1), 65, "diatonicMidi E +1 -> F");
eq(SG.diatonicMidi(71, 0, "major", 1), 72, "diatonicMidi B +1 -> C5");
eq(SG.diatonicMidi(60, 0, "major", -1), 59, "diatonicMidi C -1 -> B3");
eq(SG.diatonicMidi(60, 0, "major", 0), 60, "diatonicMidi no steps is identity");
eq(SG.diatonicMidi(64, 2, "major", 2), 67, "diatonicMidi D major: E +2 -> G");

// ------------------------------------------- invariants over the whole range
let spellFailures = 0;
for (let fifths = -7; fifths <= 7; fifths++) {
  for (let midi = 0; midi <= 127; midi++) {
    if (SG.pitchFromMidi(midi, fifths).midi !== midi) spellFailures++;
  }
}
eq(spellFailures, 0, "pitchFromMidi round-trips every MIDI value in every key");

const roundTripFailures = [];
for (const fifths of [0, 2, -3]) {
  for (const steps of [1, 2, 3, 4, 5, 6]) {
    for (let midi = 45; midi <= 84; midi++) {
      const start = SG.pitchFromMidi(midi, fifths);
      const up = SG.diatonicTranspose(midi, start, fifths, fifths, "major", steps);
      const back = SG.diatonicTranspose(up.midi, up, fifths, fifths, "major", -steps);
      if (back.midi !== midi) roundTripFailures.push([fifths, steps, midi, up.midi, back.midi]);
    }
  }
}
eq(roundTripFailures.slice(0, 5), [], "diatonic transpose up then down is identity");

// -------------------------------------------------------------------- report
if (failures.length) {
  console.error(`${passed} passed, ${failures.length} failed`);
  for (const failure of failures) console.error("  ✗ " + failure);
  process.exit(1);
}
console.log(`${passed} core checks passed`);
