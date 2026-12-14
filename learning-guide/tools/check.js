#!/usr/bin/env node
/* Bansuri Sadhana content checker.
   Usage: node tools/check.js
   Verifies data integrity, musical notation, and local links. */

"use strict";

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.join(__dirname, "..");
let problems = 0;
const fail = (msg) => { console.log("  ✗ " + msg); problems++; };

/* ---------------- JavaScript syntax ---------------- */

for (const rel of ["assets/js/audio.js", "assets/js/data.js", "assets/js/ui.js", "tools/check.js"]) {
  try {
    execFileSync(process.execPath, ["--check", path.join(root, rel)], { stdio: "pipe" });
  } catch (e) {
    fail(`${rel}: syntax error`);
  }
}

/* ---------------- load the data ---------------- */

const src = fs.readFileSync(path.join(root, "assets/js/data.js"), "utf8");
const { RAGAS, TECHNIQUES, ALANKARS, COMPOSITIONS, TALAS, FINGERINGS, SWARAS, THAATS, GLOSSARY, RAGA_PERFORMANCES } =
  new Function(src + "; return {RAGAS, TECHNIQUES, ALANKARS, COMPOSITIONS, TALAS, FINGERINGS, SWARAS, THAATS, GLOSSARY, RAGA_PERFORMANCES};")();

const SEMI = { S: 0, r: 1, R: 2, g: 3, G: 4, M: 5, "M^": 6, P: 7, d: 8, D: 9, n: 10, N: 11 };

function tokens(phrase) {
  return String(phrase).trim().split(/\s+/).filter((t) => t && t !== "|").map((raw) => {
    let t = raw;
    if (t.startsWith("~")) t = t.slice(1);
    const c = t.lastIndexOf(":");
    if (c >= 0) t = t.slice(0, c);
    return t.replace(/!$/, "");
  });
}

function pitchClass(tok) {
  let t = tok;
  while (t.startsWith(".") || t.startsWith(",")) t = t.slice(1);
  while (t.endsWith("'")) t = t.slice(0, -1);
  return SEMI[t];
}

/* ---------------- data checks ---------------- */

for (const [arr, key, name] of [[RAGAS, "id", "raga"], [TECHNIQUES, "id", "technique"], [TALAS, "id", "tala"], [COMPOSITIONS, "id", "composition"]]) {
  const seen = new Set();
  for (const item of arr) {
    if (seen.has(item[key])) fail(`duplicate ${name} id: ${item[key]}`);
    seen.add(item[key]);
  }
}

for (const r of RAGAS) {
  for (const k of ["id", "name", "dev", "thaat", "level", "time", "mood", "aroha", "avaroha", "pakad", "vadi", "samvadi", "about", "tip", "alap"]) {
    if (!r[k]) fail(`raga ${r.id}: missing ${k}`);
  }
  const allowed = new Set([...tokens(r.aroha), ...tokens(r.avaroha)].map(pitchClass));
  for (const t of tokens(r.alap)) {
    if (!allowed.has(pitchClass(t))) fail(`raga ${r.id}: alap uses ${t} outside aroha/avaroha`);
  }
  for (const v of [r.vadi, r.samvadi]) {
    if (!allowed.has(pitchClass(v))) fail(`raga ${r.id}: vadi/samvadi ${v} not in scale`);
  }
}

for (const t of TECHNIQUES) {
  for (const k of ["id", "name", "dev", "translation", "category", "level", "summary", "how", "used", "mistake", "demos"]) {
    if (!t[k]) fail(`technique ${t.id}: missing ${k}`);
  }
  for (const d of t.demos) {
    for (const tok of tokens(d.phrase)) {
      if (pitchClass(tok) === undefined) fail(`technique ${t.id}: bad token "${tok}"`);
    }
  }
}

for (const a of ALANKARS) {
  for (const tok of tokens(a.phrase)) {
    if (pitchClass(tok) === undefined) fail(`alankar ${a.name}: bad token "${tok}"`);
  }
}

for (const t of TALAS) {
  if (t.vibhags.reduce((a, b) => a + b, 0) !== t.beats) fail(`tala ${t.id}: vibhags do not sum to ${t.beats}`);
  if (t.bols.length !== t.beats) fail(`tala ${t.id}: ${t.bols.length} bols for ${t.beats} beats`);
}

