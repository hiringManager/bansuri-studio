/* =========================================================
   Bansuri Sadhana — shared UI & interactive course components
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* =====================================================
     Saved state (localStorage)
     ===================================================== */

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
    },
  };

  /* =====================================================
     Master tempo
     ===================================================== */

  let globalBpm = 80;
  const bpmClamp = (v) => Math.max(30, Math.min(240, Math.round(Number(v) || 80)));

  // Scales a phrase's own tempo by the master tempo (80 BPM = the designed speed).
  function masterTempo(base) {
    return (base || 0.5) * 80 / globalBpm;
  }

  function setGlobalBpm(v, source) {
    globalBpm = bpmClamp(v);
    $$("[data-bpm-control]").forEach((el) => {
      if (el !== source) el.value = String(globalBpm);
    });
    $$("[data-bpm-output]").forEach((el) => { el.textContent = String(globalBpm); });
    store.set("bansuri.bpm", globalBpm);
    return globalBpm;
  }

  function initBpm() {
    const saved = Number(store.get("bansuri.bpm", 80));
    setGlobalBpm(Number.isFinite(saved) ? saved : 80);
    document.addEventListener("input", (e) => {
      const el = e.target.closest("[data-bpm-control]");
      if (el) setGlobalBpm(el.value, el);
    });
    document.addEventListener("change", (e) => {
      const el = e.target.closest("[data-bpm-control]");
      if (!el) return;
      setGlobalBpm(el.value, el);
      el.value = String(globalBpm);
    });
  }

  const COURSE_MODULES = [
    { id: "instrument", title: "The Instrument", href: "instrument.html" },
    { id: "first-notes", title: "First Notes", href: "first-notes.html" },
    { id: "sargam", title: "Sargam & Scales", href: "sargam.html" },
    { id: "techniques", title: "Techniques", href: "techniques.html" },
    { id: "ragas", title: "Ragas", href: "ragas.html" },
    { id: "taal", title: "Rhythm & Tala", href: "taal.html" },
    { id: "practice", title: "Practice & Riyaz", href: "practice.html" },
    { id: "repertoire", title: "Repertoire", href: "repertoire.html" },
    { id: "advanced", title: "Advanced Study", href: "advanced.html" },
    { id: "reference", title: "Reference", href: "reference.html" },
  ];

  function getProgress() {
    const arr = store.get("bansuri.progress", []);
    return Array.isArray(arr) ? arr.filter((id) => COURSE_MODULES.some((m) => m.id === id)) : [];
  }

  function setProgress(ids) {
    store.set("bansuri.progress", ids);
    refreshProgressUI();
  }

  function toggleComplete(id) {
    const done = getProgress();
    const i = done.indexOf(id);
    if (i >= 0) done.splice(i, 1); else done.push(id);
    setProgress(done);
  }

  function nextModule() {
    const done = getProgress();
    return COURSE_MODULES.find((m) => !done.includes(m.id)) || COURSE_MODULES[0];
  }

  function refreshProgressUI() {
    const done = getProgress();
    const frac = done.length / COURSE_MODULES.length;
    const C = 2 * Math.PI * 15;
    $$(".progress-pill").forEach((pill) => {
      const fill = pill.querySelector(".ring-fill");
      if (fill) {
        fill.style.strokeDasharray = String(C);
        fill.style.strokeDashoffset = String(C * (1 - frac));
      }
      const txt = pill.querySelector(".progress-text");
      if (txt) txt.textContent = `${done.length}/${COURSE_MODULES.length}`;
    });
    const page = document.body.dataset.page;
    $$("[data-module-complete]").forEach((btn) => {
      const on = done.includes(page);
      btn.classList.toggle("done", on);
      btn.innerHTML = on ? "✓ Module complete · click to undo" : "Mark this module complete";
    });
    renderDashboard();
  }

  function renderDashboard() {
    const mount = document.getElementById("progressDashboard");
    if (!mount) return;
    const done = getProgress();
    const pct = Math.round((done.length / COURSE_MODULES.length) * 100);
    const next = nextModule();
    const allDone = done.length === COURSE_MODULES.length;
    mount.innerHTML = `
      <div class="card progress-dashboard">
        <div class="progress-head">
          <div>
            <span class="module-num">Your progress</span>
            <h3 style="margin:6px 0 2px">${done.length} of ${COURSE_MODULES.length} modules complete</h3>
            <p class="small muted" style="margin:0">Saved in this browser. Mark a module complete at the bottom of its page.</p>
          </div>
          <div class="progress-big">${pct}<span>%</span></div>
        </div>
        <div class="progress-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
        <div class="progress-list">
          ${COURSE_MODULES.map((m, i) => `
            <a class="progress-item ${done.includes(m.id) ? "done" : ""}" href="${m.href}">
              <span class="pi-check">${done.includes(m.id) ? "✓" : String(i + 1).padStart(2, "0")}</span>
              <span class="pi-title">${esc(m.title)}</span>
              <span class="pi-state">${done.includes(m.id) ? "Complete" : "Not yet"}</span>
            </a>`).join("")}
        </div>
        <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn btn-sm btn-green" href="${next.href}">${allDone ? "Review from the start" : "Continue with " + esc(next.title)} →</a>
          <button type="button" class="btn btn-sm btn-ghost" data-progress-reset>Reset progress</button>
        </div>
      </div>`;
    const reset = mount.querySelector("[data-progress-reset]");
    if (reset) reset.addEventListener("click", () => setProgress([]));
  }

  function initProgress() {
    const settings = document.getElementById("settingsMenu");
    if (settings && !document.querySelector(".progress-pill")) {
      const pill = document.createElement("a");
      pill.className = "progress-pill";
      pill.href = "index.html#progress";
      pill.setAttribute("aria-label", "Course progress");
      pill.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true">
          <circle class="ring-bg" cx="18" cy="18" r="15"></circle>
          <circle class="ring-fill" cx="18" cy="18" r="15"></circle>
        </svg><span class="progress-text">0/10</span>`;
      settings.parentNode.insertBefore(pill, settings);
    }
    refreshProgressUI();
  }

  function initModuleTools() {
    const page = document.body.dataset.page;
    if (!page || page === "home") return;
    const nextNav = document.querySelector(".next-nav");
    if (!nextNav || document.querySelector(".module-tools")) return;
    const tools = document.createElement("div");
    tools.className = "module-tools";
    tools.innerHTML = `<button type="button" class="btn btn-sm btn-ghost" data-module-complete></button>
      <button type="button" class="btn btn-sm btn-ghost" data-print-module>Print this module</button>`;
    nextNav.parentNode.insertBefore(tools, nextNav);
    tools.querySelector("[data-module-complete]").addEventListener("click", () => toggleComplete(page));
    tools.querySelector("[data-print-module]").addEventListener("click", () => window.print());
    refreshProgressUI();
  }

  /* =====================================================
     Global loop
     ===================================================== */

  let loopEnabled = false;
  let lastReplay = null;
  let loopToken = 0;

  function setReplay(fn) { lastReplay = fn; }
  function cancelLoopReplay() { loopToken++; }

  function replayIfLooping() {
    if (!loopEnabled || !lastReplay) return false;
    const token = ++loopToken;
    const fn = lastReplay;
    setTimeout(() => { if (loopEnabled && token === loopToken) fn(); }, 220);
    return true;
  }

  /* =====================================================
     Swara notation
     ===================================================== */

  const KOMAL = new Set(["r", "g", "d", "n"]);

  function parseSwara(raw) {
    if (raw == null) return null;
    let t = String(raw).trim();
    if (!t) return null;
    if (t === "|") return { bar: true };
    let slide = false;
    if (t.startsWith("~")) { slide = true; t = t.slice(1); }
    let dur = null;
    const colon = t.lastIndexOf(":");
    if (colon >= 0) { dur = parseFloat(t.slice(colon + 1)) || null; t = t.slice(0, colon); }
    let staccato = false;
    if (t.endsWith("!")) { staccato = true; t = t.slice(0, -1); }
    const m = t.match(/^([.,]*)([A-Za-z])(\^?)([']*)$/);
    if (!m) return null;
    return {
      base: m[2],
      tivra: m[3] === "^",
      komal: KOMAL.has(m[2]),
      octave: m[4].length - m[1].length,
      slide, dur, staccato, raw,
    };
  }

  function renderSwara(raw) {
    let t = String(raw);
    let trail = "";
    if (/[,;]$/.test(t)) { trail = t.slice(-1); t = t.slice(0, -1); }
    const p = parseSwara(t);
    if (!p) return esc(raw);
    if (p.bar) return '<span class="bar">|</span>';
    const cls = ["sw"];
    if (p.komal) cls.push("komal");
    if (p.tivra) cls.push("tivra");
    if (p.octave > 0) cls.push("high");
    if (p.octave < 0) cls.push("low");
    if (p.slide) cls.push("slide");
    const octAttr = p.octave !== 0 ? ` data-oct="${Math.min(2, Math.abs(p.octave))}"` : "";
    const title = ((p.komal ? "komal " : p.tivra ? "tivra " : "") + p.base +
      (p.octave > 0 ? " · upper octave" : p.octave < 0 ? " · lower octave" : "")) + " · click to hear";
    return `<span class="${cls.join(" ")}"${octAttr} data-sw="${esc(t)}" title="${esc(title)}">${esc(p.base)}</span>${trail ? `<span class="sep">${trail}</span>` : ""}`;
  }

  function renderNotation(str, opts = {}) {
    const toks = String(str == null ? "" : str).trim().split(/\s+/).filter(Boolean);
    return `<div class="notation${opts.compact ? " compact" : ""}">${toks.map(renderSwara).join(" ")}</div>`;
  }

  function plainNotation(str) {
    return String(str == null ? "" : str).trim();
  }

  /* =====================================================
     Demo registry & playback
     ===================================================== */

  const DEMOS = new Map();
  let activeBtn = null;

  function registerDemo(id, demo) { DEMOS.set(id, demo); return id; }

  function iconPlayButton(id, label) {
    return `<button type="button" class="play-btn sm" data-demo="${id}" aria-label="${esc(label || "Play demo")}"><span class="sr-only">Play</span></button>`;
  }

  function listenButton(id, label, variant) {
    return `<button type="button" class="listen-btn${variant ? " " + variant : ""}" data-demo="${id}"><span class="lb-icon" aria-hidden="true"></span><span>${esc(label)}</span></button>`;
  }

  function setActiveBtn(btn) {
    if (activeBtn && activeBtn !== btn) activeBtn.classList.remove("is-playing");
    activeBtn = btn || null;
    if (activeBtn) activeBtn.classList.add("is-playing");
  }

  function clearAllPlaying() {
    cancelLoopReplay();
    $$(".is-playing").forEach((el) => el.classList.remove("is-playing"));
    $$(".matra.active, .score-matra.active").forEach((el) => el.classList.remove("active"));
    activeBtn = null;
  }

  // Any playback started outside a demo button must still clear the
  // "playing" state of the demo that was running before it.
  function playDirect(phrase, opts) {
    clearAllPlaying();
    BansuriAudio.playPhrase(phrase, opts);
  }

  document.addEventListener("click", (e) => {
    const demoBtn = e.target.closest("[data-demo]");
    if (demoBtn) {
      const demo = DEMOS.get(demoBtn.dataset.demo);
      if (!demo) return;
      if (demoBtn.classList.contains("is-playing")) {
        BansuriAudio.stopGroup();
        clearAllPlaying();
        return;
      }
      clearAllPlaying();
      setActiveBtn(demoBtn);
      setReplay(() => demoBtn.click());
      const clear = () => {
        demoBtn.classList.remove("is-playing");
        if (activeBtn === demoBtn) activeBtn = null;
        replayIfLooping();
      };
      if (demo.sections) {
        const g = BansuriAudio.playPerformance(demo.sections, {
          tanpura: demo.tanpura !== false,
          label: demo.label || "performance",
          tempoScale: globalBpm / 80,
          withTabla: demo.withTabla !== false,
        });
        if (g) g.onEnd = clear;
      } else {
        BansuriAudio.playPhrase(demo.phrase, {
          tempo: masterTempo(demo.tempo || 0.5),
          drone: !!demo.drone && !BansuriAudio.isTanpuraOn(),
          swell: !!demo.swell,
          label: demo.label || "demo",
          onEnd: clear,
        });
      }
      return;
    }

    const phraseBtn = e.target.closest("[data-phrase]");
    if (phraseBtn) {
      if (phraseBtn.classList.contains("is-playing")) {
        BansuriAudio.stopGroup();
        clearAllPlaying();
        return;
      }
      clearAllPlaying();
      setActiveBtn(phraseBtn);
      setReplay(() => phraseBtn.click());
      BansuriAudio.playPhrase(phraseBtn.dataset.phrase, {
        tempo: masterTempo(Number(phraseBtn.dataset.tempo) || 0.4),
        drone: phraseBtn.dataset.drone === "true" && !BansuriAudio.isTanpuraOn(),
        label: phraseBtn.dataset.label || "demo",
        onEnd: () => {
          phraseBtn.classList.remove("is-playing");
          if (activeBtn === phraseBtn) activeBtn = null;
          replayIfLooping();
        },
      });
      return;
    }

    const noteBtn = e.target.closest("[data-note]");
    if (noteBtn) {
      clearAllPlaying();
      BansuriAudio.playPhrase(noteBtn.dataset.note + ":1.5", { tempo: masterTempo(0.5), label: "single note" });
      return;
    }

    const swBtn = e.target.closest(".notation .sw[data-sw]");
    if (swBtn) {
      playDirect(swBtn.dataset.sw + ":1.2", { tempo: masterTempo(0.5), label: "note" });
      return;
    }

    const talaBtn = e.target.closest("[data-tala]");
    if (talaBtn) { playTalaFromButton(talaBtn); return; }

    const compBtn = e.target.closest("[data-comp]");
    if (compBtn) { playCompositionFromButton(compBtn); return; }

    const tanpuraBtn = e.target.closest("[data-tanpura]");
    if (tanpuraBtn) {
      const on = BansuriAudio.toggleTanpura();
      tanpuraBtn.classList.toggle("on", on);
      tanpuraBtn.setAttribute("aria-pressed", on ? "true" : "false");
      return;
    }
  });

  function playTalaFromButton(btn) {
    if (btn.classList.contains("is-playing")) {
      BansuriAudio.stopGroup();
      clearAllPlaying();
      return;
    }
    clearAllPlaying();
    const card = btn.closest("[data-tala-card]");
    const tala = TALAS.find((t) => t.id === btn.dataset.tala);
    if (!tala) return;
    if (btn.dataset.bpm) setGlobalBpm(btn.dataset.bpm);
    const cycles = Number(btn.dataset.cycles) || 2;
    const cells = card ? $$(".matra", card) : [];
    btn.classList.add("is-playing");
    const onBeat = (beat) => {
      cells.forEach((c) => c.classList.toggle("active", Number(c.dataset.matra) === beat + 1));
    };
    const loop = btn.dataset.loop === "true";
    if (!loop) setReplay(() => btn.click());
    const g = loop
      ? BansuriAudio.playTalaLoop(tala, globalBpm, onBeat)
      : BansuriAudio.playTala(tala, globalBpm, cycles, onBeat);
    if (g && !loop) {
      g.onEnd = () => {
        btn.classList.remove("is-playing");
        cells.forEach((c) => c.classList.remove("active"));
        replayIfLooping();
      };
    }
  }

  function playCompositionFromButton(btn) {
    if (btn.classList.contains("is-playing")) {
      BansuriAudio.stopGroup();
      clearAllPlaying();
      return;
    }
    clearAllPlaying();
    const card = btn.closest("[data-comp-card]");
    const comp = COMPOSITIONS.find((c) => c.id === btn.dataset.comp);
    if (!comp) return;
    const tala = TALAS.find((t) => t.id === comp.talaId);
    const score = comp.lines.flatMap((l) => l.score);
    const cells = card ? $$(".score-matra", card) : [];
    btn.classList.add("is-playing");
    const withTabla = btn.dataset.tabla !== "false";
    setReplay(() => btn.click());
    const g = BansuriAudio.playComposition({ score, tala, bpm: globalBpm, withTabla }, (beat, cycle, idx) => {
      cells.forEach((c) => c.classList.toggle("active", Number(c.dataset.matra) === idx));
    });
    if (g) {
      g.onEnd = () => {
        btn.classList.remove("is-playing");
        cells.forEach((c) => c.classList.remove("active"));
        replayIfLooping();
      };
    }
  }

  /* =====================================================
     Audio dock
     ===================================================== */

  function initDock() {
    const dock = document.createElement("div");
    dock.className = "audio-dock";
    dock.id = "audioDock";
    dock.innerHTML = `
      <div class="wrap dock-inner">
        <div class="dock-status">
          <span class="dock-dot" aria-hidden="true"></span>
          <span class="dock-label" id="dockLabel">Audio ready · tap any ▶ to listen</span>
        </div>
        <div class="dock-controls">
          <label class="dock-bpm" title="Master tempo (30–240 BPM)">BPM
            <input type="number" min="30" max="240" step="1" value="80" data-bpm-control aria-label="Master tempo in BPM">
          </label>
          <button type="button" class="dock-btn" id="loopBtn" aria-pressed="false" title="Repeat the current playback">⟳ Loop</button>
          <button type="button" class="dock-btn" id="tanpuraBtn" aria-pressed="false" title="Tanpura drone in Sa">
            <span class="dot" aria-hidden="true"></span> Tanpura
          </button>
          <button type="button" class="dock-btn dock-stop" id="stopBtn" title="Stop the current demo (Esc)">■ Stop</button>
          <div class="dock-volume">
            <span class="vol-icon" aria-hidden="true">◔</span>
            <input type="range" id="volSlider" min="0" max="100" value="80" aria-label="Volume">
          </div>
        </div>
      </div>`;
    document.body.appendChild(dock);

    const label = $("#dockLabel", dock);
    const tanpuraBtn = $("#tanpuraBtn", dock);
    const stopBtn = $("#stopBtn", dock);
    const vol = $("#volSlider", dock);

    BansuriAudio.subscribe((state) => {
      dock.classList.toggle("playing", !!state.playing);
      label.innerHTML = state.playing
        ? `Playing · <strong>${esc(state.label || "audio")}</strong>`
        : "Audio ready · tap any ▶ to listen";
      tanpuraBtn.classList.toggle("on", !!state.tanpura);
      tanpuraBtn.setAttribute("aria-pressed", state.tanpura ? "true" : "false");
      $$("[data-tanpura]").forEach((b) => {
        b.classList.toggle("on", !!state.tanpura);
        b.setAttribute("aria-pressed", state.tanpura ? "true" : "false");
      });
    });

    tanpuraBtn.addEventListener("click", () => BansuriAudio.toggleTanpura());
    stopBtn.addEventListener("click", () => {
      BansuriAudio.stopGroup();
      clearAllPlaying();
    });
    let savedVol = Number(store.get("bansuri.volume", 0.8));
    if (!Number.isFinite(savedVol)) savedVol = 0.8;
    savedVol = Math.max(0, Math.min(1, savedVol));
    vol.value = String(Math.round(savedVol * 100));
    BansuriAudio.setVolume(savedVol);
    vol.addEventListener("input", () => {
      const v = Number(vol.value) / 100;
      BansuriAudio.setVolume(v);
      store.set("bansuri.volume", v);
    });

    const loopBtn = $("#loopBtn", dock);
    loopBtn.addEventListener("click", () => {
      loopEnabled = !loopEnabled;
      loopBtn.classList.toggle("on", loopEnabled);
      loopBtn.setAttribute("aria-pressed", loopEnabled ? "true" : "false");
      if (!loopEnabled) cancelLoopReplay();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        BansuriAudio.stopGroup();
        clearAllPlaying();
      }
    });
  }

  /* =====================================================
     Fingering chart
     ===================================================== */

  function initFingeringChart(mount) {
    const box = document.createElement("div");
    box.className = "fingering-box";
    box.innerHTML = `
      <div class="flute-stage">
        <div class="flute-body" aria-hidden="true">
          <div class="blow-hole" title="Blowing hole"></div>
          ${[1, 2, 3, 4, 5, 6].map((i) => `<div class="hole" data-hole="${i}"><span class="fill"></span></div>`).join("")}
        </div>
        <span class="flute-label left">blowing hole</span>
        <span class="flute-label right">open end</span>
      </div>
      <div class="fingering-notes" role="group" aria-label="Choose a note">
        ${FINGERINGS.map((f, i) => `<button type="button" class="note-chip" data-fingering="${i}" aria-pressed="false" aria-label="${esc(f.name)}">${renderSwara(f.token)}${f.alt ? '<span class="alt-mark">alt</span>' : ""}</button>`).join("")}
      </div>
      <div class="fingering-readout">
        <span class="big" data-readout>Sa</span>
        <span class="muted" data-hint>Top three holes closed</span>
        <button type="button" class="btn btn-sm btn-ghost" data-octave style="margin-left:auto">Upper octave: off</button>
      </div>
      <div class="hand-legend">
        <span class="l" data-hand-l>Left hand · holes 1–3</span>
        <span class="r" data-hand-r>Right hand · holes 4–6</span>
        <button type="button" class="hand-toggle" data-hand>Right-handed</button>
      </div>
      <p class="small muted" style="margin:14px 0 0">Hole 1 is closest to the blowing hole. Half-filled circles are half-covered with the finger pad. Exact half-holes vary from flute to flute: always check against a drone. The same fingerings serve the upper octave by overblowing; the highest register may need alternate fingerings.</p>`;
    mount.appendChild(box);

    let selectedIdx = 0;
    let upper = false;
    let leftHanded = false;
    const holeEls = $$(".hole", box);
    const selected = () => FINGERINGS[selectedIdx];

    function paint() {
      const f = selected();
      holeEls.forEach((el, i) => {
        const v = f.holes[i];
        el.classList.remove("open", "closed", "half");
        el.classList.add(v === 1 ? "closed" : v === 0.5 ? "half" : "open");
      });
      $("[data-readout]", box).textContent = f.name + (upper ? " · upper" : "");
      $("[data-hint]", box).textContent = f.hint;
      $$(".note-chip", box).forEach((c, i) => {
        const on = i === selectedIdx;
        c.classList.toggle("active", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      $("[data-octave]", box).textContent = "Upper octave: " + (upper ? "on" : "off");
      $("[data-hand-l]", box).textContent = (leftHanded ? "Right" : "Left") + " hand · holes 1–3";
      $("[data-hand-r]", box).textContent = (leftHanded ? "Left" : "Right") + " hand · holes 4–6";
      $("[data-hand]", box).textContent = leftHanded ? "Left-handed" : "Right-handed";
      box.classList.toggle("left-handed", leftHanded);
    }

    function sound() {
      const token = selected().token + (upper ? "'" : "");
      playDirect(token + ":1.6", { tempo: masterTempo(0.45), label: selected().name });
    }

    $$(".note-chip", box).forEach((chip) => {
      chip.addEventListener("click", () => {
        selectedIdx = Number(chip.dataset.fingering);
        paint();
        sound();
      });
    });
    $("[data-octave]", box).addEventListener("click", () => { upper = !upper; paint(); sound(); });
    $("[data-hand]", box).addEventListener("click", () => { leftHanded = !leftHanded; paint(); });
    paint();
  }

  /* =====================================================
     Sargam page: swaras, thaats, alankars
     ===================================================== */

  function initSwaraGrid() {
    const mount = $("#swaraGrid");
    if (!mount) return;
    mount.innerHTML = SWARAS.map((s) => `
      <button type="button" class="swara-tile ${s.type === "komal" ? "komal" : s.type === "tivra" ? "tivra" : ""}" data-note="${esc(s.token)}" title="Play ${esc(s.full)}">
        <span class="big-sw">${s.token === "M^" ? "M" : esc(s.token)}</span>
        <span>
          <span class="sw-name">${esc(s.name)} <span class="muted small">· ${esc(s.full)}</span></span>
          <span class="sw-sub">${esc(s.western)} · <span class="dev">${s.dev}</span></span>
        </span>
        <span class="play-hint" aria-hidden="true">▶</span>
      </button>`).join("");
  }

  function initThaats() {
    const mount = $("#thaatGrid");
    if (!mount) return;
    THAATS.forEach((t, i) => {
      registerDemo(`thaat-${i}`, {
        phrase: t.notes + " " + t.notes.split(/\s+/).reverse().join(" "),
        tempo: 0.34,
        label: `${t.name} thaat`,
      });
    });
    mount.innerHTML = THAATS.map((t, i) => `
      <div class="card" style="padding:18px 18px 16px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
          <strong>${esc(t.name)}</strong>
          ${iconPlayButton(`thaat-${i}`, `Play ${t.name} thaat`)}
        </div>
        ${renderNotation(t.notes, { compact: true })}
        <p class="small muted" style="margin:8px 0 0">${esc(t.quality)}</p>
      </div>`).join("");
  }

  function initAlankars() {
    const mount = $("#alankarList");
    if (!mount) return;
    ALANKARS.forEach((a, i) => {
      registerDemo(`alankar-${i}`, { phrase: a.phrase, tempo: a.tempo, label: a.name });
    });
    mount.innerHTML = ALANKARS.map((a, i) => `
      <div class="demo" style="align-items:flex-start">
        ${iconPlayButton(`alankar-${i}`, `Play ${a.name}`)}
        <div class="demo-body">
          <div class="demo-label">${i + 1}. ${esc(a.name)}</div>
          ${renderNotation(a.phrase, { compact: true })}
          <p class="small muted" style="margin:4px 0 0">${esc(a.desc)}</p>
        </div>
      </div>`).join("");
  }

  /* =====================================================
     Ragas
     ===================================================== */

  function levelDots(level) {
    const n = level === "beginner" ? 1 : level === "intermediate" ? 2 : 3;
    return `<span class="level" title="${esc(level)}">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span><span class="level-label">${esc(level)}</span>`;
  }

  function initRagas() {
    const mount = $("#ragaGrid");
    if (!mount) return;
    RAGAS.forEach((r) => {
      registerDemo(`raga-${r.id}-scale`, {
        phrase: r.aroha + " " + r.avaroha,
        tempo: 0.4,
        label: `${r.name} · aroha & avaroha`,
      });
      registerDemo(`raga-${r.id}-alap`, {
        phrase: r.alap,
        tempo: 0.5,
        drone: true,
        label: `${r.name} · alap phrase`,
      });
    });
    const levelOrder = { beginner: 0, intermediate: 1, advanced: 2 };
    const sorted = RAGAS.slice().sort((a, b) => (levelOrder[a.level] ?? 3) - (levelOrder[b.level] ?? 3));
    mount.innerHTML = sorted.map((r) => `
      <article class="card raga-card reveal" data-level="${esc(r.level)}" data-search="${esc((r.name + " " + r.thaat + " " + r.mood + " " + r.time + " " + r.level).toLowerCase())}">
        <div class="raga-top">
          <div style="flex:1">
            <h3>${esc(r.name)}<span class="raga-dev">${r.dev}</span></h3>
            <div class="raga-meta">
              <span class="chip">${esc(r.thaat)} thaat</span>
              ${levelDots(r.level)}
            </div>
          </div>
        </div>
        <div class="raga-scale">
          <div class="row"><span class="lbl">Aroha</span>${renderNotation(r.aroha, { compact: true })}</div>
          <div class="row"><span class="lbl">Avaroha</span>${renderNotation(r.avaroha, { compact: true })}</div>
          <div class="row"><span class="lbl">Pakad</span>${renderNotation(r.pakad, { compact: true })}</div>
        </div>
        <p class="about">${esc(r.about)}</p>
        <div class="pakad-line">
          <span class="lbl">Vadi</span><strong>${renderSwara(r.vadi)}</strong>
          <span class="lbl" style="margin-left:8px">Samvadi</span><strong>${renderSwara(r.samvadi)}</strong>
          <span class="lbl" style="margin-left:8px">Time</span><span>${esc(r.time)}</span>
        </div>
        <div class="raga-actions">
          ${listenButton(`raga-${r.id}-scale`, "Scale")}
          ${listenButton(`raga-${r.id}-alap`, "Alap phrase", "solid")}
          <button type="button" class="btn btn-sm btn-ghost" data-print-raga="${r.id}">Print sheet</button>
        </div>
        <p class="tip"><strong>Practice tip:</strong> ${esc(r.tip)}</p>
      </article>`).join("");

    const search = $("#ragaSearch");
    const applyFilter = () => {
      const activeBtn = $("[data-raga-filter].active");
      const f = activeBtn ? activeBtn.dataset.ragaFilter : "all";
      const q = search ? search.value.trim().toLowerCase() : "";
      $$("#ragaGrid .raga-card").forEach((card) => {
        const okLevel = f === "all" || card.dataset.level === f;
        const okSearch = !q || card.dataset.search.includes(q);
        card.style.display = okLevel && okSearch ? "" : "none";
      });
    };
    $$("[data-raga-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$("[data-raga-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        applyFilter();
      });
    });
    if (search) search.addEventListener("input", applyFilter);
  }

  /* =====================================================
     Techniques
     ===================================================== */

  function initTechniques() {
    const mount = $("#techniqueList");
    if (!mount) return;
    TECHNIQUES.forEach((t) => {
      t.demos.forEach((d, i) => registerDemo(`tech-${t.id}-${i}`, { ...d, label: `${t.name} · ${d.label}` }));
    });
    mount.innerHTML = TECHNIQUES.map((t) => {
      const dev = (t.dev.match(/[\u0900-\u097F]+/g) || [""])[0].slice(0, 2) || "स";
      const demos = t.demos.length
        ? `<div class="demo-list">${t.demos.map((d, i) => `
            <div class="demo">
              ${iconPlayButton(`tech-${t.id}-${i}`, `Play ${d.label}`)}
              <div class="demo-body">
                <div class="demo-label">${esc(d.label)}</div>
                ${renderNotation(d.phrase, { compact: true })}
              </div>
            </div>`).join("")}</div>`
        : `<p class="small muted">No audio demo for this one: it is a physical skill. Practice with a straw and a glass of water, and stop if you feel dizzy.</p>`;
      return `
        <details class="accordion" id="tech-${esc(t.id)}" data-cat="${esc(t.category)}" data-level="${esc(t.level)}">
          <summary>
            <span class="tech-icon" aria-hidden="true">${dev}</span>
            <span class="summary-main">
              <span class="acc-title">${esc(t.name)} <span class="muted" style="font-size:.8rem;font-family:var(--font-dev)">${t.dev}</span></span>
              <span class="summary-sub">${esc(t.translation)} · ${esc(t.category)} · ${esc(t.level)}</span>
            </span>
            <span class="meta-row" style="margin-right:6px">${levelDots(t.level.toLowerCase() === "advanced" ? "advanced" : t.level.toLowerCase() === "core" ? "intermediate" : "beginner")}</span>
            <span class="chevron" aria-hidden="true"></span>
          </summary>
          <div class="accordion-body">
            <p>${esc(t.summary)}</p>
            <div class="two-col">
              <div>
                <h4>How to practise</h4>
                <ol class="steps">${t.how.map((h) => `<li>${esc(h)}</li>`).join("")}</ol>
              </div>
              <div>
                <h4>Listen</h4>
                ${demos}
              </div>
            </div>
            <p class="small" style="margin-top:18px"><strong>Where it shines:</strong> ${esc(t.used)}</p>
            <div class="callout rust" style="margin-bottom:0"><strong>Common mistake</strong><p>${esc(t.mistake)}</p></div>
          </div>
        </details>`;
    }).join("");

    $$("[data-tech-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$("[data-tech-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        const f = btn.dataset.techFilter;
        $$("#techniqueList .accordion").forEach((el) => {
          const match = f === "all" ||
            (f.startsWith("level:") ? el.dataset.level === f.slice(6) : el.dataset.cat === f);
          el.style.display = match ? "" : "none";
        });
      });
    });

    const openFromHash = () => {
      if (!location.hash.startsWith("#tech-")) return;
      const el = document.querySelector(location.hash);
      if (el && el.tagName === "DETAILS") {
        el.open = true;
        el.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
  }

  /* =====================================================
     Talas
     ===================================================== */

  function talaMarkers(tala) {
    const markers = {};
    let beat = 1;
    let taliNum = 1;
    tala.vibhags.forEach((v, idx) => {
      if (idx === 0) markers[beat] = tala.khali.includes(beat) ? "○" : "×";
      else if (tala.khali.includes(beat)) markers[beat] = "○";
      else { taliNum++; markers[beat] = String(taliNum); }
      beat += v;
    });
    return markers;
  }

  function initTalas() {
    const mount = $("#talaList");
    if (!mount) return;
    mount.innerHTML = TALAS.map((t) => {
      let vibhagStart = 1;
      const starts = new Set();
      t.vibhags.forEach((v) => { starts.add(vibhagStart); vibhagStart += v; });
      const markers = talaMarkers(t);
      const cells = t.bols.map((bol, i) => {
        const beat = i + 1;
        const classes = ["matra"];
        if (beat === 1) classes.push("sam");
        else if (t.khali.includes(beat)) classes.push("khali");
        else if (t.tali.includes(beat)) classes.push("tali");
        if (starts.has(beat) && beat !== 1) classes.push("vibhag-start");
        return `<div class="${classes.join(" ")}" data-matra="${beat}">
          <span class="num">${beat} ${markers[beat] || ""}</span>
          <span class="bol">${esc(bol)}</span>
        </div>`;
      }).join("");
      return `
        <article class="card tala-card reveal" data-tala-card="${t.id}">
          <div class="tala-head">
            <h3>${esc(t.name)}</h3>
            <span class="dev muted">${t.dev}</span>
            <span class="beats">${t.beats} matras · ${t.vibhags.join("+")}</span>
          </div>
          <p class="tala-note">${esc(t.note)}</p>
          <div class="tala-grid">${cells}</div>
          <div class="tala-actions">
            <span class="tempo-label">Hear it</span>
            <button type="button" class="listen-btn" data-tala="${t.id}" data-bpm="50" data-cycles="2">Slow</button>
            <button type="button" class="listen-btn" data-tala="${t.id}" data-bpm="80" data-cycles="2">Medium</button>
            <button type="button" class="listen-btn" data-tala="${t.id}" data-bpm="132" data-cycles="3">Fast</button>
            <button type="button" class="listen-btn" data-tala="${t.id}" data-bpm="76" data-loop="true">Loop</button>
          </div>
          <p class="small muted" style="margin:0">Heard in: ${esc(t.used)} · ${esc(t.other)}</p>
        </article>`;
    }).join("");
  }

  /* =====================================================
     Compositions
     ===================================================== */

  function initCompositions() {
    const mount = $("#compositionList");
    if (!mount) return;
    mount.innerHTML = COMPOSITIONS.map((c) => {
      const tala = TALAS.find((t) => t.id === c.talaId) || TALAS[0];
      const vibhagStarts = new Set();
      let vibAcc = 1;
      tala.vibhags.forEach((v) => { vibhagStarts.add(vibAcc); vibAcc += v; });
      let matra = 0;
      const blocks = c.lines.map((line) => {
        const cells = line.score.map((cell) => {
          const idx = matra++;
          const m = (idx % tala.beats) + 1;
          const classes = ["score-matra"];
          if (m === 1) classes.push("sam-start");
          else if (tala.vibhags.reduce((acc, v) => { acc.push((acc[acc.length - 1] || 0) + v); return acc; }, []).includes(m - 1)) classes.push("vibhag-start");
          return `<div class="${classes.join(" ")}" data-matra="${idx}">
            <span class="m-num">${m}</span>
            ${cell === "-" ? "–" : cell === "·" ? "·" : cell.split(/\s+/).map(renderSwara).join(" ")}
          </div>`;
        }).join("");
        const bols = tala.bols.map((b, i) => `<span class="${vibhagStarts.has(i + 1) ? "vibhag-bol" : ""}">${esc(b)}</span>`).join("");
        return `<div class="score-block" style="margin-bottom:14px">
          <div class="small muted" style="letter-spacing:.08em;text-transform:uppercase;margin-bottom:4px">${esc(line.label)}</div>
          <div class="comp-score"><div class="score-line">${cells}</div><div class="score-bols">${bols}</div></div>
        </div>`;
      }).join("");
      return `
        <article class="card comp-card reveal" data-comp-card="${c.id}">
          <div class="comp-head">
            <div style="flex:1;min-width:240px">
              <h3>${esc(c.title)} <span class="dev muted" style="font-size:.85rem">${c.dev}</span></h3>
              <div class="meta-row">
                <span class="chip">${esc(c.raga)}</span>
                <span class="chip plain">${esc(tala.name)} · ${tala.beats} beats</span>
                <span class="chip plain">${esc(c.level)}</span>
              </div>
            </div>
          </div>
          <p class="about" style="margin:0;color:var(--ink-2);font-size:.94rem">${esc(c.about)}</p>
          <div class="comp-score">${blocks}</div>
          <div class="tala-actions">
            <button type="button" class="listen-btn solid" data-comp="${c.id}" data-tabla="true">With tabla</button>
            <button type="button" class="listen-btn" data-comp="${c.id}" data-tabla="false">Flute only</button>
            <button type="button" class="btn btn-sm btn-ghost" data-tanpura>Tanpura on/off</button>
          </div>
        </article>`;
    }).join("");
  }

  /* =====================================================
     Glossary
     ===================================================== */

  function initGlossary() {
    const mount = $("#glossaryList");
    if (!mount) return;
    const sorted = GLOSSARY.slice().sort((a, b) => a.term.localeCompare(b.term));
    mount.innerHTML = sorted.map((g) => `
      <div class="glossary-item" data-term="${esc((g.term + " " + g.def + " " + g.dev).toLowerCase())}">
        <dt>${esc(g.term)} <span class="dev muted">${g.dev}</span></dt>
        <dd>${esc(g.def)}</dd>
      </div>`).join("");
    const search = $("#glossarySearch");
    if (search) {
      search.addEventListener("input", () => {
        const q = search.value.trim().toLowerCase();
        $$(".glossary-item", mount).forEach((el) => {
          el.style.display = !q || el.dataset.term.includes(q) ? "" : "none";
        });
      });
    }
  }

  /* =====================================================
     Flute key (Sa) selector
     ===================================================== */

  const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const KEY_GROUPS = [
    { label: "Bass octave", octave: 3 },
    { label: "Middle octave", octave: 4 },
    { label: "High octave", octave: 5 },
  ];

  function noteNameFromMidi(midi) {
    return NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
  }

  function midiFromFreq(freq) {
    return Math.round(69 + 12 * Math.log2(freq / 440));
  }

  function initKeySelects() {
    const selects = $$("select[data-key-select]");
    if (!selects.length) return;

    selects.forEach((sel) => {
      if (sel.options.length) return;
      KEY_GROUPS.forEach((grp) => {
        const og = document.createElement("optgroup");
        og.label = grp.label;
        for (let i = 0; i < 12; i++) {
          const midi = 12 * (grp.octave + 1) + i;
          const freq = 440 * Math.pow(2, (midi - 69) / 12);
          const opt = document.createElement("option");
          opt.value = freq.toFixed(2);
          // The key names Sa; the lowest note (all holes closed) is Pa, a fourth below.
          opt.textContent = `${noteNameFromMidi(midi)} · lowest ${noteNameFromMidi(midi - 5)}`;
          og.appendChild(opt);
        }
        sel.appendChild(og);
      });
    });

    const sync = (freq) => {
      selects.forEach((sel) => {
        let best = null;
        let bestDiff = Infinity;
        Array.from(sel.options).forEach((o) => {
          const diff = Math.abs(Number(o.value) - freq);
          if (diff < bestDiff) { bestDiff = diff; best = o; }
        });
        if (best) sel.value = best.value;
      });
      const first = selects[0];
      const midi = midiFromFreq(Number(first.value));
      $$("[data-sa-readout]").forEach((el) => {
        el.textContent = `${noteNameFromMidi(midi)} · ${Number(first.value).toFixed(1)} Hz · lowest note ${noteNameFromMidi(midi - 5)} (Pa)`;
      });
    };

    selects.forEach((sel) => {
      sel.addEventListener("change", () => {
        const freq = Number(sel.value);
        BansuriAudio.setSa(freq);
        store.set("bansuri.sa", freq);
        sync(freq);
        if (BansuriAudio.isTanpuraOn()) {
          BansuriAudio.toggleTanpura(false);
          BansuriAudio.toggleTanpura(true);
        }
      });
    });

    const savedSa = Number(store.get("bansuri.sa", NaN));
    if (Number.isFinite(savedSa) && savedSa >= 50 && savedSa <= 2000) BansuriAudio.setSa(savedSa);

    sync(BansuriAudio.getSa());
  }

  /* =====================================================
     Header settings menu
     ===================================================== */

  function initSettings() {
    const wrap = document.getElementById("settingsMenu");
    if (!wrap) return;
    const btn = $(".settings-btn", wrap);
    const panel = $(".settings-panel", wrap);
    if (!btn || !panel) return;
    const setOpen = (open) => {
      panel.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      wrap.classList.toggle("open", open);
    };
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(panel.hidden);
    });
    document.addEventListener("click", (e) => {
      if (!wrap.contains(e.target)) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hidden) {
        setOpen(false);
        btn.focus();
      }
    });
  }

  /* =====================================================
     Advanced module
     ===================================================== */

  function initAdvanced() {
    const ragaMount = document.getElementById("advancedRagaTable");
    if (ragaMount) {
      const adv = RAGAS.filter((r) => r.level === "advanced");
      adv.forEach((r) => registerDemo(`adv-${r.id}-alap`, {
        phrase: r.alap, tempo: 0.5, drone: true, label: `${r.name} · alap`,
      }));
      const count = document.querySelector("[data-adv-count]");
      if (count) count.textContent = String(adv.length);
      ragaMount.innerHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Raga</th><th>Thaat</th><th>Time</th><th>Aroha</th><th>Listen</th></tr></thead>
            <tbody>
              ${adv.map((r) => `
                <tr>
                  <td><strong>${esc(r.name)}</strong><div class="dev muted small">${r.dev}</div></td>
                  <td><span class="chip">${esc(r.thaat)}</span></td>
                  <td class="small">${esc(r.time)}</td>
                  <td>${renderNotation(r.aroha, { compact: true })}</td>
                  <td>${iconPlayButton(`adv-${r.id}-alap`, `Play ${r.name} alap`)}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>`;
    }

    const techMount = document.getElementById("advancedTechniqueList");
    if (techMount) {
      const advTech = TECHNIQUES.filter((t) => t.level === "Advanced");
      techMount.innerHTML = advTech.map((t, i) => `
        <a class="module-row" href="techniques.html#tech-${esc(t.id)}">
          <span class="module-row-num">${String(i + 1).padStart(2, "0")}</span>
          <span style="flex:1;min-width:0">
            <span class="module-row-title" style="display:block">${esc(t.name)} <span class="muted small" style="font-family:var(--font-dev)">${t.dev}</span></span>
            <p>${esc(t.translation)} · ${esc(t.summary)}</p>
          </span>
          <span class="tag chip plain">Open →</span>
        </a>`).join("");
      const count = document.querySelector("[data-adv-tech-count]");
      if (count) count.textContent = String(advTech.length);
    }
  }

  /* =====================================================
     Practice room (metronome, breath, log)
     ===================================================== */

  function initPracticeRoom() {
    const mount = document.getElementById("practiceRoom");
    if (!mount) return;

    mount.innerHTML = `
      <div class="card tool-card">
        <h3 style="margin-top:0">Tabla metronome</h3>
        <label class="tool-field">Tala
          <select data-metro-tala>${TALAS.map((t) => `<option value="${t.id}">${esc(t.name)} · ${t.beats}</option>`).join("")}</select>
        </label>
        <label class="tool-field">Tempo <output data-bpm-output>80</output> bpm
          <input type="range" min="30" max="240" step="1" value="80" data-metro-bpm-input data-bpm-control>
        </label>
        <div class="metro-display">
          <div class="metro-beat" data-metro-beat>1</div>
          <div class="metro-marker" data-metro-marker>Sam</div>
        </div>
        <button type="button" class="listen-btn solid" data-metro-play><span class="lb-icon" aria-hidden="true"></span><span data-metro-label>Start</span></button>
      </div>

      <div class="card tool-card">
        <h3 style="margin-top:0">Breath trainer</h3>
        <div class="breath-stage">
          <div class="breath-circle" data-breath-circle></div>
          <div class="breath-label" data-breath-label>Ready</div>
        </div>
        <div class="tool-row">
          <label>In <input type="number" min="2" max="12" value="4" data-breath-in></label>
          <label>Hold <input type="number" min="0" max="12" value="2" data-breath-hold></label>
          <label>Out <input type="number" min="2" max="20" value="8" data-breath-out></label>
        </div>
        <button type="button" class="listen-btn" data-breath-toggle><span class="lb-icon" aria-hidden="true"></span><span data-breath-btn-label>Start</span></button>
      </div>

      <div class="card tool-card">
        <h3 style="margin-top:0">Practice log</h3>
        <div class="tool-row">
          <input type="text" class="search-input" style="margin:0;padding:8px 12px;border-radius:9px;flex:1;min-width:120px" placeholder="What did you practise?" data-log-focus>
          <input type="number" min="1" max="600" value="20" class="search-input" style="margin:0;width:78px;padding:8px 10px;border-radius:9px" data-log-min aria-label="Minutes">
        </div>
        <button type="button" class="listen-btn" style="margin-top:10px" data-log-add><span class="lb-icon" aria-hidden="true"></span>Log session</button>
        <div data-log-list style="margin-top:14px"></div>
        <p class="small muted" data-log-total style="margin:12px 0 0"></p>
      </div>`;

    // --- tabla metronome ---
    const talaSel = $("[data-metro-tala]", mount);
    const bpmInput = $("[data-metro-bpm-input]", mount);
    const beatOut = $("[data-metro-beat]", mount);
    const markerOut = $("[data-metro-marker]", mount);
    const metroBtn = $("[data-metro-play]", mount);
    const metroLabel = $("[data-metro-label]", mount);
    let metroG = null;

    function resetMetroUI() {
      metroG = null;
      metroBtn.classList.remove("is-playing");
      metroLabel.textContent = "Start";
      beatOut.textContent = "1";
      markerOut.textContent = "Sam";
    }

    function stopMetro() {
      if (metroG) BansuriAudio.stopGroup();
      resetMetroUI();
    }

    // If the loop is stopped from the dock, or interrupted by another demo,
    // bring the button and beat display back in sync.
    BansuriAudio.subscribe((state) => {
      if (!state.playing && metroG) resetMetroUI();
    });

    function startMetro() {
      const tala = TALAS.find((t) => t.id === talaSel.value) || TALAS[0];
      const bpm = globalBpm;
      const markers = talaMarkers(tala);
      clearAllPlaying();
      metroBtn.classList.add("is-playing");
      metroLabel.textContent = "Stop";
      metroG = BansuriAudio.playTalaLoop(tala, bpm, (beat) => {
        beatOut.textContent = String(beat + 1);
        const mk = markers[beat + 1];
        markerOut.textContent = mk === "×" ? "Sam" : mk === "○" ? "Khali" : mk ? `Tali ${mk}` : "Beat";
      });
    }

    metroBtn.addEventListener("click", () => { if (metroG) stopMetro(); else startMetro(); });
    bpmInput.addEventListener("change", () => { if (metroG) { stopMetro(); startMetro(); } });
    talaSel.addEventListener("change", () => { if (metroG) { stopMetro(); startMetro(); } });

    // --- breath trainer ---
    const circle = $("[data-breath-circle]", mount);
    const bLabel = $("[data-breath-label]", mount);
    const bBtn = $("[data-breath-toggle]", mount);
    const bBtnLabel = $("[data-breath-btn-label]", mount);
    let breathOn = false;
    let breathTimeout = null;
    let breathInterval = null;

    function stopBreath() {
      breathOn = false;
      clearTimeout(breathTimeout);
      clearInterval(breathInterval);
      circle.style.transitionDuration = ".6s";
      circle.style.transform = "scale(.55)";
      bLabel.textContent = "Ready";
      bBtn.classList.remove("is-playing");
      bBtnLabel.textContent = "Start";
    }

    function runBreath() {
      const inhale = Math.max(2, Number($("[data-breath-in]", mount).value) || 4);
      const hold = Math.max(0, Number($("[data-breath-hold]", mount).value) || 0);
      const exhale = Math.max(2, Number($("[data-breath-out]", mount).value) || 8);
      const phases = [["Inhale", inhale, 1], ["Hold", hold, 1], ["Exhale", exhale, 0.55]];
      let i = 0;
      const step = () => {
        if (!breathOn) return;
        const [name, secs, scale] = phases[i % phases.length];
        if (secs <= 0) { i++; step(); return; }
        circle.style.transitionDuration = (name === "Hold" ? 0.01 : secs) + "s";
        circle.style.transform = `scale(${scale})`;
        let left = secs;
        bLabel.textContent = `${name} · ${left}`;
        clearInterval(breathInterval);
        breathInterval = setInterval(() => {
          left--;
          if (left > 0) bLabel.textContent = `${name} · ${left}`;
        }, 1000);
        i++;
        breathTimeout = setTimeout(step, secs * 1000);
      };
      step();
    }

    bBtn.addEventListener("click", () => {
      if (breathOn) { stopBreath(); return; }
      breathOn = true;
      bBtn.classList.add("is-playing");
      bBtnLabel.textContent = "Stop";
      runBreath();
    });

    // --- practice log ---
    const LOG_KEY = "bansuri.log";
    const loadLog = () => { const v = store.get(LOG_KEY, []); return Array.isArray(v) ? v : []; };
    const saveLog = (v) => store.set(LOG_KEY, v);

    function renderLog() {
      const log = loadLog();
      const list = $("[data-log-list]", mount);
      const total = $("[data-log-total]", mount);
      list.innerHTML = log.length
        ? log.slice(0, 8).map((e, i) => `<div class="log-entry">
            <span class="log-date">${new Date(e.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
            <span class="log-focus">${esc(e.focus)}</span>
            <span class="log-min">${Number(e.minutes)} min</span>
            <button type="button" class="log-del" data-log-del="${i}" aria-label="Delete entry">×</button>
          </div>`).join("")
        : `<p class="small muted" style="margin:0">No sessions yet. Your log is saved in this browser.</p>`;
      const mins = log.reduce((a, e) => a + Number(e.minutes || 0), 0);
      total.innerHTML = `${log.length} session${log.length === 1 ? "" : "s"} · ${mins} minutes total${log.length ? ' · <button type="button" class="linkish" data-log-clear>clear all</button>' : ""}`;
    }

    $("[data-log-add]", mount).addEventListener("click", () => {
      const focus = $("[data-log-focus]", mount).value.trim() || "Practice";
      const minutes = Math.max(1, Number($("[data-log-min]", mount).value) || 20);
      const log = loadLog();
      log.unshift({ date: new Date().toISOString(), focus, minutes });
      saveLog(log);
      $("[data-log-focus]", mount).value = "";
      renderLog();
    });
    $("[data-log-list]", mount).addEventListener("click", (e) => {
      const del = e.target.closest("[data-log-del]");
      if (!del) return;
      const log = loadLog();
      log.splice(Number(del.dataset.logDel), 1);
      saveLog(log);
      renderLog();
    });
    $("[data-log-total]", mount).addEventListener("click", (e) => {
      if (e.target.closest("[data-log-clear]")) { saveLog([]); renderLog(); }
    });
    renderLog();
  }

  /* =====================================================
     Ear training
     ===================================================== */

  const SWARA_LABELS = {};
  SWARAS.forEach((s) => {
    const nm = s.name.charAt(0).toUpperCase() + s.name.slice(1);
    SWARA_LABELS[s.token] = s.type === "komal" ? `komal ${nm}` : s.type === "tivra" ? "tivra Ma" : nm;
  });

  function initEarTraining() {
    const mount = document.getElementById("earTraining");
    if (!mount) return;
    mount.innerHTML = `
      <div class="card quiz-card">
        <div class="quiz-top">
          <div class="filter-bar" style="margin:0">
            <button type="button" class="filter-btn active" data-quiz-mode="raga">Raga</button>
            <button type="button" class="filter-btn" data-quiz-mode="swara">Swara</button>
            <button type="button" class="filter-btn" data-quiz-mode="tala">Tala</button>
          </div>
          <div class="quiz-score">Score <strong data-quiz-score>0 / 0</strong></div>
        </div>
        <div class="quiz-prompt">
          <button type="button" class="listen-btn solid" data-quiz-replay><span class="lb-icon" aria-hidden="true"></span>Replay</button>
          <span data-quiz-question>Which raga is this?</span>
        </div>
        <div class="quiz-options" data-quiz-options></div>
        <div class="quiz-footer">
          <span class="quiz-feedback" data-quiz-feedback role="status"></span>
          <button type="button" class="btn btn-sm btn-ghost" data-quiz-next>Next question →</button>
        </div>
      </div>`;

    const state = { mode: "raga", answer: null, answered: false, correct: 0, total: 0, clip: null };
    const optionsEl = $("[data-quiz-options]", mount);
    const qEl = $("[data-quiz-question]", mount);
    const fbEl = $("[data-quiz-feedback]", mount);
    const scoreEl = $("[data-quiz-score]", mount);
    const rnd = (n) => Math.floor(Math.random() * n);
    const sample = (arr, n) => {
      const copy = arr.slice();
      const out = [];
      while (out.length < n && copy.length) out.push(copy.splice(rnd(copy.length), 1)[0]);
      return out;
    };

    function playClip() {
      if (!state.clip) return;
      if (state.clip.kind === "tala") {
        clearAllPlaying();
        BansuriAudio.playTala(state.clip.tala, globalBpm, 1, null);
      } else {
        playDirect(state.clip.phrase, { tempo: masterTempo(state.clip.tempo), label: state.clip.label });
      }
    }

    function newQuestion(autoPlay) {
      state.answered = false;
      fbEl.textContent = "";
      fbEl.className = "quiz-feedback";
      if (state.mode === "raga") {
        const r = RAGAS[rnd(RAGAS.length)];
        const others = sample(RAGAS.filter((x) => x.id !== r.id), 3);
        state.answer = r.name;
        state.clip = { kind: "phrase", phrase: r.pakad, tempo: 0.55, label: `Ear training · ${r.name}` };
        qEl.textContent = "Which raga is this pakad from?";
        state.options = sample([r, ...others], 4).map((x) => x.name);
      } else if (state.mode === "swara") {
        const s = SWARAS[rnd(SWARAS.length)];
        const others = sample(SWARAS.filter((x) => x.token !== s.token), 3);
        state.answer = SWARA_LABELS[s.token];
        state.clip = { kind: "phrase", phrase: s.token + ":2", tempo: 0.6, label: "Ear training · swara" };
        qEl.textContent = "Which swara is this?";
        state.options = sample([s, ...others], 4).map((x) => SWARA_LABELS[x.token]);
      } else {
        const t = TALAS[rnd(TALAS.length)];
        const others = sample(TALAS.filter((x) => x.id !== t.id), 3);
        state.answer = t.name;
        state.clip = { kind: "tala", tala: t, bpm: 90 };
        qEl.textContent = "Which tala is this theka?";
        state.options = sample([t, ...others], 4).map((x) => x.name);
      }
      optionsEl.innerHTML = state.options.map((o) => `<button type="button" class="quiz-option" data-quiz-option="${esc(o)}">${esc(o)}</button>`).join("");
      if (autoPlay) playClip();
    }

    optionsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-quiz-option]");
      if (!btn || state.answered) return;
      state.answered = true;
      state.total++;
      const right = btn.dataset.quizOption === state.answer;
      if (right) state.correct++;
      $$(".quiz-option", optionsEl).forEach((b) => {
        b.disabled = true;
        if (b.dataset.quizOption === state.answer) b.classList.add("correct");
        else if (b === btn) b.classList.add("wrong");
      });
      fbEl.textContent = right ? "Correct." : `Not quite · ${state.answer}`;
      fbEl.className = "quiz-feedback " + (right ? "good" : "bad");
      scoreEl.textContent = `${state.correct} / ${state.total}`;
    });

    $("[data-quiz-replay]", mount).addEventListener("click", playClip);
    $("[data-quiz-next]", mount).addEventListener("click", () => newQuestion(true));
    $$("[data-quiz-mode]", mount).forEach((b) => b.addEventListener("click", () => {
      $$("[data-quiz-mode]", mount).forEach((x) => x.classList.toggle("active", x === b));
      state.mode = b.dataset.quizMode;
      state.correct = 0;
      state.total = 0;
      scoreEl.textContent = "0 / 0";
      newQuestion(true);
    }));

    newQuestion(false);
  }

  /* =====================================================
     Sargam phrase builder
     ===================================================== */

  function initPhraseBuilder() {
    const mount = document.getElementById("phraseBuilder");
    if (!mount) return;
    const PALETTE = ["S", "r", "R", "g", "G", "M", "M^", "P", "d", "D", "n", "N", "S'"];
    let seq = [];

    mount.innerHTML = `
      <div class="builder">
        <div class="builder-palette">
          ${PALETTE.map((t) => `<button type="button" class="builder-note" data-builder-note="${esc(t)}" title="Add ${esc(t)}">${renderSwara(t)}</button>`).join("")}
        </div>
        <div class="builder-bar">
          <label class="small">Length
            <select data-builder-dur>
              <option value="1">1 beat</option>
              <option value="2">2 beats</option>
              <option value="4">4 beats</option>
            </select>
          </label>
          <button type="button" class="listen-btn solid" data-builder-play><span class="lb-icon" aria-hidden="true"></span>Play</button>
          <button type="button" class="btn btn-sm btn-ghost" data-builder-undo>Undo</button>
          <button type="button" class="btn btn-sm btn-ghost" data-builder-clear>Clear</button>
          <button type="button" class="btn btn-sm btn-ghost" data-builder-save>Save</button>
          <button type="button" class="btn btn-sm btn-ghost" data-builder-load>Load</button>
          <span class="small muted" data-builder-status></span>
        </div>
        <div class="builder-seq notation" data-builder-seq></div>
      </div>`;

    const seqEl = $("[data-builder-seq]", mount);
    const durSel = $("[data-builder-dur]", mount);
    let flashTimer = null;

    function flash(msg) {
      const el = $("[data-builder-status]", mount);
      el.textContent = msg;
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => { el.textContent = ""; }, 1600);
    }

    function renderSeq() {
      if (!seq.length) {
        seqEl.innerHTML = '<span class="muted small">Tap notes to build a phrase…</span>';
        return;
      }
      seqEl.innerHTML = seq.map((e, i) => `<button type="button" class="seq-note" data-seq-remove="${i}" title="Remove · ${e.dur} beat${e.dur > 1 ? "s" : ""}">${renderSwara(e.token)}<small>${e.dur}</small></button>`).join("");
    }

    function playBuilder() {
      if (!seq.length) return;
      const phrase = seq.map((e) => `${e.token}:${e.dur}`).join(" ");
      playDirect(phrase, { tempo: masterTempo(0.45), drone: !BansuriAudio.isTanpuraOn(), label: "Your phrase" });
    }
    mount.addEventListener("click", (e) => {
      const note = e.target.closest("[data-builder-note]");
      if (note) { seq.push({ token: note.dataset.builderNote, dur: Number(durSel.value) }); renderSeq(); return; }
      const rm = e.target.closest("[data-seq-remove]");
      if (rm) { seq.splice(Number(rm.dataset.seqRemove), 1); renderSeq(); return; }
      if (e.target.closest("[data-builder-play]")) { playBuilder(); return; }
      if (e.target.closest("[data-builder-undo]")) { seq.pop(); renderSeq(); return; }
      if (e.target.closest("[data-builder-clear]")) { seq = []; renderSeq(); return; }
      if (e.target.closest("[data-builder-save]")) { store.set("bansuri.phrase", seq); flash("Saved"); return; }
      if (e.target.closest("[data-builder-load]")) {
        const saved = store.get("bansuri.phrase", []);
        if (Array.isArray(saved) && saved.length) { seq = saved; renderSeq(); flash("Loaded"); }
        else flash("Nothing saved yet");
      }
    });
    renderSeq();
  }

  /* =====================================================
     Confusable ragas
     ===================================================== */

  function initConfusableRagas() {
    const mount = document.getElementById("confusableRagas");
    if (!mount) return;
    mount.innerHTML = CONFUSABLE_RAGAS.map((pair, i) => {
      const a = RAGAS.find((r) => r.id === pair.a);
      const b = RAGAS.find((r) => r.id === pair.b);
      if (!a || !b) return "";
      registerDemo(`conf-${i}-a`, { phrase: a.pakad, tempo: 0.55, label: `${a.name} · pakad` });
      registerDemo(`conf-${i}-b`, { phrase: b.pakad, tempo: 0.55, label: `${b.name} · pakad` });
      return `
        <article class="card confusable-card reveal">
          <h3 style="margin-top:0">${esc(pair.title)}</h3>
          <div class="meta-row" style="margin-bottom:12px">
            <span class="chip">${esc(a.thaat)}</span>
            <span class="chip plain">${esc(a.time.split("·")[0].trim())}</span>
          </div>
          <div class="ab-row">
            ${listenButton(`conf-${i}-a`, a.name)}
            ${listenButton(`conf-${i}-b`, b.name)}
          </div>
          <p class="small" style="margin:14px 0 0"><strong>Listen for:</strong> ${esc(pair.listen)}</p>
        </article>`;
    }).join("");
  }

  /* =====================================================
     Printable sheets
     ===================================================== */

  function printWindow(title, bodyHtml) {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
      <style>
        @page { margin: 18mm; }
        body { font-family: Georgia, "Times New Roman", serif; color: #222; line-height: 1.5; }
        h1 { font-size: 26px; margin: 0 0 4px; }
        .sub { color: #666; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; }
        h2 { font-size: 14px; margin: 26px 0 8px; text-transform: uppercase; letter-spacing: .08em; border-bottom: 1px solid #bbb; padding-bottom: 4px; }
        .note-line { font-size: 20px; letter-spacing: .06em; margin: 8px 0 14px; }
        .meta { display: flex; flex-wrap: wrap; gap: 6px 22px; font-size: 13px; color: #444; margin: 8px 0 4px; }
        .meta b { color: #222; }
        .lines div { border-bottom: 1px solid #bbb; height: 30px; }
        ul { margin: 6px 0 0 18px; padding: 0; font-size: 14px; }
        li { margin-bottom: 5px; }
        .legend { font-size: 11px; color: #666; margin-top: 22px; }
        .foot { margin-top: 30px; font-size: 11px; color: #777; }
      </style></head><body>${bodyHtml}</body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => { try { w.print(); } catch (e) { /* noop */ } }, 350);
  }

  function printRagaSheet(id) {
    const r = RAGAS.find((x) => x.id === id);
    if (!r) return;
    const lines = Array.from({ length: 10 }, () => "<div></div>").join("");
    printWindow(`${r.name} · practice sheet`, `
      <div class="sub">Bansuri Sadhana · raga practice sheet</div>
      <h1>${esc(r.name)} <span style="font-weight:400;font-size:18px;color:#666">${r.dev}</span></h1>
      <div class="meta"><span><b>Thaat</b> ${esc(r.thaat)}</span><span><b>Time</b> ${esc(r.time)}</span><span><b>Mood</b> ${esc(r.mood)}</span></div>
      <div class="meta"><span><b>Vadi</b> ${esc(r.vadi)}</span><span><b>Samvadi</b> ${esc(r.samvadi)}</span></div>
      <h2>Aroha</h2><div class="note-line">${esc(r.aroha)}</div>
      <h2>Avaroha</h2><div class="note-line">${esc(r.avaroha)}</div>
      <h2>Pakad</h2><div class="note-line">${esc(r.pakad)}</div>
      <h2>Practice plan</h2>
      <ul>
        <li>Set your tanpura, then play long tones on ${esc(r.vadi)} and ${esc(r.samvadi)}: 5 minutes.</li>
        <li>Slow aroha and avaroha, one breath per phrase: 5 minutes.</li>
        <li>Pakad, 10 slow repetitions, then vary it without leaving the raga: 10 minutes.</li>
        <li>Alap in the lower register, then the middle: 10 minutes.</li>
        <li>Rest. Listen to one recording of this raga.</li>
      </ul>
      <h2>Notes</h2>
      <div class="lines">${lines}</div>
      <p class="legend">Notation: lowercase = komal · M^ = tivra Ma · apostrophe = upper octave · leading dot = lower octave.</p>
      <p class="foot">Bansuri Sadhana · practice sheet for ${esc(r.name)} · ${esc(r.tip)}</p>`);
  }

  function printAlankarSheet() {
    printWindow("Alankar practice sheet", `
      <div class="sub">Bansuri Sadhana · fluency patterns</div>
      <h1>Alankars</h1>
      <p style="font-size:13px;color:#555">Play each pattern slowly, one breath per line, with a tanpura. Tick it when it is clean at a slow tempo.</p>
      ${ALANKARS.map((a, i) => `<div style="margin:14px 0 18px">
        <div style="font-size:14px"><b>${i + 1}. ${esc(a.name)}</b> <span style="color:#777">· ${esc(a.desc)}</span></div>
        <div class="note-line" style="font-size:17px">${esc(a.phrase)}</div>
      </div>`).join("")}
      <p class="legend">Notation: lowercase = komal · M^ = tivra Ma · apostrophe = upper octave · leading dot = lower octave.</p>`);
  }

  document.addEventListener("click", (e) => {
    const ragaBtn = e.target.closest("[data-print-raga]");
    if (ragaBtn) { printRagaSheet(ragaBtn.dataset.printRaga); return; }
    if (e.target.closest("[data-print-alankars]")) printAlankarSheet();
  });

  /* =====================================================
     Full performances
     ===================================================== */

  function initFullRagas() {
    const mount = document.getElementById("fullRagas");
    if (!mount) return;
    const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
    const secs = (sec) => {
      if (sec.score) return sec.score.length * (60 / (sec.bpm || 60)) + (sec.gap == null ? 0.12 : sec.gap);
      const base = BansuriAudio.parsePhrase(sec.phrase).reduce((a, e) => a + e.dur * (sec.tempo || 0.5), 0);
      return (base + (sec.gap == null ? 0.22 : sec.gap)) * (sec.repeat || 1);
    };
    const scoreNotation = (sec) => {
      const bars = new Set();
      let acc = 0;
      (sec.vibhags || []).forEach((v) => { acc += v; bars.add(acc); });
      return sec.score.map((cell, i) => {
        const body = cell === "-" ? '<span class="hold">–</span>'
          : cell === "·" ? '<span class="hold">·</span>'
            : String(cell).split(/\s+/).map(renderSwara).join(" ");
        return body + (bars.has(i + 1) && i + 1 < sec.score.length ? ' <span class="bar">|</span>' : "");
      }).join(" ");
    };
    const phraseNotation = (phrase) => String(phrase).split(/\s+/).filter(Boolean).map((raw) => {
      if (raw === "|") return '<span class="bar">|</span>';
      let t = raw;
      if (t.startsWith("~")) t = t.slice(1);
      const c = t.lastIndexOf(":");
      if (c >= 0) t = t.slice(0, c);
      t = t.replace(/!$/, "").replace(/[,;]+$/, "");
      return renderSwara(t);
    }).join(" ");
    mount.innerHTML = RAGA_PERFORMANCES.map((perf, i) => {
      const base = `perf-${i}`;
      registerDemo(`${base}-tabla`, { sections: perf.sections, label: `${perf.title} · with tabla` });
      registerDemo(`${base}-flute`, { sections: perf.sections, withTabla: false, label: `${perf.title} · flute only` });
      const total = perf.sections.reduce((a, s) => a + secs(s), 0);
      const raga = RAGAS.find((x) => x.name === perf.raga);
      return `
        <article class="card perf-card reveal">
          <div class="perf-head">
            <div style="flex:1;min-width:240px">
              <div class="meta-row">
                <span class="chip">${esc(perf.form)}</span>
                <span class="chip plain">${esc(perf.raga)}</span>
                <span class="chip plain">${esc(perf.tala)}</span>
                <span class="chip gold">≈ ${fmt(total)}</span>
              </div>
              <h3>${esc(perf.title)}</h3>
              <p class="small muted">${esc(perf.about)}</p>
            </div>
            <div class="perf-actions">
              <button type="button" class="listen-btn solid" data-demo="${base}-tabla"><span class="lb-icon" aria-hidden="true"></span>With tabla</button>
              <button type="button" class="listen-btn" data-demo="${base}-flute"><span class="lb-icon" aria-hidden="true"></span>Flute only</button>
            </div>
          </div>
          ${raga ? `<div class="perf-pakad"><span class="lbl">Pakad</span>${renderNotation(raga.pakad, { compact: true })}</div>` : ""}
          <div class="perf-timeline">
            ${perf.sections.map((s, k) => `<span class="perf-step"><span class="n">${k + 1}</span><b>${esc(s.name)}</b><span class="t">${fmt(secs(s))}</span></span>`).join("")}
          </div>
          ${perf.sections.filter((s) => s.score).length ? `
          <details class="perf-notation">
            <summary>Full notation · all ${perf.sections.length} sections</summary>
            ${perf.sections.map((sec) => `<div class="perf-notation-line">
                <span class="lbl">${esc(sec.name)}</span>
                <div class="notation">${sec.score ? scoreNotation(sec) : phraseNotation(sec.phrase)}</div>
              </div>`).join("")}
          </details>` : ""}
        </article>`;
    }).join("");
  }

  /* =====================================================
     Chrome: nav, reveal, year
     ===================================================== */

  function initNav() {
    const toggle = $(".nav-toggle");
    const links = $(".nav-links");
    if (!toggle || !links) return;
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("a", links).forEach((a) => a.addEventListener("click", () => links.classList.remove("open")));
  }

  function initReveal() {
    const els = $$(".reveal");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -40px 0px" });
    els.forEach((el) => io.observe(el));
  }

  function initYear() {
    $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  /* =====================================================
     boot
     ===================================================== */

  function boot() {
    initNav();
    initDock();
    initKeySelects();
    initProgress();
    initModuleTools();
    $$("[data-fingering-chart]").forEach(initFingeringChart);
    initSwaraGrid();
    initThaats();
    initAlankars();
    initPhraseBuilder();
    initRagas();
    initConfusableRagas();
    initTechniques();
    initTalas();
    initCompositions();
    initGlossary();
    initSettings();
    initAdvanced();
    initFullRagas();
    initPracticeRoom();
    initEarTraining();
    initBpm();
    initReveal();
    initYear();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
