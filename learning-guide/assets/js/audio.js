/* =========================================================
   BansuriAudio — a tiny synthesized bansuri, tanpura and tabla.
   Everything is generated in the browser; no audio files needed.
   Exposes: playPhrase, playTala, playComposition, tanpura, stopAll…
   ========================================================= */
"use strict";

const BansuriAudio = (() => {
  // Uppercase letters are shuddha; lowercase are komal; M^ is tivra Ma.
  const SEMITONES = { S: 0, r: 1, R: 2, g: 3, G: 4, M: 5, m: 5, "M^": 6, P: 7, d: 8, D: 9, n: 10, N: 11 };

  let ctx = null;
  let master, dry, wet, reverb, noiseBuffer;
  let saFreq = 261.63;             // C4
  let volume = 0.8;
  let group = null;               // current one-shot playback
  let drone = null;               // persistent tanpura
  const listeners = new Set();

  /* ---------------- setup ---------------- */

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();

    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);

    dry = ctx.createGain(); dry.gain.value = 0.92; dry.connect(master);

    reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(2.6, 2.4);
    wet = ctx.createGain(); wet.gain.value = 0.24;
    wet.connect(reverb); reverb.connect(master);

    noiseBuffer = makeNoise(2);
    return ctx;
  }

  function resume() {
    init();
    if (ctx.state === "suspended") ctx.resume();
  }

  function makeImpulse(seconds, decay) {
    const rate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * seconds));
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function makeNoise(seconds) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  /* ---------------- note parsing ---------------- */

  function parseNote(token) {
    let t = String(token).trim();
    if (!t) return null;
    let oct = 0;
    while (t[0] === "." || t[0] === ",") { oct--; t = t.slice(1); }
    while (t.endsWith("'")) { oct++; t = t.slice(0, -1); }
    const semi = SEMITONES[t];
    if (semi === undefined) return null;
    return { semi, oct, token: String(token).trim() };
  }

  // Just intonation against Sa: pure fifth (3/2), fourth (4/3), major third (5/4)…
  const JUST_BY_SEMI = {
    0: 1, 1: 16 / 15, 2: 9 / 8, 3: 6 / 5, 4: 5 / 4, 5: 4 / 3,
    6: 45 / 32, 7: 3 / 2, 8: 8 / 5, 9: 5 / 3, 10: 9 / 5, 11: 15 / 8,
  };

  function freqOf(n) {
    return saFreq * Math.pow(2, n.oct) * JUST_BY_SEMI[n.semi];
  }

  function parsePhrase(str) {
    const events = [];
    String(str).trim().split(/\s+/).forEach((raw) => {
      if (!raw || raw === "|") return;
      let tok = raw;
      let slide = false;
      let staccato = false;
      if (tok.startsWith("~")) { slide = true; tok = tok.slice(1); }
      let dur = 1;
      const colon = tok.lastIndexOf(":");
      if (colon >= 0) {
        dur = parseFloat(tok.slice(colon + 1)) || 1;
        tok = tok.slice(0, colon);
      }
      if (tok.endsWith("!")) { staccato = true; tok = tok.replace(/!$/, ""); }
      if (raw.endsWith("!")) staccato = true;
      tok = tok.replace(/[,;]+$/, "");
      const note = parseNote(tok);
      if (!note) {
        if (tok) console.warn("BansuriAudio: unknown note token", JSON.stringify(tok));
        return;
      }
      events.push({ freq: freqOf(note), dur, slide, staccato, token: note.token });
    });
    return events;
  }

  /* ---------------- one-shot group ---------------- */

  function newGroup(label) {
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(dry);
    bus.connect(wet);
    const g = {
      bus, label: label || "",
      sources: [], timers: [],
      startedAt: ctx.currentTime,
      onEnd: null,
      onStop: null,
      stopped: false,
    };
    group = g;
    emit();
    return g;
  }

  function scheduleEnd(g, seconds) {
    const timer = setTimeout(() => {
      if (group === g) {
        group = null;
        emit();
      }
      if (g.onEnd) g.onEnd();
      setTimeout(() => { try { g.bus.disconnect(); } catch (e) { /* noop */ } }, 3000);
    }, Math.max(0, seconds) * 1000 + 350);
    g.timers.push(timer);
  }

  function stopGroup() {
    if (!group) return;
    const g = group;
    group = null;
    g.stopped = true;
    g.timers.forEach(clearTimeout);
    if (ctx) {
      try {
        const now = ctx.currentTime;
        g.bus.gain.cancelScheduledValues(now);
        g.bus.gain.setValueAtTime(g.bus.gain.value, now);
        g.bus.gain.linearRampToValueAtTime(0.0001, now + 0.08);
      } catch (e) { /* noop */ }
      g.sources.forEach((s) => {
        try { s.stop(ctx.currentTime + 0.1); } catch (e) { /* already stopped */ }
      });
      setTimeout(() => { try { g.bus.disconnect(); } catch (e) { /* noop */ } }, 400);
    }
    if (g.onStop) g.onStop();
    emit();
  }

  /* ---------------- bansuri voice ---------------- */

  function fluteNote(g, freq, start, dur, opts = {}) {
    const o = opts || {};
    const end = start + dur;
    const amp = o.amp == null ? 0.5 : o.amp;
    const release = Math.min(0.22, Math.max(0.06, dur * 0.35));
    const attack = Math.min(0.07, Math.max(0.02, dur * 0.25));
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(amp, start + attack);
    if (o.swell) {
      env.gain.exponentialRampToValueAtTime(amp * 0.35, start + dur * 0.35);
      env.gain.exponentialRampToValueAtTime(amp * 1.15, start + dur * 0.72);
    } else {
      env.gain.setValueAtTime(amp, Math.max(start + attack, end - release));
    }
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    env.connect(g.bus);

    // vibrato
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.1;
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0, start);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.006, start + Math.min(0.55, dur * 0.6));
    lfo.connect(lfoGain);
    lfo.start(start);
    lfo.stop(end + 0.05);
    g.sources.push(lfo);

    // harmonic body
    const partials = [[1, 1], [2, 0.16], [3, 0.055], [4, 0.018]];
    partials.forEach(([mult, level]) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      const target = freq * mult;
      if (o.slide) {
        osc.frequency.setValueAtTime(Math.max(20, o.slide * mult), start);
        osc.frequency.exponentialRampToValueAtTime(target, start + Math.min(0.38, dur * 0.75));
      } else {
        osc.frequency.setValueAtTime(target * 0.994, start);
        osc.frequency.exponentialRampToValueAtTime(target, start + 0.055);
      }
      lfoGain.connect(osc.frequency);
      const og = ctx.createGain();
      og.gain.value = level;
      osc.connect(og); og.connect(env);
      osc.start(start); osc.stop(end + 0.06);
      g.sources.push(osc);
    });

    // breath
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = Math.min(6500, Math.max(900, freq * 5));
    bp.Q.value = 0.7;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, start);
    ng.gain.exponentialRampToValueAtTime(amp * 0.22, start + attack + 0.02);
    ng.gain.exponentialRampToValueAtTime(0.0001, end);
    noise.connect(bp); bp.connect(ng); ng.connect(env);
    noise.start(start); noise.stop(end + 0.05);
    g.sources.push(noise);

    // chiff at a fresh (non-slid) attack
    if (!o.slide) {
      const chiff = ctx.createBufferSource();
      chiff.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = 2200;
      const cg = ctx.createGain();
      const chiffDur = Math.min(0.09, Math.max(0.02, dur * 0.5));
      cg.gain.setValueAtTime(amp * 0.12, start);
      cg.gain.exponentialRampToValueAtTime(0.0001, start + chiffDur);
      chiff.connect(hp); hp.connect(cg); cg.connect(g.bus);
      chiff.start(start); chiff.stop(start + chiffDur + 0.01);
      g.sources.push(chiff);
    }
  }

  function softDrone(g, start, end) {
    [saFreq / 2, saFreq * 0.75].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f;
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.value = f * 1.004;
      const gn = ctx.createGain();
      const lvl = i === 0 ? 0.045 : 0.028;
      gn.gain.setValueAtTime(0.0001, start);
      gn.gain.linearRampToValueAtTime(lvl, start + 1);
      gn.gain.setValueAtTime(lvl, Math.max(start + 1, end - 0.8));
      gn.gain.linearRampToValueAtTime(0.0001, end);
      osc.connect(gn); osc2.connect(gn); gn.connect(g.bus);
      osc.start(start); osc.stop(end + 0.1);
      osc2.start(start); osc2.stop(end + 0.1);
      g.sources.push(osc, osc2);
    });
  }

  /* ---------------- public phrase playback ---------------- */

  function playPhrase(str, opts = {}) {
    resume();
    stopGroup();
    const events = parsePhrase(str);
    if (!events.length) return null;
    const tempo = opts.tempo || 0.5;
    const g = newGroup(opts.label || "phrase");
    const start = ctx.currentTime + 0.08;
    let t = start;
    let prev = null;
    events.forEach((ev) => {
      const dur = Math.max(0.06, ev.dur * tempo);
      const playDur = ev.staccato ? dur * 0.55 : dur;
      fluteNote(g, ev.freq, t, playDur, {
        slide: ev.slide && prev ? prev : null,
        amp: opts.amp || 0.5,
        swell: opts.swell,
      });
      prev = ev.freq;
      t += dur;
    });
    if (opts.drone) softDrone(g, start, t + 0.4);
    scheduleEnd(g, t - start + 0.5);
    if (opts.onEnd) g.onEnd = opts.onEnd;
    return g;
  }

  // A longer structured performance: sections of flute over an optional tanpura.
  function playPerformance(sections, opts = {}) {
    resume();
    stopGroup();
    const g = newGroup(opts.label || "performance");
    const start = ctx.currentTime + 0.2;
    const scale = Math.min(1.5, Math.max(0.6, opts.tempoScale || 1));
    const plan = [];
    let t = start;

    (sections || []).forEach((sec) => {
      const reps = Math.max(1, sec.repeat || 1);
      for (let rep = 0; rep < reps; rep++) {
        if (sec.score) {
          const beatDur = 60 / ((sec.bpm || 60) * scale);
          const events = [];
          let last = null;
          sec.score.forEach((cell, m) => {
            const c = String(cell == null ? "-" : cell).trim();
            if (c === "-" || c === "") { if (last) last.len += 1; return; }
            if (c === "·" || c === ".") { last = null; return; }
            const toks = c.split(/\s+/).filter(Boolean);
            toks.forEach((tok, k) => {
              let slide = false;
              let tk = tok;
              if (tk.startsWith("~")) { slide = true; tk = tk.slice(1); }
              const note = parseNote(tk.replace(/!$/, ""));
              if (!note) return;
              const ev = { freq: freqOf(note), start: m + k / toks.length, len: 1 / toks.length, slide };
              events.push(ev);
              last = k === toks.length - 1 ? ev : null;
            });
          });
          events.forEach((ev, i) => {
            const when = t + ev.start * beatDur;
            const dur = ev.len * beatDur * 0.94;
            const slideFrom = ev.slide && i > 0 ? events[i - 1].freq : null;
            plan.push({ time: when, play: (w) => fluteNote(g, ev.freq, w, dur, { slide: slideFrom, amp: sec.amp || 0.45 }) });
          });
          const bols = sec.talaBols || [];
          if (bols.length && opts.withTabla !== false) {
            const accentTala = { khali: sec.khali || [], tali: sec.tali || [] };
            for (let m = 0; m < sec.score.length; m++) {
              const bol = bols[m % bols.length];
              const when = t + m * beatDur;
              const lvl = 0.4 * talaAccent(accentTala, (m % bols.length) + 1);
              plan.push({ time: when, play: (w) => bolToSound(bol, w, g, lvl, beatDur) });
            }
          }
          t += sec.score.length * beatDur + (sec.gap == null ? 0.12 : sec.gap);
          continue;
        }
        const tempo = (sec.tempo || 0.5) / scale;
        let prev = null;
        parsePhrase(sec.phrase).forEach((ev) => {
          const dur = Math.max(0.06, ev.dur * tempo);
          const when = t;
          const slideFrom = ev.slide && prev ? prev : null;
          plan.push({ time: when, play: (w) => fluteNote(g, ev.freq, w, ev.staccato ? dur * 0.55 : dur, { slide: slideFrom, amp: sec.amp || 0.5, swell: sec.swell }) });
          prev = ev.freq;
          t += dur;
        });
        t += sec.gap == null ? 0.22 : sec.gap;
      }
    });

    if (opts.tanpura) {
      const pattern = [saFreq * 0.75, saFreq, saFreq, saFreq / 2];
      let tt = start;
      let i = 0;
      while (tt < t) {
        const f = pattern[i % 4];
        const lvl = i % 4 === 0 ? 0.1 : 0.12;
        const pan = i % 2 ? 0.18 : -0.18;
        plan.push({ time: tt, play: (w) => pluck(f, w, lvl, pan, g.bus) });
        tt += 1.55;
        i++;
      }
    }

    // Schedule in small look-ahead chunks so a long performance never
    // blocks the main thread or schedules notes into the past.
    plan.sort((a, b) => a.time - b.time);
    let idx = 0;
    const scheduleAhead = () => {
      if (g.stopped) return;
      const until = ctx.currentTime + 3;
      while (idx < plan.length && plan[idx].time < until) {
        const item = plan[idx++];
        item.play(Math.max(item.time, ctx.currentTime + 0.01));
      }
      if (idx < plan.length) {
        const timer = setTimeout(scheduleAhead, 500);
        g.timers.push(timer);
      }
    };
    scheduleAhead();

    scheduleEnd(g, t - start + 0.6);
    if (opts.onEnd) g.onEnd = opts.onEnd;
    return g;
  }

  /* ---------------- tabla ---------------- */

  function tablaSound(kind, t, level, g) {
    const lvl = level == null ? 0.5 : level;

    if (kind === "bass" || kind === "dha" || kind === "dhin") {
      // Bayan: low membrane with the characteristic downward bend.
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(138, t);
      osc.frequency.exponentialRampToValueAtTime(57, t + 0.24);
      const og = ctx.createGain();
      const decay = kind === "dhin" ? 0.64 : 0.5;
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(lvl * 1.05, t + 0.006);
      og.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      osc.connect(og); og.connect(g.bus);
      osc.start(t); osc.stop(t + decay + 0.05);
      g.sources.push(osc);

      // a warm second partial for the skin
      const h = ctx.createOscillator();
      h.type = "triangle";
      h.frequency.setValueAtTime(196, t);
      h.frequency.exponentialRampToValueAtTime(104, t + 0.16);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.0001, t);
      hg.gain.exponentialRampToValueAtTime(lvl * 0.17, t + 0.008);
      hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      h.connect(hg); hg.connect(g.bus);
      h.start(t); h.stop(t + 0.25);
      g.sources.push(h);

      // slap of the hand
      const thump = ctx.createBufferSource();
      thump.buffer = noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = 420;
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(lvl * 0.45, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      thump.connect(lp); lp.connect(tg); tg.connect(g.bus);
      thump.start(t); thump.stop(t + 0.09);
      g.sources.push(thump);
    }

    if (kind === "ring" || kind === "dha" || kind === "dhin" || kind === "tin" || kind === "na") {
      // Dayan: inharmonic membrane modes plus a short noise attack.
      const base = kind === "tin" ? 612 : kind === "dhin" ? 442 : 468;
      const decay = kind === "dhin" ? 0.6 : kind === "tin" ? 0.45 : 0.34;
      [[1, 0.3], [1.51, 0.1], [2.74, 0.05]].forEach(([mult, amp], i) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = base * mult * (i ? 1.006 : 1);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.0001, t);
        og.gain.exponentialRampToValueAtTime(lvl * amp, t + 0.004);
        og.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        osc.connect(og); og.connect(g.bus);
        osc.start(t); osc.stop(t + decay + 0.05);
        g.sources.push(osc);
      });
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = base * 1.8; bp.Q.value = 1.1;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(lvl * 0.22, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
      n.connect(bp); bp.connect(ng); ng.connect(g.bus);
      n.start(t); n.stop(t + 0.03);
      g.sources.push(n);
    }

    if (kind === "click" || kind === "ta") {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = 2800;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(lvl * 0.55, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      n.connect(hp); hp.connect(ng); ng.connect(g.bus);
      n.start(t); n.stop(t + 0.05);
      g.sources.push(n);

      const tick = ctx.createOscillator();
      tick.type = "square";
      tick.frequency.value = 1900;
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(lvl * 0.08, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
      tick.connect(tg); tg.connect(g.bus);
      tick.start(t); tick.stop(t + 0.025);
      g.sources.push(tick);
    }
  }

  function bolToSound(bol, t, g, level, beatDur) {
    const b = String(bol).toLowerCase();
    if (!b || b === "-" || b === "·") return;
    const bd = beatDur || 0.66;
    const sub = bd * 0.2;
    if (b.includes("tirakita") || b.includes("terekite") || b.includes("tirkit") || b.includes("tirakiṭa")) {
      [0, sub, sub * 2, sub * 3].forEach((d, i) => tablaSound(i % 2 ? "ta" : "click", t + d, level * 0.6, g));
      return;
    }
    if (b === "dhage" || b === "dhaage") {
      tablaSound("dha", t, level, g);
      tablaSound("click", t + bd * 0.28, level * 0.7, g);
      return;
    }
    if (b === "dha") { tablaSound("dha", t, level, g); return; }
    if (b === "dhin") { tablaSound("dhin", t, level, g); return; }
    if (b === "dhi") { tablaSound("bass", t, level, g); tablaSound("ring", t, level * 0.8, g); return; }
    if (b === "na") { tablaSound("ring", t, level, g); return; }
    if (b === "tin" || b === "ti") { tablaSound("tin", t, level, g); return; }
    if (b === "tu") { tablaSound("ring", t, level * 0.7, g); return; }
    if (b === "ta") { tablaSound("ta", t, level, g); return; }
    if (b === "kat" || b === "ka" || b === "ke") { tablaSound("click", t, level, g); return; }
    if (b === "ge" || b === "ga" || b === "ghe") { tablaSound("bass", t, level * 0.8, g); return; }
    if (b === "din") { tablaSound("bass", t, level, g); tablaSound("ring", t, level * 0.8, g); return; }
    if (b === "dhe") { tablaSound("bass", t, level, g); tablaSound("ring", t, level * 0.5, g); return; }
    if (b === "te") { tablaSound("click", t, level, g); return; }
    if (b === "kit") { tablaSound("click", t, level, g); return; }
    if (b === "tita" || b === "kata") {
      [0, sub].forEach((d) => tablaSound("click", t + d, level * 0.8, g));
      return;
    }
    if (b === "gadi") { tablaSound("bass", t, level * 0.8, g); tablaSound("click", t + bd * 0.24, level * 0.7, g); return; }
    if (b === "gana") { tablaSound("bass", t, level * 0.8, g); tablaSound("ring", t + bd * 0.24, level * 0.7, g); return; }
    tablaSound("click", t, level * 0.6, g);
  }

  // Sam is strongest, khali is light, the other tali beats sit in between.
  function talaAccent(tala, beat) {
    if (beat === 1) return 1;
    if (tala.khali && tala.khali.includes(beat)) return 0.55;
    if (tala.tali && tala.tali.includes(beat)) return 0.85;
    return 0.72;
  }

  /* ---------------- tala ---------------- */

  function playTala(tala, bpm, cycles, onBeat) {
    resume();
    stopGroup();
    const g = newGroup("tala");
    const beats = tala.bols.length;
    const beatDur = 60 / bpm;
    const start = ctx.currentTime + 0.12;
    const n = beats * (cycles || 2);
    for (let i = 0; i < n; i++) {
      bolToSound(tala.bols[i % beats], start + i * beatDur, g, 0.55);
      if (onBeat) {
        const timer = setTimeout(() => onBeat(i % beats, Math.floor(i / beats), i), Math.max(0, (start + i * beatDur - ctx.currentTime) * 1000));
        g.timers.push(timer);
      }
    }
    scheduleEnd(g, n * beatDur + 0.4);
    return g;
  }

  // Endless tala for practice: schedules one cycle at a time until stopped.
  function playTalaLoop(tala, bpm, onBeat) {
    resume();
    stopGroup();
    const g = newGroup("tabla");
    const beats = tala.bols.length;
    const beatDur = 60 / bpm;
    let cycle = 0;
    let nextStart = ctx.currentTime + 0.15;
    const scheduleCycle = () => {
      if (g.stopped) return;
      const start = nextStart;
      for (let i = 0; i < beats; i++) {
        bolToSound(tala.bols[i], start + i * beatDur, g, 0.55);
        if (onBeat) {
          const timer = setTimeout(() => { if (!g.stopped) onBeat(i, cycle, i); },
            Math.max(0, (start + i * beatDur - ctx.currentTime) * 1000));
          g.timers.push(timer);
        }
      }
      nextStart += beats * beatDur;
      cycle++;
      const timer = setTimeout(scheduleCycle, Math.max(0, (nextStart - ctx.currentTime - 0.7) * 1000));
      g.timers.push(timer);
    };
    scheduleCycle();
    return g;
  }

  /* ---------------- composition ---------------- */

  function playComposition(comp, onBeat) {
    resume();
    stopGroup();
    const g = newGroup("composition");
    const tala = comp.tala || { bols: [] };
    const beatDur = 60 / (comp.bpm || 72);
    const start = ctx.currentTime + 0.15;
    const score = comp.score || [];
    const total = score.length;

    // build flute events, handling holds "-" and rests "·"
    const events = [];
    let last = null;
    score.forEach((cell, matra) => {
      const c = String(cell == null ? "-" : cell).trim();
      if (c === "-" || c === "") {
        if (last) last.len += 1;
        return;
      }
      if (c === "·" || c === ".") { last = null; return; }
      const toks = c.split(/\s+/).filter(Boolean);
      const sub = 1 / toks.length;
      toks.forEach((tok, k) => {
        let slide = false;
        let t2 = tok;
        if (t2.startsWith("~")) { slide = true; t2 = t2.slice(1); }
        const note = parseNote(t2.replace(/!$/, ""));
        if (!note) return;
        const ev = { freq: freqOf(note), start: matra + k * sub, len: sub, slide, token: note.token };
        events.push(ev);
        if (k === toks.length - 1) last = ev; else last = null;
      });
    });

    events.forEach((ev) => {
      fluteNote(g, ev.freq, start + ev.start * beatDur, ev.len * beatDur * 0.94, {
        slide: ev.slide ? prevFreq(events, ev) : null,
        amp: 0.42,
      });
    });

    // tabla theka under the composition
    for (let m = 0; m < total; m++) {
      const bol = tala.bols && tala.bols.length ? tala.bols[m % tala.bols.length] : null;
      if (bol && comp.withTabla !== false) bolToSound(bol, start + m * beatDur, g, 0.38);
      if (onBeat) {
        const timer = setTimeout(() => onBeat(m % tala.bols.length, 0, m), Math.max(0, (start + m * beatDur - ctx.currentTime) * 1000));
        g.timers.push(timer);
      }
    }
    scheduleEnd(g, total * beatDur + 0.7);
    return g;
  }

  function prevFreq(events, ev) {
    const i = events.indexOf(ev);
    return i > 0 ? events[i - 1].freq : null;
  }

  /* ---------------- tanpura ---------------- */

  const pluckCache = new Map();
  let tanpuraLevel = 1;
  let tanpuraBrightness = 1;

  function setTanpuraTone(opts = {}) {
    if (opts.volume != null) {
      tanpuraLevel = Math.max(0, Math.min(1, Number(opts.volume)));
      if (drone && drone.bus) drone.bus.gain.value = 0.9 * tanpuraLevel;
    }
    if (opts.brightness != null) tanpuraBrightness = Math.max(0.2, Math.min(2, Number(opts.brightness)));
    return getTanpuraTone();
  }

  function getTanpuraTone() {
    return { volume: tanpuraLevel, brightness: tanpuraBrightness };
  }

  function tanpuraBus() {
    if (!drone) drone = { on: false, timer: null, nextTime: 0, step: 0, bus: null };
    if (!drone.bus) {
      drone.bus = ctx.createGain();
      drone.bus.gain.value = 0.9 * tanpuraLevel;
      drone.bus.connect(dry);
      drone.bus.connect(wet);
    }
    return drone.bus;
  }

  // Karplus–Strong plucked string, rendered once per pitch and cached.
  function pluckBuffer(freq) {
    const key = Math.round(freq * 100);
    if (pluckCache.has(key)) return pluckCache.get(key);
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * 6);
    const buf = ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    const N = Math.max(2, Math.round(rate / freq));
    const ring = new Float32Array(N);
    let excite = 0;
    for (let i = 0; i < N; i++) {
      excite = excite * 0.4 + (Math.random() * 2 - 1) * 0.6;
      ring[i] = excite;
    }
    const damping = 0.999996;
    for (let i = 0; i < len; i++) {
      const idx = i % N;
      const cur = ring[idx];
      const nxt = ring[(idx + 1) % N];
      data[i] = cur;
      ring[idx] = (cur + nxt) * 0.5 * damping;
    }
    const fadeIn = Math.floor(rate * 0.004);
    const fadeOut = Math.floor(rate * 1.2);
    for (let i = 0; i < fadeIn; i++) data[i] *= i / fadeIn;
    for (let i = 0; i < fadeOut; i++) data[len - 1 - i] *= i / fadeOut;
    pluckCache.set(key, buf);
    return buf;
  }

  function pluck(freq, t, level, pan, bus) {
    const target = bus || tanpuraBus();
    const src = ctx.createBufferSource();
    src.buffer = pluckBuffer(freq);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = Math.min(12000, Math.max(800, freq * 16 * tanpuraBrightness));
    lp.Q.value = 0.3;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.02);

    src.connect(lp);
    lp.connect(g);
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan || 0;
      g.connect(p);
      p.connect(target);
    } else {
      g.connect(target);
    }
    src.start(t);

    // a second, slightly detuned string for shimmer
    const src2 = ctx.createBufferSource();
    src2.buffer = src.buffer;
    src2.playbackRate.value = 1.0016;
    const g2 = ctx.createGain();
    g2.gain.value = 0.4;
    src2.connect(g2);
    g2.connect(lp);
    src2.start(t + 0.012);

    // a whisper of jawari buzz
    const buzz = ctx.createOscillator();
    buzz.type = "sawtooth";
    buzz.frequency.value = freq;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = Math.min(3200, freq * 9);
    bp.Q.value = 1.6;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, t);
    bg.gain.exponentialRampToValueAtTime(level * 0.05, t + 0.03);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    buzz.connect(bp); bp.connect(bg); bg.connect(target);
    buzz.start(t); buzz.stop(t + 2.5);
  }

  function droneTick() {
    if (!drone || !drone.on) return;
    const lookahead = 2.5;
    while (drone.nextTime < ctx.currentTime + lookahead) {
      const step = drone.step % 4;
      // Pa (below Sa), Sa, Sa, Sa (octave below)
      const f = step === 0 ? saFreq * 0.75 : step === 3 ? saFreq / 2 : saFreq;
      pluck(f, drone.nextTime, step === 0 ? 0.11 : step === 3 ? 0.13 : 0.12, step === 0 ? -0.22 : step === 3 ? 0.22 : (step === 1 ? -0.1 : 0.1));
      drone.nextTime += 1.55;
      drone.step++;
    }
  }

  function toggleTanpura(force) {
    resume();
    const want = force == null ? !(drone && drone.on) : !!force;
    if (!drone) drone = { on: false, timer: null, nextTime: 0, step: 0, bus: null };
    if (want && !drone.on) {
      drone.on = true;
      drone.nextTime = ctx.currentTime + 0.1;
      drone.step = 0;
      tanpuraBus().gain.cancelScheduledValues(ctx.currentTime);
      tanpuraBus().gain.setValueAtTime(0.9, ctx.currentTime);
      droneTick();
      drone.timer = setInterval(droneTick, 900);
    } else if (!want && drone.on) {
      drone.on = false;
      clearInterval(drone.timer);
      drone.timer = null;
      const bus = tanpuraBus();
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime);
      bus.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      setTimeout(() => {
        if (drone && !drone.on && drone.bus) {
          try { drone.bus.disconnect(); } catch (e) { /* noop */ }
          drone.bus = null;
        }
      }, 1600);
    }
    emit();
    return drone.on;
  }

  function isTanpuraOn() { return !!(drone && drone.on); }

  /* ---------------- misc API ---------------- */

  function setSa(freq) {
    if (freq !== saFreq) {
      saFreq = freq;
      // cached plucked-string buffers are pitch-specific
      pluckCache.clear();
    }
  }
  function getSa() { return saFreq; }
  function setVolume(v) { volume = Math.max(0, Math.min(1, v)); if (master) master.gain.value = volume; }
  function getVolume() { return volume; }
  function isPlaying() { return !!group; }

  function stopAll() {
    stopGroup();
    if (drone && drone.on) toggleTanpura(false);
  }

  function emit() {
    listeners.forEach((fn) => { try { fn({ playing: !!group, tanpura: isTanpuraOn(), label: group ? group.label : "" }); } catch (e) { /* noop */ } });
  }

  function subscribe(fn) {
    listeners.add(fn);
    fn({ playing: !!group, tanpura: isTanpuraOn(), label: group ? group.label : "" });
    return () => listeners.delete(fn);
  }

  // YIN-style pitch detection for the tuner.
  function detectPitch(buf, sampleRate) {
    const SIZE = buf.length;
    let rms = 0;
    for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / SIZE);
    if (rms < 0.008) return -1;

    const minLag = Math.max(2, Math.floor(sampleRate / 2000));
    const maxLag = Math.min(SIZE - 1, Math.floor(sampleRate / 55));
    const diff = new Float32Array(maxLag + 1);
    for (let lag = minLag; lag <= maxLag; lag++) {
      let sum = 0;
      for (let i = 0; i < SIZE - lag; i++) {
        const d = buf[i] - buf[i + lag];
        sum += d * d;
      }
      diff[lag] = sum;
    }

    // cumulative mean normalised difference
    const cmnd = new Float32Array(maxLag + 1);
    let running = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      running += diff[lag];
      cmnd[lag] = (diff[lag] * (lag - minLag + 1)) / (running || 1);
    }

    let tau = -1;
    for (let lag = minLag + 1; lag < maxLag; lag++) {
      if (cmnd[lag] < 0.2 && cmnd[lag] <= cmnd[lag - 1] && cmnd[lag] <= cmnd[lag + 1]) { tau = lag; break; }
    }
    if (tau < 0) {
      let best = Infinity;
      for (let lag = minLag + 1; lag < maxLag; lag++) {
        if (cmnd[lag] < best) { best = cmnd[lag]; tau = lag; }
      }
      if (best > 0.35) return -1;
    }
    if (tau < 0) return -1;

    // parabolic interpolation around the local minimum
    const x1 = cmnd[tau - 1] || 0;
    const x2 = cmnd[tau];
    const x3 = cmnd[tau + 1] || 0;
    const a = (x1 + x3 - 2 * x2) / 2;
    const b = (x3 - x1) / 2;
    const shift = a ? Math.max(-1, Math.min(1, -b / (2 * a))) : 0;
    const freq = sampleRate / (tau + shift);
    return freq >= 55 && freq <= 2200 ? freq : -1;
  }

  // Resume the context on any user gesture, once.
  if (typeof document !== "undefined") {
    const unlock = () => { resume(); document.removeEventListener("pointerdown", unlock); };
    document.addEventListener("pointerdown", unlock, { once: true });
  }

  return {
    init, resume,
    playPhrase, playTala, playTalaLoop, playComposition, playPerformance,
    stopAll, stopGroup,
    toggleTanpura, isTanpuraOn,
    setTanpuraTone, getTanpuraTone,
    setSa, getSa, setVolume, getVolume,
    isPlaying, subscribe,
    parsePhrase, // exported for debugging
    detectPitch,
    _ctx: () => ctx,
  };
})();
