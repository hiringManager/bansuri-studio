/* Sargam Studio UI controller. */
(function () {
  "use strict";
  const SG = window.SG;
  const $ = (id) => document.getElementById(id);

  const state = {
    library: [],
    imported: [],
    filter: "all",
    score: null,
    entry: null,
    selection: "all",
    saPc: 0,
    saMidi: 60,
    scoreSaPc: 0,
    scoreSaMidi: 60,
    transpose: 0,
    instruments: {},
    playing: false,
    pausedBeat: 0,
    currentBeat: 0,
    loop: false,
    speed: 1,
    tempo: 100,
    fx: { reverb: false, reverbMix: 0.3, gate: false, gateRate: 0.5, gateDepth: 0.7 },
    tokenEls: [],
    keyEls: new Map(),
    labelMode: "notes",
    activeKeySig: "",
    listLimit: 160,
    scoreView: "sargam",
    osmd: null,
    sheetLoadId: 0,
    sheetRenderedKey: null,
    keyLocked: false,
    diatonicSteps: 0,
    cursorBeat: 0,
    cursorIndex: -1,
    positions: [],
    sheetNotes: [],
    favourites: new Set(),
    recents: [],
    followSheet: true,
    lastFollow: 0,
    muted: new Set(),
    soloed: new Set(),
    volume: 0.85,
  };

  const engine = new SG.AudioEngine();
  const xmlCache = new Map();
  const importedScores = new Map();
  const MAX_LIST = 160;
  const OFFLINE = location.protocol === "file:" || new URLSearchParams(location.search).has("offline");
  const FAV_KEY = "sargam.favourites";
  const RECENT_KEY = "sargam.recents";
  const VOLUME_KEY = "sargam.volume";
  const hasTag = (entry, tag) => (entry.tags || []).includes(tag);
  const QUICK_FILTERS = [
    { id: "all", label: "All", test: () => true },
    { id: "curated", label: "Curated", test: (e) => String(e.id).startsWith("curated-") },
    { id: "favourites", label: "★ Favourites", test: (e) => state.favourites.has(e.id) },
    { id: "recent", label: "Recent", test: (e) => state.recents.includes(e.id) },
    { id: "christmas", label: "Christmas", test: (e) => hasTag(e, "christmas") || hasTag(e, "holiday") },
    { id: "jigs", label: "Jigs", test: (e) => /jig/i.test(e.title || "") || ((e.time || "").startsWith("6/8") && hasTag(e, "irish")) },
    { id: "jazz", label: "Jazz & ragtime", test: (e) => hasTag(e, "jazz") || hasTag(e, "ragtime") },
    { id: "modernist", label: "Modernist", test: (e) => hasTag(e, "modernist") || hasTag(e, "modern") || hasTag(e, "second viennese school") },
    { id: "irish", label: "Irish", test: (e) => hasTag(e, "irish") },
    { id: "bach", label: "Bach", test: (e) => /bach/i.test(e.composer || "") },
  ];
  const scriptLoads = new Map();

  function loadScript(src) {
    if (scriptLoads.has(src)) return scriptLoads.get(src);
    const promise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptLoads.delete(src);
        script.remove();
        reject(new Error("Could not load " + src));
      };
      document.head.append(script);
    });
    scriptLoads.set(src, promise);
    return promise;
  }

  async function gunzipBase64(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    if (typeof DecompressionStream === "undefined") {
      throw new Error("This browser cannot decompress the offline library - use the local server instead.");
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return await new Response(stream).text();
  }

  // ------------------------------------------------------------------ helpers

  function normalize(text) {
    return (text || "")
      .toString()
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function readStored(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeStored(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      /* private mode or file:// - keep it in memory for this session */
    }
  }

  function updateUrl(pieceId) {
    try {
      const url = new URL(location.href);
      if (pieceId) url.searchParams.set("piece", pieceId);
      else url.searchParams.delete("piece");
      history.replaceState(null, "", url);
    } catch (err) {
      /* file:// may forbid history updates */
    }
  }

  function setLoading(text) {
    const el = $("stageStatus");
    if (!el) return;
    if (text) {
      $("stageStatusText").textContent = text;
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }

  function updateActiveSong() {
    document.querySelectorAll(".song-item").forEach((button) => {
      button.classList.toggle("active", !!state.entry && button.dataset.id === state.entry.id);
    });
  }

  function updateFavouriteButton() {
    const button = $("btnFav");
    if (!button) return;
    const active = !!(state.entry && state.favourites.has(state.entry.id));
    button.setAttribute("aria-pressed", String(active));
    button.classList.toggle("on", active);
    button.disabled = !state.entry || !!state.entry.imported;
  }

  function toggleFavourite() {
    if (!state.entry || state.entry.imported) return;
    const id = state.entry.id;
    if (state.favourites.has(id)) state.favourites.delete(id);
    else state.favourites.add(id);
    writeStored(FAV_KEY, Array.from(state.favourites));
    updateFavouriteButton();
    if (state.filter === "favourites") renderLibrary();
  }

  function rememberRecent(id) {
    if (!id || String(id).startsWith("import-")) return;
    state.recents = [id].concat(state.recents.filter((x) => x !== id)).slice(0, 20);
    writeStored(RECENT_KEY, state.recents);
  }

  function showNotice(message, kind, ms) {
    const host = $("notices");
    if (!host) return;
    const el = document.createElement("div");
    el.className = "notice " + (kind || "info");
    el.textContent = message;
    host.append(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 350);
    }, ms || 6000);
  }

  function allEntries() {
    return state.imported.concat(state.library);
  }

  function pitchedMidis() {
    if (!state.score) return [];
    return state.score.events.filter((ev) => !ev.rest).map((ev) => ev.midi);
  }

  function soundingMidis() {
    if (!state.score) return [];
    return state.score.events.filter((ev) => !ev.rest).map((ev) =>
      ev.midi + ((state.score.parts[ev.partIndex] && state.score.parts[ev.partIndex].playbackTranspose) || 0));
  }

  function recomputeSa() {
    const written = pitchedMidis();
    state.scoreSaMidi = SG.saMidiFor(written, state.scoreSaPc);
    // The Sa selector transposes playback and the piano, but never the score.
    let offset = ((state.saPc - state.scoreSaPc) % 12 + 12) % 12;
    if (offset > 6) offset -= 12;
    state.transpose = offset;
    state.saMidi = SG.saMidiFor(soundingMidis().map((midi) => midi + offset), state.saPc);
  }

  function totalSeconds() {
    if (!state.score) return 0;
    return SG.beatToSec(state.score.tempoMap, state.score.totalBeats) / state.speed;
  }

  function beatSeconds(beat) {
    if (!state.score) return 0;
    return SG.beatToSec(state.score.tempoMap, beat) / state.speed;
  }

  function currentTempo() {
    return state.tempo || 100;
  }

  function baseTempo() {
    return state.score && state.score.tempoMap.length ? state.score.tempoMap[0].bpm : 100;
  }

  function commitTempo(value) {
    const bpm = Math.max(20, Math.min(240, Math.round(Number(value) || 100)));
    const wasPlaying = state.playing;
    const beat = wasPlaying ? engine.positionBeat() : state.pausedBeat;
    if (wasPlaying) pausePlayback();
    state.tempo = bpm;
    state.speed = bpm / baseTempo();
    state.pausedBeat = beat;
    $("tempoRange").value = String(bpm);
    $("tempoValue").textContent = String(bpm);
    engine.setGate(state.fx.gate, state.fx.gateRate, state.fx.gateDepth, bpm);
    renderTransport();
    if (wasPlaying) startPlayback(beat);
  }

  function selectionMatches(partIndex, voice) {
    const sel = state.selection;
    if (sel === "all") return true;
    const match = /^p:(\d+)(?::v:(.+))?$/.exec(sel);
    if (!match) return true;
    return Number(match[1]) === partIndex && (!match[2] || match[2] === voice);
  }

  // ------------------------------------------------------------------ library

  function renderQuickFilters() {
    const host = $("quickFilters");
    host.innerHTML = "";
    for (const filter of QUICK_FILTERS) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = filter.label;
      button.classList.toggle("active", state.filter === filter.id);
      button.setAttribute("aria-pressed", String(state.filter === filter.id));
      button.addEventListener("click", () => {
        state.filter = filter.id;
        state.listLimit = MAX_LIST;
        renderQuickFilters();
        renderLibrary();
      });
      host.append(button);
    }
  }

  function renderLibrary() {
    const query = normalize($("search").value);
    const entries = allEntries();
    const activeFilter = QUICK_FILTERS.find((filter) => filter.id === state.filter) || QUICK_FILTERS[0];
    const filtered = entries.filter((entry) => {
      if (!activeFilter.test(entry)) return false;
      if (!query) return true;
      const haystack = normalize([
        entry.title, entry.composer, entry.key, entry.collection,
        (entry.tags || []).join(" "), (entry.parts || []).join(" "), entry.time,
      ].join(" "));
      return query.split(/\s+/).every((word) => haystack.includes(word));
    });

    $("libCount").textContent = query || state.filter !== "all"
      ? filtered.length.toLocaleString() + " of " + entries.length.toLocaleString() + " pieces"
      : entries.length.toLocaleString() + " pieces";
    state.filtered = filtered;
    $("libHint").textContent = filtered.length > state.listLimit ? "Showing first " + state.listLimit + " - keep typing to narrow." : "";

    const list = $("songList");
    list.innerHTML = "";
    const shown = filtered.slice(0, state.listLimit);
    if (!shown.length) {
      const empty = document.createElement("li");
      empty.className = "song-empty";
      empty.textContent = entries.length
        ? "No pieces match that search."
        : "No library loaded. Import a MusicXML file to begin.";
      list.append(empty);
      return;
    }

    for (const entry of shown) {
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "song-item" + (state.entry && state.entry.id === entry.id ? " active" : "");
      button.dataset.id = entry.id;

      const title = document.createElement("span");
      title.className = "song-title";
      title.textContent = entry.title || "Untitled";
      const meta = document.createElement("span");
      meta.className = "song-meta";
      const bits = [entry.composer || "Anonymous"];
      if (entry.key) bits.push(entry.key);
      if (entry.time) bits.push(entry.time);
      meta.textContent = bits.join(" · ");

      const badges = document.createElement("span");
      badges.className = "song-badges";
      if (entry.voiceCount) {
        const b = document.createElement("span");
        b.textContent = entry.voiceCount + (entry.voiceCount === 1 ? " voice" : " voices");
        badges.append(b);
      }
      if (entry.level) {
        const b = document.createElement("span");
        b.className = "level";
        b.textContent = "L" + entry.level;
        badges.append(b);
      }

      button.append(title, meta, badges);
      li.append(button);
      list.append(li);
    }

    if (filtered.length > state.listLimit) {
      const li = document.createElement("li");
      const more = document.createElement("button");
      more.type = "button";
      more.className = "show-more";
      more.textContent = "Show " + Math.min(MAX_LIST, filtered.length - state.listLimit) + " more";
      more.addEventListener("click", () => {
        state.listLimit += MAX_LIST;
        renderLibrary();
      });
      li.append(more);
      list.append(li);
    }
  }

  async function loadEntry(entry) {
    if (!entry) return;
    if (entry.imported && importedScores.has(entry.id)) {
      adoptScore(importedScores.get(entry.id), entry);
      return;
    }
    setLoading("Loading score…");
    // Let the loading pill paint before the synchronous parse of a big score.
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    try {
      let xml = xmlCache.get(entry.id);
      if (!xml) {
        if (OFFLINE) {
          if (!entry.offlineChunk) throw new Error("This piece is not in the offline pack.");
          await loadScript(entry.offlineChunk);
          const packed = (window.SARGAM_OFFLINE_XML || {})[entry.id];
          if (!packed) throw new Error("Piece missing from its offline chunk.");
          xml = await gunzipBase64(packed);
        } else {
          if (!entry.file) throw new Error("This entry has no MusicXML file.");
          const res = await fetch("library/" + entry.file, { cache: "no-cache" });
          if (!res.ok) throw new Error("HTTP " + res.status + " for library/" + entry.file);
          xml = await res.text();
        }
        xmlCache.set(entry.id, xml);
      }
      const score = SG.parseMusicXML(xml, entry.title);
      adoptScore(score, entry);
    } catch (err) {
      console.error(err);
      showNotice("Could not load “" + (entry.title || "piece") + "”: " + err.message, "error", 8000);
    } finally {
      setLoading(null);
    }
  }

  function adoptScore(score, entry) {
    engine.stop();
    state.playing = false;
    state.pausedBeat = 0;
    state.currentBeat = 0;
    state.score = score;
    state.entry = entry || { id: "import", title: score.title, composer: score.composer };
    state.selection = "all";
    state.diatonicSteps = 0;
    $("diatonicSelect").value = "0";
    state.muted = new Set();
    state.soloed = new Set();
    engine.setMuted(state.muted);
    engine.setSoloed(state.soloed);
    if (!state.keyLocked) state.saPc = score.keyPc;
    state.saPc = ((Math.round(state.saPc) % 12) + 12) % 12;
    state.scoreSaPc = score.keyPc;
    state.tempo = Math.max(20, Math.min(240, Math.round(score.initialTempo || 100)));
    state.speed = state.tempo / (score.tempoMap[0] ? score.tempoMap[0].bpm : state.tempo);
    recomputeSa();
    state.instruments = defaultInstruments(score);
    engine.setInstruments(state.instruments);
    state.cursorBeat = 0;
    state.cursorIndex = -1;
    state.sheetNotes = [];
    refreshPositions();
    state.cursorBeat = state.positions[0] || 0;
    state.cursorIndex = state.positions.length ? 0 : -1;
    renderAll();
    applyCursor(false);
    document.title = (state.entry.title || score.title) + " · Sargam Studio";
    $("stage") && $("stage").scrollTo({ top: 0 });
    updateFavouriteButton();
    updateActiveSong();
    // Keep the list metadata in sync with what the score actually says
    // (e.g. a minor key inferred from a bare key signature).
    if (state.entry && !state.entry.imported && state.entry.id) {
      state.entry.key = score.keyLabel;
      const button = Array.from(document.querySelectorAll(".song-item"))
        .find((item) => item.dataset.id === state.entry.id);
      const meta = button && button.querySelector(".song-meta");
      if (meta) {
        meta.textContent = [state.entry.composer || "Anonymous", state.entry.key, state.entry.time]
          .filter(Boolean).join(" · ");
      }
    }
    if (state.entry.imported) {
      updateUrl(null);
    } else {
      rememberRecent(state.entry.id);
      updateUrl(state.entry.id);
    }
  }

  function defaultInstruments(score) {
    const map = {};
    score.parts.forEach((part, i) => {
      map[i] = guessInstrument(part.name + " " + part.instrumentName);
    });
    return map;
  }

  function guessInstrument(text) {
    const t = normalize(text);
    if (/english horn/.test(t)) return "oboe";
    if (/bassoon|fagott/.test(t)) return "bassoon";
    if (/acoustic bass|electric bass|bass guitar|contrabass|double bass|upright|string bass/.test(t)) return "contrabass";
    if (/cello|violoncello/.test(t)) return "cello";
    if (/viola/.test(t)) return "viola";
    if (/violin|fiddle|string ensemble|pizzicato strings|tremolo strings/.test(t)) return "violin";
    if (/flute|piccolo/.test(t)) return "flute";
    if (/oboe/.test(t)) return "oboe";
    if (/clarinet/.test(t)) return "clarinet";
    if (/trumpet|cornet|brass section/.test(t)) return "trumpet";
    if (/horn/.test(t)) return "horn";
    if (/trombone|tuba/.test(t)) return "trombone";
    if (/timpani|drum|percussion/.test(t)) return "timpani";
    if (/harp/.test(t)) return "harp";
    if (/piano|keyboard|harpsichord|organ|clavier/.test(t)) return "piano";
    if (/soprano/.test(t)) return "flute";
    if (/alto/.test(t)) return "oboe";
    if (/tenor/.test(t)) return "clarinet";
    if (/bass/.test(t)) return "bassoon";
    return "piano";
  }

  // --------------------------------------------------------------- rendering

  function renderAll() {
    renderPieceHeader();
    renderVoiceSelect();
    renderSaSelect();
    renderInstrumentStrip();
    renderSargam();
    renderPiano();
    renderTransport();
    if (state.scoreView === "sheet") renderSheetMusic();
    applyCursor(false);
  }

  function renderPieceHeader() {
    const score = state.score;
    $("pieceTitle").textContent = score ? (state.entry.title || score.title) : "Choose a piece";
    $("pieceComposer").textContent = score
      ? (score.composer || state.entry.composer || "Anonymous")
      : "Search the library or import a MusicXML file.";
    $("pieceSource").textContent = score
      ? (state.entry.imported
        ? (String(state.entry.collection || "").includes("MIDI") ? "Imported MIDI" : "Imported MusicXML")
        : String(state.entry.id || "").startsWith("curated-")
          ? "Curated favourites"
          : String(state.entry.id || "").startsWith("christmas-")
            ? "Christmas carols"
            : "Public-domain corpus")
      : "Sargam Studio";

    const badges = $("pieceBadges");
    badges.innerHTML = "";
    if (!score) return;
    const items = [
      score.keyLabel,
      score.timeSig,
      Math.round(score.initialTempo) + " bpm",
      score.parts.length + (score.parts.length === 1 ? " part" : " parts"),
      score.voiceCount + (score.voiceCount === 1 ? " voice" : " voices"),
      score.noteCount + " notes",
    ];
    items.forEach((text) => {
      const span = document.createElement("span");
      span.className = "badge";
      span.textContent = text;
      badges.append(span);
    });
    if (state.transpose) {
      const span = document.createElement("span");
      span.className = "badge badge-transpose";
      span.textContent = "transposed " + (state.transpose > 0 ? "+" : "") + state.transpose;
      badges.append(span);
    }
    if (state.diatonicSteps) {
      const span = document.createElement("span");
      span.className = "badge badge-transpose";
      span.textContent = "diatonic " + (state.diatonicSteps > 0 ? "+" : "") + state.diatonicSteps;
      badges.append(span);
    }
  }

  function renderVoiceSelect() {
    const select = $("voiceSelect");
    select.innerHTML = "";
    if (!state.score) {
      select.disabled = true;
      return;
    }
    select.disabled = false;
    select.append(new Option("All voices · full score", "all"));
    state.score.parts.forEach((part, index) => {
      select.append(new Option(part.name + (part.voices.length > 1 ? " · all voices" : ""), "p:" + index));
      if (part.voices.length > 1) {
        part.voices.forEach((voice) => {
          select.append(new Option(part.name + " · " + voice.name, "p:" + index + ":v:" + voice.id));
        });
      }
    });
    select.value = state.selection;
    if (select.value !== state.selection) {
      state.selection = "all";
      select.value = "all";
    }
  }

  function renderInstrumentStrip() {
    const strip = $("partInstruments");
    strip.innerHTML = "";
    if (!state.score) return;
    state.score.parts.forEach((part, index) => {
      const chip = document.createElement("div");
      chip.className = "part-chip";
      const name = document.createElement("span");
      name.className = "part-name";
      name.textContent = part.name;
      name.title = part.name +
        (part.playbackTranspose ? " · sounds " + (part.playbackTranspose > 0 ? "+" : "") + part.playbackTranspose + " semitones" : "") +
        (part.voices.length > 1 ? " · " + part.voices.length + " voices" : "");
      const select = document.createElement("select");
      select.dataset.part = String(index);
      select.setAttribute("aria-label", "Instrument for " + part.name);
      let group = null;
      let groupName = null;
      for (const inst of SG.INSTRUMENTS) {
        if (inst.group !== groupName) {
          groupName = inst.group;
          group = document.createElement("optgroup");
          group.label = groupName;
          select.append(group);
        }
        group.append(new Option(inst.label, inst.id));
      }
      select.value = state.instruments[index] || "piano";
      select.addEventListener("change", () => {
        state.instruments[index] = select.value;
        engine.setInstruments(state.instruments);
        renderSargamTrackHeads();
      });
      chip.append(name, select, partToggle("M", "mute", index, part.name), partToggle("S", "solo", index, part.name));
      strip.append(chip);
    });
  }

  function partToggle(label, kind, index, partName) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mini-toggle";
    button.dataset[kind] = String(index);
    button.textContent = label;
    const set = kind === "mute" ? state.muted : state.soloed;
    button.setAttribute("aria-pressed", String(set.has(index)));
    button.title = (kind === "mute" ? "Mute " : "Solo ") + partName;
    button.addEventListener("click", () => {
      if (set.has(index)) set.delete(index);
      else set.add(index);
      button.setAttribute("aria-pressed", String(set.has(index)));
      engine.setMuted(state.muted);
      engine.setSoloed(state.soloed);
      if (state.playing) {
        const beat = engine.positionBeat();
        pausePlayback();
        startPlayback(beat);
      } else {
        updateHighlights(state.currentBeat);
      }
    });
    return button;
  }

  function renderSargamTrackHeads() {
    document.querySelectorAll(".track-head .track-instrument").forEach((el) => {
      const part = Number(el.dataset.part);
      const inst = SG.getInstrument(state.instruments[part] || "piano");
      el.textContent = inst.label;
    });
  }

  // ------------------------------------------------------------------ sheet

  const MAJOR_FIFTHS_BY_PC = [
    [0], [-5, 7], [2], [-3], [4], [-1], [6, -6], [1], [-4], [3], [-2], [5, -7],
  ];

  function fifthsForTonic(pc, mode, preferFlats) {
    const majorPc = mode === "minor" ? (pc + 3) % 12 : pc;
    const candidates = MAJOR_FIFTHS_BY_PC[((majorPc % 12) + 12) % 12] || [0];
    if (candidates.length === 1) return candidates[0];
    const flats = candidates.filter((f) => f < 0);
    const sharps = candidates.filter((f) => f >= 0);
    if (preferFlats && flats.length) return flats[0];
    if (!preferFlats && sharps.length) return sharps[0];
    return candidates.reduce((a, b) => (Math.abs(a) <= Math.abs(b) ? a : b));
  }

  const STEP_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  function writePitch(doc, pitch, step, alter, octave) {
    pitch.querySelector("step").textContent = step;
    const octaveEl = pitch.querySelector("octave");
    let alterEl = pitch.querySelector("alter");
    if (alter) {
      if (!alterEl) {
        alterEl = doc.createElement("alter");
        pitch.insertBefore(alterEl, octaveEl);
      }
      alterEl.textContent = String(alter);
    } else if (alterEl) {
      alterEl.remove();
    }
    octaveEl.textContent = String(octave);
  }

  /* Transpose a MusicXML document so the sheet view matches the Playback key. */
  function transposeMusicXML(xml, semitones, targetFifths, originalFifths) {
    if (!semitones) return xml;
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.querySelector("parsererror")) return xml;
    for (const pitch of doc.querySelectorAll("pitch")) {
      const stepEl = pitch.querySelector("step");
      const octaveEl = pitch.querySelector("octave");
      if (!stepEl || !octaveEl) continue;
      const step = stepEl.textContent.trim();
      if (!(step in STEP_SEMITONES)) continue;
      const alterEl = pitch.querySelector("alter");
      const alter = alterEl ? parseInt(alterEl.textContent, 10) || 0 : 0;
      const octave = parseInt(octaveEl.textContent, 10);
      const midi = 12 * (octave + 1) + STEP_SEMITONES[step] + alter + semitones;
      const spelled = /^([A-G])([#b]{0,2})(-?\d+)$/.exec(SG.spellMidi(midi, targetFifths));
      if (!spelled) continue;
      const newAlter = spelled[2] === "##" ? 2 : spelled[2] === "#" ? 1
        : spelled[2] === "bb" ? -2 : spelled[2] === "b" ? -1 : 0;
      writePitch(doc, pitch, spelled[1], newAlter, spelled[3]);
    }
    /*
     * Shift every key signature by the same number of fifths as the main key,
     * so internal modulations survive the transposition instead of being
     * flattened onto the target key.
     */
    const delta = targetFifths - (originalFifths || 0);
    doc.querySelectorAll("key > fifths").forEach((el) => {
      const value = parseInt(el.textContent, 10) || 0;
      el.textContent = String(Math.max(-7, Math.min(7, value + delta)));
    });
    return new XMLSerializer().serializeToString(doc);
  }

  /* Move notes by scale degrees within the current key (MuseScore-style). */
  function stepTransposeMusicXML(xml, steps, fifths, mode) {
    if (!steps) return xml;
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.querySelector("parsererror")) return xml;
    for (const pitch of doc.querySelectorAll("pitch")) {
      const stepEl = pitch.querySelector("step");
      const octaveEl = pitch.querySelector("octave");
      if (!stepEl || !octaveEl) continue;
      const step = stepEl.textContent.trim();
      if (!(step in STEP_SEMITONES)) continue;
      const alterEl = pitch.querySelector("alter");
      const alter = alterEl ? parseInt(alterEl.textContent, 10) || 0 : 0;
      const octave = parseInt(octaveEl.textContent, 10);
      const midi = 12 * (octave + 1) + STEP_SEMITONES[step] + alter;
      const shifted = SG.diatonicTranspose(midi, { step, alter, octave }, fifths, fifths, mode, steps);
      writePitch(doc, pitch, shifted.step, shifted.alter, shifted.octave);
    }
    return new XMLSerializer().serializeToString(doc);
  }

  function setScoreView(view) {
    state.scoreView = view;
    document.querySelectorAll(".view-switch button").forEach((button) => {
      const active = button.dataset.view === view;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    $("sargamScore").hidden = view !== "sargam";
    $("sheetScore").hidden = view !== "sheet";
    $("btnFollow").hidden = view !== "sheet";
    if (view === "sheet") renderSheetMusic();
    else applyCursor(false);
  }

  async function renderSheetMusic() {
    const host = $("sheetScore");
    if (!state.score || !state.entry) return;
    // Any earlier in-flight engraving is superseded, cached or not.
    const requestId = ++state.sheetLoadId;
    if (state.score.format === "midi") {
      state.osmd = null;
      state.sheetRenderedKey = null;
      host.innerHTML = '<div class="empty-score"><div class="empty-glyph">♬</div>' +
        "<p>Sheet music view needs MusicXML - this score came from MIDI.</p>" +
        '<p class="muted small">The Sargam view still works.</p></div>';
      return;
    }
    const cacheKey = [state.entry.id, state.transpose, state.diatonicSteps, state.saPc].join("|");
    if (state.osmd && state.sheetRenderedKey === cacheKey) {
      // Nothing changed since this sheet was engraved: keep it.
      if (!state.sheetNotes.length || !document.contains(state.sheetNotes[0].head)) indexSheetNotes();
      applyCursor(false);
      return;
    }
    const original = xmlCache.get(state.entry.id);
    if (!original) {
      host.innerHTML = '<div class="osmd-error">The original MusicXML for this piece is not cached.</div>';
      return;
    }
    let xml = original;
    if (state.transpose) xml = transposeMusicXML(xml, state.transpose, targetFifths(), state.score.fifths);
    if (state.diatonicSteps) xml = stepTransposeMusicXML(xml, state.diatonicSteps, targetFifths(), state.score.mode);
    setLoading("Engraving sheet music…");
    try {
      if (!window.opensheetmusicdisplay) await loadScript("vendor/opensheetmusicdisplay.min.js");
      if (requestId !== state.sheetLoadId) return;
      if (!state.osmd) {
        host.innerHTML = "";
        state.osmd = new window.opensheetmusicdisplay.OpenSheetMusicDisplay(host, {
          autoResize: false,
          backend: "svg",
          drawTitle: false,
          drawSubtitle: false,
          drawComposer: false,
          drawLyricist: false,
          drawPartNames: false,
          drawPartAbbreviations: false,
          drawMeasureNumbers: true,
        });
      }
      await state.osmd.load(xml);
      if (requestId !== state.sheetLoadId) return;
      state.osmd.render();
      state.sheetRenderedKey = cacheKey;
      indexSheetNotes();
      applyCursor(false);
    } catch (err) {
      console.error(err);
      state.osmd = null;
      state.sheetRenderedKey = null;
      host.innerHTML = '<div class="osmd-error">Could not engrave this score: ' +
        (err && err.message ? err.message : err) + "</div>";
    } finally {
      if (requestId === state.sheetLoadId) setLoading(null);
    }
  }

  /* Index rendered noteheads so clicks and the cursor can find them.
   * Heads are paired with notes by their engraved y position, not by OSMD's
   * note index, which does not line up for every chord member. */
  function indexSheetNotes() {
    state.sheetNotes = [];
    const osmd = state.osmd;
    if (!osmd || !osmd.GraphicSheet) return;
    const fallbackMeasures = state.score && state.score.parts[0] ? state.score.parts[0].measures : [];
    const byStave = new Map();

    osmd.GraphicSheet.MeasureList.forEach((row, measureIndex) => {
      row.forEach((measure) => {
        if (!measure || !measure.staffEntries) return;
        measure.staffEntries.forEach((staffEntry) => {
          staffEntry.graphicalVoiceEntries.forEach((voiceEntry) => {
            voiceEntry.notes.forEach((gNote) => {
              const source = gNote.sourceNote;
              if (!source || source.isRestFlag || !source.Pitch) return;
              const vf = gNote.vfnote;
              if (!vf || !vf[0] || !vf[0].attrs || !vf[0].attrs.el) return;
              const stave = vf[0].attrs.el;
              let beat = source.getAbsoluteTimestamp ? source.getAbsoluteTimestamp().RealValue : null;
              if (beat == null && fallbackMeasures[measureIndex]) beat = fallbackMeasures[measureIndex].start;
              if (!byStave.has(stave)) byStave.set(stave, []);
              byStave.get(stave).push({
                midi: source.Pitch.halfTone + 12,
                beat,
                y: gNote.PositionAndShape ? gNote.PositionAndShape.AbsolutePosition.y * 10 : null,
                index: vf[1] || 0,
              });
            });
          });
        });
      });
    });

    for (const [stave, notes] of byStave) {
      const heads = Array.from(stave.querySelectorAll("g.vf-notehead"));
      const headY = (head) => {
        const path = head.querySelector("path");
        const match = path ? /^M\s*(-?[\d.]+)[ ,](-?[\d.]+)/.exec(path.getAttribute("d") || "") : null;
        return match ? Number(match[2]) : null;
      };
      const ys = heads.map(headY);
      const used = new Set();
      for (const note of notes) {
        let best = -1;
        let bestDist = 2.5; // tenths
        if (note.y != null) {
          ys.forEach((y, i) => {
            if (used.has(i) || y == null) return;
            const dist = Math.abs(y - note.y);
            if (dist < bestDist) {
              bestDist = dist;
              best = i;
            }
          });
        }
        if (best < 0 && !used.has(note.index) && heads[note.index]) best = note.index;
        if (best < 0) continue; // a duplicate pitch sharing one notehead
        used.add(best);
        const head = heads[best];
        head.dataset.noteMidi = String(note.midi);
        if (note.beat != null) head.dataset.noteBeat = String(note.beat);
        state.sheetNotes.push({ head, beat: note.beat, midi: note.midi, playing: false });
      }
    }
  }

  function sheetNoteAt(head) {
    return state.sheetNotes.find((note) => note.head === head) || null;
  }

  // ------------------------------------------------------------------ sargam

  function sargamText() {
    if (!state.score) return "";
    const lines = [];
    const title = state.entry && state.entry.title ? state.entry.title : state.score.title;
    lines.push(title + (state.score.composer ? " - " + state.score.composer : ""));
    const saName = SG.keyLabel(state.score.fifths, state.score.mode).split(" ")[0];
    lines.push("Sa " + saName + " (written key " + state.score.keyLabel + ")");
    for (const track of buildTracks()) {
      lines.push("");
      lines.push(track.label);
      const byMeasure = new Map();
      for (const ev of track.events) {
        if (!byMeasure.has(ev.measure)) byMeasure.set(ev.measure, []);
        byMeasure.get(ev.measure).push(ev);
      }
      const measures = [];
      for (const [measure, evs] of Array.from(byMeasure.entries()).sort((a, b) => a[0] - b[0])) {
        const groups = [];
        for (const ev of evs.slice().sort((a, b) => a.startBeat - b.startBeat || b.midi - a.midi)) {
          const last = groups[groups.length - 1];
          if (last && Math.abs(last.start - ev.startBeat) < 1e-6 && Math.abs(last.dur - ev.durBeats) < 1e-6) {
            last.notes.push(ev);
          } else {
            groups.push({ start: ev.startBeat, dur: ev.durBeats, notes: [ev] });
          }
        }
        const text = groups.map((group) => group.notes.slice()
          .sort((a, b) => b.midi - a.midi)
          .map((note) => {
            const s = SG.toSargam(sargamMidi(note), state.scoreSaMidi);
            const dots = s.octave > 0 ? "'".repeat(Math.min(2, s.octave))
              : s.octave < 0 ? ",".repeat(Math.min(2, -s.octave)) : "";
            return s.token + dots;
          }).join("/")).join(" ");
        measures.push("m" + measure + ": " + text);
      }
      lines.push(measures.join(" | "));
    }
    return lines.join("\n");
  }

  async function copySargam() {
    const text = sargamText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showNotice("Sargam copied to the clipboard.", "info", 3000);
    } catch (err) {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      area.remove();
      showNotice(ok ? "Sargam copied to the clipboard." : "Could not copy automatically.",
        ok ? "info" : "warn", 3000);
    }
  }

  function buildTracks() {
    const score = state.score;
    const tracks = [];
    if (!score) return tracks;

    function push(part, voiceId, label) {
      const events = part.events.filter((ev) => ev.voice === voiceId);
      if (!events.length) return;
      tracks.push({ part, voice: voiceId, label, events });
    }

    if (state.selection === "all") {
      score.parts.forEach((part) => {
        const voices = part.voices.filter((v) => part.events.some((ev) => ev.voice === v.id));
        voices.forEach((voice) => {
          push(part, voice.id, part.name + (voices.length > 1 ? " · " + voice.name : ""));
        });
      });
    } else {
      const match = /^p:(\d+)(?::v:(.+))?$/.exec(state.selection);
      if (match) {
        const part = score.parts[Number(match[1])];
        if (part) {
          if (match[2]) {
            const voice = part.voices.find((v) => v.id === match[2]);
            push(part, match[2], part.name + (voice ? " · " + voice.name : ""));
          } else {
            part.voices.forEach((voice) => {
              push(part, voice.id, part.name + (part.voices.length > 1 ? " · " + voice.name : ""));
            });
          }
        }
      }
    }
    return tracks;
  }

  function renderSargam() {
    const host = $("sargamScore");
    host.innerHTML = "";
    state.tokenEls = [];
    if (!state.score) {
      host.innerHTML = '<div class="empty-score"><div class="empty-glyph">♬</div>' +
        "<p>Pick a piece from the library, or import MusicXML.</p>" +
        '<p class="muted small">Tip: press <kbd>/</kbd> to search.</p></div>';
      return;
    }
    const allTracks = buildTracks();
    const tracks = allTracks.slice(0, 10);
    if (!tracks.length) {
      host.innerHTML = '<div class="empty-score"><p>No notes in this selection.</p></div>';
      return;
    }
    for (const track of tracks) host.append(trackElement(track));
    const hiddenTracks = allTracks.length - tracks.length;
    if (hiddenTracks > 0) {
      const hint = document.createElement("p");
      hint.className = "track-hint";
      hint.textContent = "Showing " + tracks.length + " of " + allTracks.length +
        " voices. Pick a part in Voice to see the rest.";
      host.append(hint);
    }
    state.tokenEls = Array.from(host.querySelectorAll(".sg-token")).map((el) => ({
      el,
      start: Number(el.dataset.start),
      end: Number(el.dataset.end),
      part: Number(el.dataset.part),
      voice: el.dataset.voice,
      on: false,
    }));
  }

  function trackElement(track) {
    const wrap = document.createElement("div");
    wrap.className = "track";

    const head = document.createElement("div");
    head.className = "track-head";
    const label = document.createElement("span");
    label.className = "track-label";
    label.textContent = track.label;
    const inst = document.createElement("span");
    inst.className = "track-instrument";
    inst.dataset.part = String(track.part.index);
    inst.textContent = SG.getInstrument(state.instruments[track.part.index] || "piano").label;
    head.append(label, inst);
    wrap.append(head);

    const measuresHost = document.createElement("div");
    measuresHost.className = "measures";

    const byMeasure = new Map();
    for (const ev of track.events) {
      if (!byMeasure.has(ev.measure)) byMeasure.set(ev.measure, []);
      byMeasure.get(ev.measure).push(ev);
    }

    let gapStart = null;
    const flushGap = (end) => {
      if (gapStart == null) return;
      const gap = document.createElement("span");
      gap.className = "measure-gap";
      gap.textContent = gapStart === end ? "m. " + gapStart : "m. " + gapStart + "–" + end;
      measuresHost.append(gap);
      gapStart = null;
    };

    for (let m = 1; m <= state.score.measures; m++) {
      const events = byMeasure.get(m);
      if (!events || !events.length) {
        if (gapStart == null) gapStart = m;
        continue;
      }
      flushGap(m - 1);
      measuresHost.append(measureElement(events, m, track));
    }
    if (gapStart != null) flushGap(state.score.measures);

    wrap.append(measuresHost);
    return wrap;
  }

  function measureElement(events, measureNo, track) {
    const part = track.part;
    const span = part.measures[measureNo - 1] || {
      start: Math.min(...events.map((ev) => ev.startBeat)),
      beats: Math.max(...events.map((ev) => ev.startBeat + ev.durBeats)) - Math.min(...events.map((ev) => ev.startBeat)),
    };
    const sorted = events.slice().sort((a, b) => a.startBeat - b.startBeat || b.midi - a.midi);
    const groups = [];
    for (const ev of sorted) {
      const last = groups[groups.length - 1];
      if (last && Math.abs(last.start - ev.startBeat) < 1e-6 && Math.abs(last.dur - ev.durBeats) < 1e-6) {
        last.notes.push(ev);
      } else {
        groups.push({ start: ev.startBeat, dur: ev.durBeats, notes: [ev] });
      }
    }

    const el = document.createElement("div");
    el.className = "measure";
    const no = document.createElement("span");
    no.className = "mno";
    no.textContent = measureNo;
    const notesHost = document.createElement("div");
    notesHost.className = "mnotes";
    const width = Math.min(470, Math.max(132, span.beats * 36, groups.length * 28));
    notesHost.style.width = width + "px";

    let cursor = span.start;
    for (const group of groups) {
      const gap = group.start - cursor;
      if (gap > 0.01) {
        const spacer = document.createElement("span");
        spacer.className = "rhythm-gap";
        spacer.style.flex = gap + " 1 0";
        notesHost.append(spacer);
      }
      const token = document.createElement("span");
      token.className = "sg-token";
      token.dataset.start = group.start.toFixed(4);
      token.dataset.end = (group.start + group.dur).toFixed(4);
      token.dataset.part = String(part.index);
      token.dataset.voice = track.voice;
      token.style.flex = group.dur + " 1 0";

      const stack = document.createElement("span");
      stack.className = "sg-stack";
      group.notes
        .slice()
        .sort((a, b) => b.midi - a.midi)
        .forEach((note) => {
          const midi = sargamMidi(note);
          const s = SG.toSargam(midi, state.scoreSaMidi);
          const spanEl = document.createElement("span");
          spanEl.className = "sg-note" + (s.komal ? " komal" : "") + (s.tivra ? " tivra" : "");
          spanEl.dataset.oct = String(Math.max(-2, Math.min(2, s.octave)));
          spanEl.title = s.full + " · " + SG.spellMidi(midi, state.score.fifths) +
            (s.octave ? " (octave " + s.octave + ")" : "");
          const dot = document.createElement("i");
          dot.className = "oct";
          spanEl.append(dot, document.createTextNode(s.token));
          stack.append(spanEl);
        });
      token.append(stack);
      notesHost.append(token);
      cursor = group.start + group.dur;
    }

    const tail = span.start + span.beats - cursor;
    if (tail > 0.01) {
      const spacer = document.createElement("span");
      spacer.className = "rhythm-gap";
      spacer.style.flex = tail + " 1 0";
      notesHost.append(spacer);
    }

    el.append(no, notesHost);
    return el;
  }

  // ------------------------------------------------------------------ piano

  function isBlack(midi) {
    const pc = ((midi % 12) + 12) % 12;
    return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
  }

  function pianoRange() {
    let low = 48;
    let high = 83;
    if (state.score) {
      let lo = 127;
      let hi = 0;
      for (const ev of state.score.events) {
        if (ev.rest) continue;
        const midi = shiftedMidi(ev);
        lo = Math.min(lo, midi);
        hi = Math.max(hi, midi);
      }
      if (hi >= lo) {
        low = lo;
        high = hi;
      }
    }
    low = Math.max(21, Math.floor(low / 12) * 12);
    high = Math.min(108, Math.ceil((high + 1) / 12) * 12 - 1);
    if (high - low < 24) {
      const center = Math.round((low + high) / 2);
      low = Math.max(21, Math.floor((center - 12) / 12) * 12);
      high = Math.min(108, low + 36);
    }
    return { low, high };
  }

  function renderPiano() {
    const host = $("piano");
    host.innerHTML = "";
    state.keyEls = new Map();
    state.activeKeySig = "";
    const { low, high } = pianoRange();
    const whites = [];
    for (let midi = low; midi <= high; midi++) if (!isBlack(midi)) whites.push(midi);
    const whiteIndex = new Map(whites.map((midi, i) => [midi, i]));
    const keyWidth = 46;
    host.style.width = whites.length * keyWidth + "px";

    function addKey(midi, kind, left, width) {
      const key = document.createElement("button");
      key.type = "button";
      key.className = "pkey " + kind;
      key.dataset.midi = String(midi);
      key.style.left = left + "px";
      key.style.width = width + "px";
      const spelled = SG.spellMidi(midi, state.score ? state.score.fifths : 0);
      key.setAttribute("aria-label", spelled);
      const labels = document.createElement("span");
      labels.className = "key-labels";
      const sargam = document.createElement("span");
      sargam.className = "k-sargam";
      sargam.innerHTML = SG.sargamHTML(midi, state.saMidi, null, spelled);
      const name = document.createElement("span");
      name.className = "k-note";
      name.textContent = spelled;
      labels.append(sargam, name);
      key.append(labels);
      host.append(key);
      if (!state.keyEls.has(midi)) state.keyEls.set(midi, []);
      state.keyEls.get(midi).push(key);
    }

    whites.forEach((midi, i) => addKey(midi, "white", i * keyWidth, keyWidth));
    for (let midi = low; midi <= high; midi++) {
      if (!isBlack(midi)) continue;
      let below = midi - 1;
      while (below >= low && isBlack(below)) below--;
      const idx = whiteIndex.get(below);
      if (idx == null) continue;
      addKey(midi, "black", (idx + 1) * keyWidth - keyWidth * 0.32, keyWidth * 0.64);
    }
    host.dataset.labels = state.labelMode;
  }

  function setPianoActive(midis) {
    const sig = Array.from(midis).sort((a, b) => a - b).join(",");
    if (sig === state.activeKeySig) return;
    state.activeKeySig = sig;
    for (const [midi, keys] of state.keyEls) {
      const on = midis.has(midi);
      for (const key of keys) key.classList.toggle("active", on);
    }
    const sorted = Array.from(midis).sort((a, b) => a - b);
    if (sorted.length) {
      const midi = sorted[sorted.length - 1];
      const s = SG.toSargam(midi, state.saMidi);
      $("keyReadout").textContent = SG.spellMidi(midi, state.score ? state.score.fifths : 0) + " · " + s.full;
    } else {
      $("keyReadout").textContent = "Ready";
    }
  }

  function preview(midi, instrumentId) {
    engine.preview(midi, instrumentId || state.instruments[0] || "piano");
    const s = SG.toSargam(midi, state.saMidi);
    $("keyReadout").textContent = SG.spellMidi(midi, state.score ? state.score.fifths : 0) + " · " + s.full;
    const keys = state.keyEls.get(midi) || [];
    keys.forEach((key) => {
      key.classList.add("hit");
      setTimeout(() => key.classList.remove("hit"), 160);
    });
  }

  // ------------------------------------------------------- transpose helpers

  function targetFifths() {
    const mode = state.score ? state.score.mode : "major";
    return fifthsForTonic(state.saPc, mode, state.score ? state.score.fifths < 0 : false);
  }

  function shiftedMidi(note) {
    if (!state.score) return note.midi;
    const part = state.score.parts[note.partIndex];
    const midi = note.midi + state.transpose + (part && part.playbackTranspose ? part.playbackTranspose : 0);
    return SG.diatonicMidi(midi, targetFifths(), state.score.mode, state.diatonicSteps);
  }

  /* Sargam display: diatonic transposition applies, Playback key does not. */
  function sargamMidi(note) {
    if (!state.score) return note.midi;
    return SG.diatonicMidi(note.midi, state.score.fifths, state.score.mode, state.diatonicSteps);
  }

  // ---------------------------------------------------------- note cursor

  function refreshPositions() {
    state.positions = [];
    if (!state.score) return;
    const seen = new Set();
    for (const ev of state.score.events) {
      if (ev.rest) continue;
      if (!selectionMatches(ev.partIndex, ev.voice)) continue;
      seen.add(Math.round(ev.startBeat * 1000) / 1000);
    }
    state.positions = Array.from(seen).sort((a, b) => a - b);
  }

  function nearestPositionIndex(beat) {
    const arr = state.positions;
    if (!arr.length) return -1;
    let lo = 0;
    let hi = arr.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid] < beat) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0 && Math.abs(arr[lo - 1] - beat) <= Math.abs(arr[lo] - beat)) return lo - 1;
    return lo;
  }

  function syncCursor(beat) {
    const index = nearestPositionIndex(beat);
    state.cursorIndex = index;
    state.cursorBeat = index >= 0 ? state.positions[index] : beat;
  }

  function applyCursor(scroll) {
    // OSMD may replace its SVG after our indexing (auto-resize), so refresh
    // only when the cached index no longer points into the page.
    if (state.scoreView === "sheet" && state.osmd &&
      (!state.sheetNotes.length || !document.contains(state.sheetNotes[0].head))) {
      indexSheetNotes();
    }
    for (const token of state.tokenEls) {
      token.el.classList.toggle("cursor", Math.abs(token.start - state.cursorBeat) < 0.06);
    }
    let firstHead = null;
    for (const note of state.sheetNotes) {
      const on = note.beat != null && Math.abs(note.beat - state.cursorBeat) < 0.06;
      note.head.classList.toggle("cursor", on);
      if (on && !firstHead) firstHead = note.head;
    }
    if (!scroll) return;
    const target = state.scoreView === "sheet" ? firstHead : document.querySelector(".sg-token.cursor");
    if (target && target.scrollIntoView) target.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function setCursorBeat(beat, scroll) {
    if (beat == null || !state.score) return;
    state.cursorBeat = beat;
    state.cursorIndex = nearestPositionIndex(beat);
    state.pausedBeat = Math.max(0, Math.min(beat, state.score.totalBeats - 0.01));
    state.currentBeat = state.pausedBeat;
    updateProgress(state.pausedBeat);
    renderTransport();
    applyCursor(scroll !== false);
    updateHighlights(state.pausedBeat);
  }

  function positionIndexInDirection(beat, direction) {
    const arr = state.positions;
    if (!arr.length) return -1;
    let lo = 0;
    let hi = arr.length - 1;
    let answer = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (direction > 0) {
        if (arr[mid] > beat + 0.001) { answer = mid; hi = mid - 1; }
        else lo = mid + 1;
      } else {
        if (arr[mid] < beat - 0.001) { answer = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
    }
    return answer;
  }

  function stepCursor(direction) {
    if (!state.score) return;
    if (!state.positions.length) refreshPositions();
    if (!state.positions.length) return;
    const from = state.cursorBeat != null ? state.cursorBeat : state.pausedBeat;
    const index = positionIndexInDirection(from, direction);
    if (index < 0) return;
    const beat = state.positions[index];
    const wasPlaying = state.playing;
    if (wasPlaying) pausePlayback();
    setCursorBeat(beat);
    if (wasPlaying) startPlayback(beat);
    else auditionBeat(beat);
  }

  /* Play every note that starts at this beat, with its part's instrument. */
  function auditionBeat(beat) {
    if (!state.score || beat == null) return;
    const notes = state.score.events.filter((ev) =>
      !ev.rest && Math.abs(ev.startBeat - beat) < 0.06 &&
      selectionMatches(ev.partIndex, ev.voice));
    if (!notes.length) return;
    notes.sort((a, b) => shiftedMidi(a) - shiftedMidi(b));
    for (const ev of notes.slice(0, 10)) {
      preview(shiftedMidi(ev), state.instruments[ev.partIndex]);
    }
  }

  function setDiatonicSteps(steps) {
    if (state.diatonicSteps === steps) return;
    state.diatonicSteps = steps;
    $("diatonicSelect").value = String(steps);
    const wasPlaying = state.playing;
    const beat = wasPlaying ? engine.positionBeat() : state.pausedBeat;
    if (wasPlaying) pausePlayback();
    renderSargam();
    renderPiano();
    renderPieceHeader();
    if (state.scoreView === "sheet") renderSheetMusic();
    applyCursor(false);
    if (wasPlaying) startPlayback(beat);
    else updateHighlights(beat);
  }

  function setKeyLock(locked) {
    state.keyLocked = !!locked;
    const button = $("btnKeyLock");
    button.setAttribute("aria-pressed", String(state.keyLocked));
    button.title = state.keyLocked
      ? "Playback key locked - it stays when you load another piece"
      : "Keep this playback key when loading other pieces";
  }

  // --------------------------------------------------------------- transport

  function renderTransport() {
    const play = $("btnPlay");
    play.dataset.state = state.playing ? "playing" : "paused";
    play.setAttribute("aria-label", state.playing ? "Pause" : "Play");
    play.title = state.playing ? "Pause (Space)" : "Play (Space)";
    $("btnLoop").setAttribute("aria-pressed", String(state.loop));
    $("btnLoop").classList.toggle("on", state.loop);
    $("tempoRange").value = String(Math.round(state.tempo));
    $("tempoValue").textContent = String(Math.round(state.tempo));
    const hasScore = !!state.score;
    $("btnPlay").disabled = !hasScore;
    $("btnStop").disabled = !hasScore;
    $("timeTotal").textContent = SG.formatTime(totalSeconds());
    $("timeNow").textContent = SG.formatTime(beatSeconds(state.currentBeat));
    const pct = state.score ? Math.min(100, (state.currentBeat / state.score.totalBeats) * 100) : 0;
    $("progressFill").style.width = pct + "%";
    $("btnLoop").disabled = !hasScore;
    $("tempoRange").disabled = !hasScore;
  }

  function updateProgress(beat) {
    state.currentBeat = beat;
    $("timeNow").textContent = SG.formatTime(beatSeconds(beat));
    const pct = state.score ? Math.min(100, (beat / state.score.totalBeats) * 100) : 0;
    $("progressFill").style.width = pct + "%";
  }

  function startPlayback(fromBeat) {
    if (!state.score) return;
    const from = Math.max(0, Math.min(fromBeat || 0, state.score.totalBeats - 0.01));
    syncCursor(from);
    applyCursor(false);
    state.playing = true;
    engine.onEnded = handleEnded;
    engine.play(state.score, {
      selection: state.selection,
      instruments: state.instruments,
      loop: state.loop,
      speed: state.speed,
      fromBeat: from,
      transpose: (note) => shiftedMidi(note) - note.midi,
    });
    engine.setReverb(state.fx.reverb, state.fx.reverbMix);
    engine.setGate(state.fx.gate, state.fx.gateRate, state.fx.gateDepth, currentTempo());
    renderTransport();
    requestAnimationFrame(uiTick);
  }

  function pausePlayback() {
    if (!state.playing) return;
    state.pausedBeat = engine.positionBeat();
    engine.stop();
    state.playing = false;
    syncCursor(state.pausedBeat);
    applyCursor(false);
    updateHighlights(state.pausedBeat);
    updateProgress(state.pausedBeat);
    renderTransport();
  }

  function stopPlayback() {
    engine.stop();
    state.playing = false;
    state.pausedBeat = 0;
    state.currentBeat = 0;
    state.cursorBeat = state.positions[0] || 0;
    state.cursorIndex = state.positions.length ? 0 : -1;
    applyCursor(false);
    clearHighlights();
    renderTransport();
  }

  function handleEnded() {
    state.playing = false;
    state.pausedBeat = 0;
    state.currentBeat = 0;
    clearHighlights();
    renderTransport();
  }

  function togglePlay() {
    if (!state.score) return;
    if (state.playing) {
      pausePlayback();
    } else {
      const from = state.pausedBeat >= state.score.totalBeats - 0.02 ? 0 : state.pausedBeat;
      startPlayback(from);
    }
  }

  function uiTick() {
    if (!state.playing) return;
    const beat = engine.positionBeat();
    updateProgress(beat);
    updateHighlights(beat);
    requestAnimationFrame(uiTick);
  }

  function partAudible(partIndex) {
    if (state.muted.has(partIndex)) return false;
    if (state.soloed.size && !state.soloed.has(partIndex)) return false;
    return true;
  }

  function updateHighlights(beat) {
    if (!state.score) return;
    const activeMidis = new Set();
    const active = [];
    for (const ev of state.score.events) {
      if (ev.rest) continue;
      if (beat >= ev.startBeat - 1e-6 && beat < ev.startBeat + ev.durBeats - 1e-6 &&
        selectionMatches(ev.partIndex, ev.voice) && partAudible(ev.partIndex)) {
        const midi = shiftedMidi(ev);
        activeMidis.add(midi);
        active.push({ midi, start: ev.startBeat, end: ev.startBeat + ev.durBeats });
      }
    }
    setPianoActive(activeMidis);
    for (const token of state.tokenEls) {
      const on = beat >= token.start - 1e-6 && beat < token.end - 1e-6 &&
        selectionMatches(token.part, token.voice) && partAudible(token.part);
      if (on !== token.on) {
        token.on = on;
        token.el.classList.toggle("playing", on);
      }
    }
    if (state.scoreView === "sheet" &&
      (!state.sheetNotes.length || !document.contains(state.sheetNotes[0].head))) {
      indexSheetNotes();
    }
    for (const note of state.sheetNotes) {
      const on = note.beat != null && active.some((a) =>
        a.midi === note.midi && Math.abs(note.beat - a.start) < 0.06);
      if (on !== note.playing) {
        note.playing = on;
        note.head.classList.toggle("playing", on);
      }
    }
    if (state.scoreView === "sheet" && state.followSheet && state.playing) {
      const now = performance.now();
      if (now - state.lastFollow > 400) {
        state.lastFollow = now;
        const target = state.sheetNotes.find((note) => note.playing);
        if (target) {
          const host = $("sheetScore");
          const rect = target.head.getBoundingClientRect();
          const hostRect = host.getBoundingClientRect();
          if (rect.top < hostRect.top + 24 || rect.bottom > hostRect.bottom - 24) {
            target.head.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
          }
        }
      }
    }
  }

  function clearHighlights() {
    for (const token of state.tokenEls) {
      token.on = false;
      token.el.classList.remove("playing");
    }
    for (const note of state.sheetNotes) {
      note.playing = false;
      note.head.classList.remove("playing");
    }
    setPianoActive(new Set());
  }

  // ----------------------------------------------------------------- effects

  function applyEffects() {
    engine.setReverb(state.fx.reverb, state.fx.reverbMix);
    engine.setGate(state.fx.gate, state.fx.gateRate, state.fx.gateDepth, currentTempo());
    $("reverbVal").textContent = Math.round(state.fx.reverbMix * 100) + "%";
    $("gateVal").textContent = Math.round(state.fx.gateDepth * 100) + "%";
    $("reverbMix").disabled = !state.fx.reverb;
    $("gateDepth").disabled = !state.fx.gate;
    $("gateRate").disabled = !state.fx.gate;
  }

  // ------------------------------------------------------------------- wiring

  function bindEvents() {
    $("search").addEventListener("input", () => {
      state.listLimit = MAX_LIST;
      renderLibrary();
    });

    $("songList").addEventListener("click", (event) => {
      const button = event.target.closest(".song-item");
      if (!button) return;
      const entry = allEntries().find((item) => item.id === button.dataset.id);
      if (entry) loadEntry(entry);
    });

    $("btnRandom").addEventListener("click", () => {
      const pool = state.filtered && state.filtered.length ? state.filtered : allEntries();
      if (!pool.length) return;
      loadEntry(pool[Math.floor(Math.random() * pool.length)]);
    });

    $("btnFav").addEventListener("click", toggleFavourite);

    $("btnPlay").addEventListener("click", togglePlay);
    $("btnStop").addEventListener("click", stopPlayback);
    $("btnLoop").addEventListener("click", () => {
      state.loop = !state.loop;
      engine.setLoop(state.loop);
      renderTransport();
    });

    $("tempoRange").addEventListener("input", (event) => {
      $("tempoValue").textContent = event.target.value;
      if (!state.playing) commitTempo(Number(event.target.value));
    });
    $("tempoRange").addEventListener("change", (event) => commitTempo(Number(event.target.value)));

    $("voiceSelect").addEventListener("change", (event) => {
      const wasPlaying = state.playing;
      const beat = wasPlaying ? engine.positionBeat() : state.pausedBeat;
      if (wasPlaying) pausePlayback();
      state.selection = event.target.value;
      state.pausedBeat = beat;
      refreshPositions();
      renderSargam();
      updateHighlights(beat);
      applyCursor(false);
      if (wasPlaying) startPlayback(beat);
    });

    $("saSelect").addEventListener("change", (event) => {
      const wasPlaying = state.playing;
      const beat = wasPlaying ? engine.positionBeat() : state.pausedBeat;
      if (wasPlaying) pausePlayback();
      state.saPc = Number(event.target.value);
      recomputeSa();
      renderPiano();
      renderPieceHeader();
      if (state.scoreView === "sheet") renderSheetMusic();
      if (wasPlaying) startPlayback(beat);
      else updateHighlights(state.currentBeat);
    });

    $("diatonicSelect").addEventListener("change", (event) => setDiatonicSteps(Number(event.target.value)));

    $("btnKeyLock").addEventListener("click", () => setKeyLock(!state.keyLocked));

    document.querySelectorAll(".label-switch button").forEach((button) => {
      button.addEventListener("click", () => {
        state.labelMode = button.dataset.labels;
        document.querySelectorAll(".label-switch button").forEach((b) => {
          b.classList.toggle("active", b === button);
          b.setAttribute("aria-pressed", String(b === button));
        });
        $("piano").dataset.labels = state.labelMode;
      });
    });

    document.querySelectorAll(".view-switch button").forEach((button) => {
      button.addEventListener("click", () => setScoreView(button.dataset.view));
    });

    $("btnFollow").addEventListener("click", () => {
      state.followSheet = !state.followSheet;
      $("btnFollow").setAttribute("aria-pressed", String(state.followSheet));
    });
    $("btnCopySargam").addEventListener("click", copySargam);

    $("sheetScore").addEventListener("click", (event) => {
      const head = event.target.closest("g.vf-notehead");
      if (!head) return;
      if (head.dataset.noteMidi == null) indexSheetNotes();
      const note = sheetNoteAt(head);
      if (!note) return;
      preview(note.midi);
      head.classList.add("clicked");
      setTimeout(() => head.classList.remove("clicked"), 450);
      if (note.beat == null) return;
      const wasPlaying = state.playing;
      if (wasPlaying) pausePlayback();
      setCursorBeat(note.beat);
      if (wasPlaying) startPlayback(note.beat);
    });

    $("sargamScore").addEventListener("click", (event) => {
      const token = event.target.closest(".sg-token");
      if (!token) return;
      const beat = Number(token.dataset.start);
      if (!Number.isFinite(beat)) return;
      const wasPlaying = state.playing;
      if (wasPlaying) pausePlayback();
      setCursorBeat(beat);
      if (wasPlaying) startPlayback(beat);
      else auditionBeat(beat);
    });

    $("piano").addEventListener("click", (event) => {
      const key = event.target.closest(".pkey");
      if (key) preview(Number(key.dataset.midi));
    });

    $("btnImport").addEventListener("click", () => $("fileInput").click());
    $("fileInput").addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0];
      event.target.value = "";
      if (!file) return;
      try {
        const fallback = file.name.replace(/\.[^.]+$/, "");
        const isMidi = /\.(mid|midi)$/i.test(file.name);
        const isMxl = /\.mxl$/i.test(file.name);
        let xml = null;
        let score;
        if (isMidi) {
          score = SG.parseMIDI(await file.arrayBuffer(), fallback);
        } else {
          if (isMxl) xml = (await SG.readMXL(await file.arrayBuffer())).xml;
          else xml = await file.text();
          score = SG.parseMusicXML(xml, fallback);
        }
        const entry = {
          id: "import-" + Date.now(),
          title: score.title || file.name,
          composer: score.composer || (isMidi ? "MIDI import" : "Imported"),
          key: score.keyLabel,
          time: score.timeSig,
          voiceCount: score.voiceCount,
          collection: isMidi ? "Imported MIDI" : "Imported MusicXML",
          imported: true,
        };
        if (xml) xmlCache.set(entry.id, xml);
        state.imported.unshift(entry);
        importedScores.set(entry.id, score);
        renderLibrary();
        adoptScore(score, entry);
        showNotice(
          "Imported “" + entry.title + "”." +
          (isMidi ? " MIDI is accepted, but MusicXML is preferred for exact notation and voices." : ""),
          "info",
          isMidi ? 9000 : 4000
        );
      } catch (err) {
        showNotice("Could not read that score: " + err.message, "error", 8000);
      }
    });

    $("reverbOn").addEventListener("change", (event) => {
      state.fx.reverb = event.target.checked;
      applyEffects();
    });
    $("reverbMix").addEventListener("input", (event) => {
      state.fx.reverbMix = Number(event.target.value) / 100;
      applyEffects();
    });
    $("gateOn").addEventListener("change", (event) => {
      state.fx.gate = event.target.checked;
      applyEffects();
    });
    $("gateRate").addEventListener("change", (event) => {
      state.fx.gateRate = Number(event.target.value);
      applyEffects();
    });
    $("gateDepth").addEventListener("input", (event) => {
      state.fx.gateDepth = Number(event.target.value) / 100;
      applyEffects();
    });
    $("volumeRange").addEventListener("input", (event) => {
      state.volume = Number(event.target.value) / 100;
      engine.setVolume(state.volume);
      writeStored(VOLUME_KEY, Math.round(state.volume * 100));
    });

    document.addEventListener("keydown", (event) => {
      const tag = (event.target.tagName || "").toLowerCase();
      const typing = tag === "input" || tag === "textarea" || tag === "select" || event.target.isContentEditable;
      if (event.key === "/" && !typing) {
        event.preventDefault();
        $("search").focus();
      } else if (event.code === "Space" && !typing) {
        event.preventDefault();
        togglePlay();
      } else if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && !typing) {
        event.preventDefault();
        stepCursor(event.key === "ArrowLeft" ? -1 : 1);
      } else if (event.key === "Escape") {
        if (typing) event.target.blur();
        stopPlayback();
      }
    });
  }

  function renderSaSelect() {
    const select = $("saSelect");
    select.innerHTML = "";
    const base = state.score ? state.scoreSaPc : 0;
    const names = state.score && state.score.fifths < 0 ? SG.FLAT_NAMES : SG.NOTE_NAMES;
    names.forEach((name, pc) => {
      let offset = ((pc - base) % 12 + 12) % 12;
      if (offset > 6) offset -= 12;
      const suffix = !state.score ? "" : offset === 0 ? " · original" : " · " + (offset > 0 ? "+" : "") + offset;
      select.append(new Option(name + suffix, String(pc)));
    });
    select.value = String(state.saPc);
  }

  async function loadManifests() {
    const loaded = [];

    async function loadFromOffline() {
      await loadScript("library/offline/manifests.js");
      const pack = window.SARGAM_OFFLINE_MANIFESTS;
      if (!pack) throw new Error("Offline pack not found.");
      for (const key of ["curated", "christmas", "corpus"]) {
        const manifest = pack.manifests[key];
        if (!manifest) continue;
        (manifest.pieces || []).forEach((piece) => {
          loaded.push(Object.assign({ collection: manifest.name }, piece));
        });
      }
    }

    if (OFFLINE) {
      try {
        await loadFromOffline();
      } catch (err) {
        console.warn(err);
        showNotice("Offline library unavailable: " + err.message +
          " Run “node converter/scripts/build-offline-pack.mjs”.", "warn", 14000);
      }
    } else {
      const sources = [
        { file: "library/curated.json", fallback: "Curated" },
        { file: "library/christmas.json", fallback: "Christmas carols" },
        { file: "library/manifest.json", fallback: "Corpus" },
      ];
      for (const source of sources) {
        try {
          const res = await fetch(source.file, { cache: "no-cache" });
          if (!res.ok) throw new Error("HTTP " + res.status);
          const data = await res.json();
          (data.pieces || []).forEach((piece) => {
            loaded.push(Object.assign({ collection: source.fallback }, piece));
          });
        } catch (err) {
          console.warn("Library source unavailable:", source.file, err.message);
        }
      }
      // file:// (or any origin where fetch is blocked): use the script-tag pack.
      if (!loaded.length) {
        try {
          await loadFromOffline();
        } catch (err) {
          console.warn("Offline library unavailable:", err.message);
        }
      }
    }

    state.library = loaded;
    renderLibrary();
    if (!loaded.length) {
      showNotice("No MusicXML library found. Import a MusicXML or MIDI file, or run “node converter/server.mjs” from the project root.", "warn", 14000);
      return;
    }
    const wanted = new URLSearchParams(location.search).get("piece");
    const linked = wanted ? loaded.find((piece) => piece.id === wanted) : null;
    const starter = linked || loaded.find((piece) => piece.id === "curated-twinkle") || loaded[0];
    if (starter && !state.score) loadEntry(starter);
  }

  function init() {
    const storedFavourites = readStored(FAV_KEY, []);
    const storedRecents = readStored(RECENT_KEY, []);
    state.favourites = new Set(Array.isArray(storedFavourites) ? storedFavourites : []);
    state.recents = Array.isArray(storedRecents) ? storedRecents : [];
    const storedVolume = Number(readStored(VOLUME_KEY, 85));
    if (Number.isFinite(storedVolume)) {
      state.volume = Math.max(0, Math.min(100, storedVolume)) / 100;
      $("volumeRange").value = String(Math.round(state.volume * 100));
    }
    engine.setVolume(state.volume);
    renderSaSelect();
    renderQuickFilters();
    $("diatonicSelect").value = "0";
    setKeyLock(false);
    bindEvents();
    applyEffects();
    renderPiano();
    renderTransport();
    loadManifests();
  }

  init();
})();
