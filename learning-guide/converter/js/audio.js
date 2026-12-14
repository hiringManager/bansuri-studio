/* Playback engine: schedules MusicXML events, hosts the instrument synths,
 * and provides the reverb / gate effects.
 */
(function () {
  "use strict";
  const SG = (window.SG = window.SG || {});

  function makeFilter(selection) {
    if (!selection || selection === "all") return () => true;
    const match = /^p:(\d+)(?::v:(.+))?$/.exec(selection);
    if (!match) return () => true;
    const partIndex = Number(match[1]);
    const voice = match[2];
    return (note) => note.partIndex === partIndex && (!voice || note.voice === voice);
  }

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.playing = false;
      this.loop = false;
      this.speed = 1;
      this.instruments = {};
      this.timer = null;
      this.active = [];
      this.onEnded = null;
      this._score = null;
      this._events = [];
      this._idx = 0;
      this._passStart = 0;
      this._passFromSec = 0;
      this._passDuration = 0;
      this._segments = [{ beat: 0, bpm: 100, sec: 0 }];
      this._lastBeat = 0;
      this._reverb = { on: false, mix: 0.3 };
      this._gate = { on: false, step: 0.5, depth: 0.7, bpm: 100 };
      this.transpose = 0;
      this.muted = new Set();
      this.soloed = new Set();
      this._volume = 0.85;
    }

    ensure() {
      if (this.ctx) return this.ctx;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = (this.ctx = new Ctx());

      this.master = ctx.createGain();
      this.master.gain.value = this._volume;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 20;
      limiter.ratio.value = 4;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.22;
      this.master.connect(limiter);
      limiter.connect(ctx.destination);

      this.bus = ctx.createGain();
      this.gate = ctx.createGain();
      this.gate.gain.value = 1;
      this.dry = ctx.createGain();
      this.dry.gain.value = 1;

      this.convolver = ctx.createConvolver();
      this.convolver.buffer = this._impulse(2.7);
      this.reverbTone = ctx.createBiquadFilter();
      this.reverbTone.type = "lowpass";
      this.reverbTone.frequency.value = 5200;
      this.reverbWet = ctx.createGain();
      this.reverbWet.gain.value = 0;

      this.bus.connect(this.gate);
      this.gate.connect(this.dry);
      this.dry.connect(this.master);
      this.gate.connect(this.convolver);
      this.convolver.connect(this.reverbTone);
      this.reverbTone.connect(this.reverbWet);
      this.reverbWet.connect(this.master);

      // Rhythmic gate: a smoothed square LFO riding on the gate gain.
      this.gateLfo = ctx.createOscillator();
      this.gateLfo.type = "square";
      const lfoFilter = ctx.createBiquadFilter();
      lfoFilter.type = "lowpass";
      lfoFilter.frequency.value = 26;
      this.gateDepth = ctx.createGain();
      this.gateDepth.gain.value = 0;
      this.gateLfo.connect(lfoFilter);
      lfoFilter.connect(this.gateDepth);
      this.gateDepth.connect(this.gate.gain);
      this.gateLfo.start();

      this.applyReverb();
      this.applyGate();
      return ctx;
    }

    _impulse(seconds) {
      const ctx = this.ctx;
      const rate = ctx.sampleRate;
      const length = Math.floor(rate * seconds);
      const buffer = ctx.createBuffer(2, length, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buffer.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const t = i / length;
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6);
        }
        // A few early reflections give the tail a room-like shape.
        [0.011, 0.023, 0.041, 0.067].forEach((offset, i) => {
          const idx = Math.floor((offset + ch * 0.003) * rate);
          if (idx < length) data[idx] += (0.5 - i * 0.1) * (ch ? -1 : 1);
        });
      }
      return buffer;
    }

    setReverb(on, mix) {
      this._reverb = { on: !!on, mix: mix == null ? 0.3 : mix };
      this.applyReverb();
    }

    applyReverb() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const { on, mix } = this._reverb;
      this.reverbWet.gain.setTargetAtTime(on ? Math.max(0.02, mix) : 0, now, 0.06);
      this.dry.gain.setTargetAtTime(on ? 1 - mix * 0.3 : 1, now, 0.06);
    }

    setGate(on, stepBeats, depth, bpm) {
      this._gate = {
        on: !!on,
        step: stepBeats || 0.5,
        depth: depth == null ? 0.7 : depth,
        bpm: bpm || 100,
      };
      this.applyGate();
    }

    applyGate() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const { on, step, depth, bpm } = this._gate;
      if (!on) {
        this.gateDepth.gain.setTargetAtTime(0, now, 0.03);
        this.gate.gain.setTargetAtTime(1, now, 0.03);
        return;
      }
      this.gate.gain.setTargetAtTime(1 - depth / 2, now, 0.03);
      this.gateDepth.gain.setTargetAtTime(depth / 2, now, 0.03);
      this.gateLfo.frequency.setTargetAtTime((bpm / 60) / step, now, 0.05);
    }

    setLoop(value) {
      this.loop = !!value;
    }

    setInstruments(map) {
      this.instruments = map || {};
    }

    setMuted(set) {
      this.muted = new Set(set || []);
    }

    setSoloed(set) {
      this.soloed = new Set(set || []);
    }

    setVolume(value) {
      this._volume = Math.max(0, Math.min(1, value));
      if (this.master) {
        this.master.gain.setTargetAtTime(this._volume, this.ctx.currentTime, 0.02);
      }
    }

    _buildSegments(map) {
      const segments = [];
      let sec = 0;
      let lastBeat = map[0].beat;
      let bpm = map[0].bpm;
      segments.push({ beat: lastBeat, bpm, sec: 0 });
      for (let i = 1; i < map.length; i++) {
        const next = map[i];
        sec += (next.beat - lastBeat) * 60 / bpm;
        lastBeat = next.beat;
        bpm = next.bpm;
        segments.push({ beat: lastBeat, bpm, sec });
      }
      return segments;
    }

    _secAt(beat) {
      const segments = this._segments;
      let seg = segments[0];
      for (const candidate of segments) {
        if (candidate.beat <= beat + 1e-9) seg = candidate;
        else break;
      }
      return seg.sec + (beat - seg.beat) * 60 / seg.bpm;
    }

    _beatAt(sec) {
      const segments = this._segments;
      let seg = segments[0];
      for (const candidate of segments) {
        if (candidate.sec <= sec + 1e-9) seg = candidate;
        else break;
      }
      return seg.beat + (sec - seg.sec) * seg.bpm / 60;
    }

    play(score, options) {
      const ctx = this.ensure();
      if (ctx.state === "suspended") ctx.resume();
      this.stop();

      this._score = score;
      this.speed = options.speed || 1;
      this.loop = !!options.loop;
      this.transpose = options.transpose || 0;
      this.instruments = options.instruments || {};
      this._segments = this._buildSegments(
        score.tempoMap && score.tempoMap.length ? score.tempoMap : [{ beat: 0, bpm: 100 }]
      );

      const filter = makeFilter(options.selection);
      const fromBeat = Math.max(0, options.fromBeat || 0);
      const totalSec = this._secAt(score.totalBeats);
      const fromSec = this._secAt(Math.min(fromBeat, score.totalBeats));

      this._events = [];
      for (const note of score.events) {
        if (!filter(note)) continue;
        const end = note.startBeat + note.durBeats;
        if (end <= fromBeat + 0.001) continue;
        this._events.push({
          note,
          at: this._secAt(note.startBeat),
          end: this._secAt(end),
        });
      }
      this._events.sort((a, b) => a.at - b.at);

      this._passStart = ctx.currentTime + 0.12;
      this._passFromSec = fromSec;
      this._passDuration = totalSec - fromSec;
      this._idx = this._events.findIndex((ev) => ev.end > fromSec + 0.001);
      if (this._idx < 0) this._idx = this._events.length;
      this._lastBeat = fromBeat;
      this.playing = true;
      this._tick();
      this.timer = setInterval(() => this._tick(), 40);
    }

    _tick() {
      if (!this.playing || !this.ctx) return;
      const now = this.ctx.currentTime;

      if (now > this._passStart + this._passDuration + 0.04) {
        if (this.loop) {
          this._passStart += this._passDuration;
          if (this._passStart < now - 0.25) this._passStart = now + 0.02;
          this._passFromSec = 0;
          this._passDuration = this._secAt(this._score.totalBeats);
          this._idx = 0;
        } else {
          this.playing = false;
          clearInterval(this.timer);
          this.timer = null;
          if (this.onEnded) this.onEnded();
          return;
        }
      }

      // Prune finished voices.
      for (let i = this.active.length - 1; i >= 0; i--) {
        if (this.active[i].end < now - 1) {
          try { this.active[i].out.disconnect(); } catch (err) { /* already gone */ }
          this.active.splice(i, 1);
        }
      }

      const horizon = now + 0.35;
      while (this._idx < this._events.length) {
        const ev = this._events[this._idx];
        let when = this._passStart + (ev.at - this._passFromSec) / this.speed;
        if (when > horizon) break;
        this._idx++;
        if (when < now - 0.18) continue;
        if (when < now) when = now + 0.005;
        const remaining = (this._passStart + this._passDuration) - when;
        if (remaining <= 0.02) continue;
        const duration = Math.min((ev.end - Math.max(ev.at, this._passFromSec)) / this.speed, remaining);
        if (duration <= 0.02) continue;
        this._schedule(ev.note, when, duration);
      }
    }

    _schedule(note, when, duration) {
      if (this.muted.has(note.partIndex)) return;
      if (this.soloed.size && !this.soloed.has(note.partIndex)) return;
      const instrument = SG.getInstrument(this.instruments[note.partIndex] || "piano");
      const out = this.ctx.createGain();
      out.connect(this.bus);
      let sources = [];
      try {
        const shift = typeof this.transpose === "function" ? this.transpose(note) : this.transpose;
        sources = instrument.play(this.ctx, out, SG.midiToFreq(note.midi + (shift || 0)), when,
          Math.max(0.08, duration * 0.97), 0.62) || [];
      } catch (err) {
        console.warn("Could not schedule", instrument.id, err);
      }
      this.active.push({ out, sources, end: when + duration });
    }

    positionBeat() {
      if (!this.playing || !this.ctx || !this._score) return this._lastBeat || 0;
      const elapsed = Math.max(0, this.ctx.currentTime - this._passStart);
      const scoreSec = this._passFromSec + elapsed * this.speed;
      let beat = this._beatAt(scoreSec);
      const total = this._score.totalBeats;
      if (this.loop && total > 0) beat = ((beat % total) + total) % total;
      beat = Math.max(0, Math.min(beat, total));
      this._lastBeat = beat;
      return beat;
    }

    stop() {
      this.playing = false;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      if (this.ctx) {
        const now = this.ctx.currentTime;
        for (const voice of this.active) {
          try {
            voice.out.gain.cancelScheduledValues(now);
            voice.out.gain.setTargetAtTime(0, now, 0.012);
          } catch (err) { /* noop */ }
          for (const source of voice.sources) {
            try { source.stop(now + 0.06); } catch (err) { /* already stopped */ }
          }
          setTimeout(() => {
            try { voice.out.disconnect(); } catch (err) { /* noop */ }
          }, 200);
        }
        this.active = [];
      }
      this._idx = 0;
    }

    preview(midi, instrumentId) {
      const ctx = this.ensure();
      if (ctx.state === "suspended") ctx.resume();
      const instrument = SG.getInstrument(instrumentId || "piano");
      const out = ctx.createGain();
      out.connect(this.master);
      const when = ctx.currentTime + 0.01;
      instrument.play(ctx, out, SG.midiToFreq(midi), when, 0.7, 0.7);
      setTimeout(() => {
        try { out.disconnect(); } catch (err) { /* noop */ }
      }, 4000);
    }

    getDurationSec(score, speed) {
      if (!score) return 0;
      const segments = this._buildSegments(score.tempoMap);
      let seg = segments[0];
      for (const candidate of segments) {
        if (candidate.beat <= score.totalBeats) seg = candidate;
        else break;
      }
      const sec = seg.sec + (score.totalBeats - seg.beat) * 60 / seg.bpm;
      return sec / (speed || 1);
    }
  }

  SG.AudioEngine = AudioEngine;
})();