for (const c of COMPOSITIONS) {
  const tala = TALAS.find((t) => t.id === c.talaId);
  if (!tala) { fail(`composition ${c.id}: unknown tala ${c.talaId}`); continue; }
  const len = c.lines.reduce((a, l) => a + l.score.length, 0);
  if (len % tala.beats !== 0) fail(`composition ${c.id}: ${len} matras is not a multiple of ${tala.beats}`);
  for (const line of c.lines) {
    if (line.score.length % tala.beats !== 0) fail(`composition ${c.id} "${line.label}": ${line.score.length} matras`);
    for (const cell of line.score) {
      if (cell === "-" || cell === "·") continue;
      for (const tok of cell.split(/\s+/)) {
        if (pitchClass(tok.replace(/!$/, "")) === undefined) fail(`composition ${c.id}: bad token "${tok}"`);
      }
    }
  }
}

for (const perf of RAGA_PERFORMANCES) {
  if (!perf.title || !Array.isArray(perf.sections) || !perf.sections.length) fail(`performance ${perf.title || "?"}: incomplete`);
  for (const sec of perf.sections) {
    if (sec.score) {
      for (const cell of sec.score) {
        if (cell === "-" || cell === "·") continue;
        for (const tok of String(cell).split(/\s+/)) {
          const clean = tok.replace(/^~/, "").replace(/!$/, "");
          if (pitchClass(clean) === undefined) fail(`performance ${perf.title} "${sec.name}": bad token "${tok}"`);
        }
      }
      if (!sec.talaBols || !sec.talaBols.length) fail(`performance ${perf.title} "${sec.name}": missing talaBols`);
    } else {
      for (const tok of tokens(sec.phrase)) {
        if (pitchClass(tok) === undefined) fail(`performance ${perf.title} "${sec.name}": bad token "${tok}"`);
      }
    }
  }
}

for (const f of FINGERINGS) {
  if (f.holes.length !== 6) fail(`fingering ${f.name}: expected 6 holes`);
  for (const h of f.holes) if (![0, 0.5, 1].includes(h)) fail(`fingering ${f.name}: bad hole value ${h}`);
}

if (new Set(SWARAS.map((s) => s.token)).size !== 12) fail("swaras: expected 12 unique tokens");
for (const t of THAATS) if (tokens(t.notes).length !== 7) fail(`thaat ${t.name}: expected 7 notes`);
if (GLOSSARY.length < 40) fail("glossary: expected at least 40 terms");

/* ---------------- HTML checks ---------------- */

const htmlFiles = fs.readdirSync(root).filter((f) => f.endsWith(".html"));
const anchors = {};
for (const f of htmlFiles) {
  const s = fs.readFileSync(path.join(root, f), "utf8");
  if (s.includes("\uFFFD")) fail(`${f}: invalid UTF-8 replacement character`);
  anchors[f] = new Set([...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const ids = [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  if (dup.length) fail(`${f}: duplicate id(s) ${dup.join(", ")}`);
}

for (const f of htmlFiles) {
  const s = fs.readFileSync(path.join(root, f), "utf8");
  for (const m of s.matchAll(/href="([^"]+)"/g)) {
    const href = m[1];
    if (href.startsWith("#")) {
      if (href.length > 1 && !anchors[f].has(href.slice(1))) fail(`${f}: missing anchor ${href}`);
      continue;
    }
    if (/^(https?:|mailto:)/.test(href)) continue;
    const [file, anchor] = href.split("#");
    if (!fs.existsSync(path.join(root, file))) { fail(`${f}: missing file ${href}`); continue; }
    if (anchor && anchors[file] && !anchors[file].has(anchor)) fail(`${f}: missing anchor ${href}`);
  }
  for (const m of s.matchAll(/src="([^"]+)"/g)) {
    if (!/^https?:/.test(m[1]) && !fs.existsSync(path.join(root, m[1]))) fail(`${f}: missing src ${m[1]}`);
  }
}

/* ---------------- summary ---------------- */

console.log(`Ragas: ${RAGAS.length} (beginner ${RAGAS.filter((r) => r.level === "beginner").length}, intermediate ${RAGAS.filter((r) => r.level === "intermediate").length}, advanced ${RAGAS.filter((r) => r.level === "advanced").length})`);
console.log(`Techniques: ${TECHNIQUES.length} · Talas: ${TALAS.length} · Compositions: ${COMPOSITIONS.length} · Performances: ${RAGA_PERFORMANCES.length} · Alankars: ${ALANKARS.length} · Glossary: ${GLOSSARY.length}`);
console.log(`Pages: ${htmlFiles.length}`);
if (problems) {
  console.log(`\n${problems} problem(s) found.`);
  process.exit(1);
}
console.log("\nAll checks passed.");
