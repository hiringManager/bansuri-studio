/* Synthesized orchestra. Every instrument is built from Web Audio nodes,
 * so the studio needs no samples or network access.
 */
(function () {
  "use strict";
  const SG = (window.SG = window.SG || {});

  const noiseCache = new WeakMap();

  function noiseBuffer(ctx, seconds) {
    let cache = noiseCache.get(ctx);
    if (!cache) {
      cache = new Map();
      noiseCache.set(ctx, cache);
    }
    const key = Math.max(0.05, seconds).toFixed(3);
    if (cache.has(key)) return cache.get(key);
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    cache.set(key, buffer);
    return buffer;
  }

  function noiseSource(ctx, when, dur) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, Math.max(0.08, dur));
    src.loop = true;
    src.start(when);
    src.stop(when + dur);
    return src;
  }

  /* Shared oscillator + envelope builder for sustained instruments. */
  function tone(ctx, dest, freq, when, dur, vel, opts) {
    const out = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType || "lowpass";
    filter.Q.value = opts.q == null ? 0.8 : opts.q;
    if (Array.isArray(opts.filterFreq)) {
      filter.frequency.setValueAtTime(opts.filterFreq[0], when);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(80, opts.filterFreq[1]),
        when + Math.min(0.35, Math.max(0.05, dur))
      );
    } else {
      filter.frequency.value = opts.filterFreq || 2200;
    }
    out.connect(filter);
    filter.connect(dest);

    const attack = Math.min(opts.attack == null ? 0.05 : opts.attack,
      Math.max(0.004, dur * 0.35));
    const release = opts.release == null ? 0.18 : opts.release;
    const peak = (opts.level == null ? 0.2 : opts.level) * vel;
    const sustain = opts.sustain == null ? 0.8 : opts.sustain;
    const hold = Math.max(attack + 0.02, dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(peak, when + attack);
    env.gain.setTargetAtTime(peak * sustain, when + attack + 0.01, opts.decay || 0.25);
    env.gain.setValueAtTime(peak * sustain, when + hold);
    env.gain.setTargetAtTime(0.0001, when + hold, release / 3);
    env.connect(out);

    const sources = [];
    const oscillators = [];
    for (const spec of opts.oscillators) {
      const osc = ctx.createOscillator();
      osc.type = spec.type || "sine";
      osc.frequency.value = freq * (spec.ratio || 1);
      osc.detune.value = spec.detune || 0;
      const gain = ctx.createGain();
      gain.gain.value = spec.gain == null ? 0.5 : spec.gain;
      osc.connect(gain);
      gain.connect(env);
      osc.start(when);
      osc.stop(when + hold + release + 0.2);
      sources.push(osc);
      oscillators.push(osc);
    }

    if (opts.vibrato) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = opts.vibratoRate || 5.2;
      const depth = ctx.createGain();
      depth.gain.setValueAtTime(0, when);
      depth.gain.linearRampToValueAtTime(opts.vibrato, when + Math.min(0.3, Math.max(0.08, dur * 0.5)));
      lfo.connect(depth);
      oscillators.forEach((osc) => depth.connect(osc.detune));
      lfo.start(when);
      lfo.stop(when + hold + release + 0.2);
    }
    return sources;
  }

  // ---------------------------------------------------------------- keyboards

  function piano(ctx, dest, freq, when, dur, vel) {
    const out = ctx.createGain();
    out.gain.value = vel * 0.5;
    const body = ctx.createBiquadFilter();
    body.type = "lowpass";
    body.frequency.value = Math.min(12000, 1800 + freq * 9);
    body.Q.value = 0.3;
    out.connect(body);
    body.connect(dest);

    const sources = [];
    const partials = [1, 2.002, 3.006, 4.012, 5.02, 6.03, 7.04];
    const gains = [1, 0.48, 0.24, 0.13, 0.075, 0.045, 0.025];
    const decay = Math.max(0.9, Math.min(7, 6.5 - Math.log2(freq / 65)));
    partials.forEach((ratio, i) => {
      if (freq * ratio > 16000) return;
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "triangle" : "sine";
      osc.frequency.value = freq * ratio;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(gains[i] * 0.5, when + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + decay / (1 + i * 0.55));
      osc.connect(gain);
      gain.connect(out);
      osc.start(when);
      osc.stop(when + decay + 0.2);
      sources.push(osc);
    });

    const hammer = ctx.createBufferSource();
    hammer.buffer = noiseBuffer(ctx, 0.04);
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = Math.min(7000, freq * 5);
    band.Q.value = 1.4;
    const hammerGain = ctx.createGain();
    hammerGain.gain.setValueAtTime(vel * 0.06, when);
    hammerGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    hammer.connect(band);
    band.connect(hammerGain);
    hammerGain.connect(dest);
    hammer.start(when);
    hammer.stop(when + 0.06);
    sources.push(hammer);
    return sources;
  }

  function harp(ctx, dest, freq, when, dur, vel) {
    const out = ctx.createGain();
    out.gain.value = vel * 0.45;
    out.connect(dest);
    const sources = [];
    const partials = [1, 2.004, 3.01, 4.02, 5.03];
    const gains = [1, 0.4, 0.18, 0.09, 0.045];
    const decay = Math.max(0.8, Math.min(4.6, 4.4 - Math.log2(freq / 110) * 0.5));
    partials.forEach((ratio, i) => {
      if (freq * ratio > 15000) return;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = freq * ratio;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(gains[i] * 0.4, when + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + decay / (1 + i * 0.8));
      osc.connect(gain);
      gain.connect(out);
      osc.start(when);
      osc.stop(when + decay + 0.2);
      sources.push(osc);
    });
    return sources;
  }

  // ----------------------------------------------------------------- strings

  function violin(ctx, dest, freq, when, dur, vel) {
    return tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: [Math.min(5200, 1900 + freq * 2.4), Math.min(4800, 1500 + freq * 2)],
      q: 0.9, attack: 0.07, release: 0.22, level: 0.16, vibrato: 7,
      oscillators: [
        { type: "sawtooth", gain: 0.34, detune: -5 },
        { type: "sawtooth", gain: 0.3, detune: 6 },
        { type: "triangle", gain: 0.22 },
      ],
    });
  }

  function viola(ctx, dest, freq, when, dur, vel) {
    return tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: [Math.min(4000, 1500 + freq * 2), 1300 + freq * 1.5],
      q: 0.9, attack: 0.08, release: 0.22, level: 0.18, vibrato: 6,
      oscillators: [
        { type: "sawtooth", gain: 0.36, detune: -4 },
        { type: "sawtooth", gain: 0.28, detune: 5 },
        { type: "triangle", gain: 0.24 },
      ],
    });
  }

  function cello(ctx, dest, freq, when, dur, vel) {
    return tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: [Math.min(3200, 1100 + freq * 2.2), 900 + freq * 1.4],
      q: 0.8, attack: 0.09, release: 0.26, level: 0.2, vibrato: 5.2,
      oscillators: [
        { type: "sawtooth", gain: 0.38, detune: -4 },
        { type: "sawtooth", gain: 0.26, detune: 5 },
        { type: "triangle", gain: 0.26, ratio: 0.5 },
      ],
    });
  }

  function contrabass(ctx, dest, freq, when, dur, vel) {
    return tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: [Math.min(2200, 700 + freq * 2), 550 + freq * 1.2],
      q: 0.7, attack: 0.1, release: 0.28, level: 0.22, vibrato: 4.5,
      oscillators: [
        { type: "sawtooth", gain: 0.4, detune: -4 },
        { type: "triangle", gain: 0.3, ratio: 0.5 },
        { type: "sine", gain: 0.18, ratio: 0.25 },
      ],
    });
  }

  // --------------------------------------------------------------- woodwinds

  function flute(ctx, dest, freq, when, dur, vel) {
    const sources = tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: Math.min(9000, 4200 + freq), q: 0.5,
      attack: 0.06, release: 0.18, level: 0.18, vibrato: 5.5,
      oscillators: [
        { type: "sine", gain: 0.8 },
        { type: "triangle", gain: 0.12, ratio: 2 },
      ],
    });
    const breath = noiseSource(ctx, when, dur + 0.15);
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = Math.min(6000, 2200 + freq);
    band.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(vel * 0.018, when + 0.06);
    gain.gain.setTargetAtTime(0.0001, when + Math.max(0.1, dur), 0.08);
    breath.connect(band);
    band.connect(gain);
    gain.connect(dest);
    sources.push(breath);
    return sources;
  }

  function oboe(ctx, dest, freq, when, dur, vel) {
    return tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: Math.min(5000, 1400 + freq * 1.6), q: 1.8,
      attack: 0.03, release: 0.15, level: 0.15, vibrato: 5,
      oscillators: [
        { type: "sawtooth", gain: 0.3 },
        { type: "square", gain: 0.16, ratio: 2 },
      ],
    });
  }

  function clarinet(ctx, dest, freq, when, dur, vel) {
    return tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: Math.min(3800, 1200 + freq * 1.5), q: 1.2,
      attack: 0.04, release: 0.16, level: 0.16, vibrato: 4,
      oscillators: [
        { type: "square", gain: 0.32 },
        { type: "sine", gain: 0.3 },
        { type: "triangle", gain: 0.12, ratio: 3 },
      ],
    });
  }

  function bassoon(ctx, dest, freq, when, dur, vel) {
    return tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: Math.min(2200, 650 + freq * 1.4), q: 1,
      attack: 0.05, release: 0.2, level: 0.18, vibrato: 4,
      oscillators: [
        { type: "sawtooth", gain: 0.36 },
        { type: "square", gain: 0.14, ratio: 0.5 },
        { type: "triangle", gain: 0.18, ratio: 2 },
      ],
    });
  }

  // ------------------------------------------------------------------ brass

  function trumpet(ctx, dest, freq, when, dur, vel) {
    return tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: [Math.min(9000, 4800 + freq * 1.5), Math.min(6000, 2600 + freq)],
      q: 1.1, attack: 0.022, release: 0.14, level: 0.16, vibrato: 5,
      oscillators: [
        { type: "sawtooth", gain: 0.34 },
        { type: "square", gain: 0.14, ratio: 2 },
      ],
    });
  }

  function horn(ctx, dest, freq, when, dur, vel) {
    return tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: Math.min(2600, 700 + freq * 1.2), q: 0.7,
      attack: 0.13, release: 0.3, level: 0.16, vibrato: 4.5,
      oscillators: [
        { type: "triangle", gain: 0.36 },
        { type: "sine", gain: 0.26 },
        { type: "sawtooth", gain: 0.1, detune: 4 },
      ],
    });
  }

  function trombone(ctx, dest, freq, when, dur, vel) {
    return tone(ctx, dest, freq, when, dur, vel, {
      filterFreq: [Math.min(5000, 1800 + freq), Math.min(3200, 1100 + freq)],
      q: 0.9, attack: 0.05, release: 0.18, level: 0.17, vibrato: 4,
      oscillators: [
        { type: "sawtooth", gain: 0.34 },
        { type: "triangle", gain: 0.2, ratio: 0.5 },
      ],
    });
  }

  // ------------------------------------------------------------- percussion

  function timpani(ctx, dest, freq, when, dur, vel) {
    const sources = [];
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 1.55, when);
    osc.frequency.exponentialRampToValueAtTime(freq, when + 0.07);
    const gain = ctx.createGain();
    const ring = Math.min(2.8, Math.max(0.7, dur * 1.4));
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(vel * 0.65, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + ring);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + ring + 0.1);
    sources.push(osc);

    const thump = noiseSource(ctx, when, 0.3);
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 500;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vel * 0.28, when);
    ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.18);
    thump.connect(low);
    low.connect(ng);
    ng.connect(dest);
    sources.push(thump);
    return sources;
  }

  // ------------------------------------------------------------------ catalog

  const INSTRUMENTS = [
    { id: "piano", label: "Piano", group: "Keyboards & harp", play: piano },
    { id: "harp", label: "Harp", group: "Keyboards & harp", play: harp },
    { id: "violin", label: "Violin", group: "Strings", play: violin },
    { id: "viola", label: "Viola", group: "Strings", play: viola },
    { id: "cello", label: "Cello", group: "Strings", play: cello },
    { id: "contrabass", label: "Double bass", group: "Strings", play: contrabass },
    { id: "flute", label: "Flute", group: "Woodwinds", play: flute },
    { id: "oboe", label: "Oboe", group: "Woodwinds", play: oboe },
    { id: "clarinet", label: "Clarinet", group: "Woodwinds", play: clarinet },
    { id: "bassoon", label: "Bassoon", group: "Woodwinds", play: bassoon },
    { id: "trumpet", label: "Trumpet", group: "Brass", play: trumpet },
    { id: "horn", label: "French horn", group: "Brass", play: horn },
    { id: "trombone", label: "Trombone", group: "Brass", play: trombone },
    { id: "timpani", label: "Timpani", group: "Percussion", play: timpani },
  ];

  const byId = new Map(INSTRUMENTS.map((inst) => [inst.id, inst]));
  SG.INSTRUMENTS = INSTRUMENTS;
  SG.getInstrument = (id) => byId.get(id) || byId.get("piano");
})();
