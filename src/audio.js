'use strict';

function noiseBuffer(ctx, color) {
  const length = ctx.sampleRate * 8;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (color === 'pink') {
        // Paul Kellet's economy pink-noise filter.
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
      } else {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      }
    }
  }
  return buffer;
}

function loopSource(ctx, buffer) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  return src;
}

function chain(...nodes) {
  nodes.reduce((a, b) => { a.connect(b); return b; });
  return nodes[nodes.length - 1];
}

function filter(ctx, type, frequency, Q = 0.7) {
  return new BiquadFilterNode(ctx, { type, frequency, Q });
}

function buildRain(ctx) {
  const out = ctx.createGain();
  const body = loopSource(ctx, noiseBuffer(ctx, 'pink'));
  chain(body, filter(ctx, 'highpass', 350), filter(ctx, 'lowpass', 5200), out);

  const drops = loopSource(ctx, noiseBuffer(ctx, 'pink'));
  const dropGain = new GainNode(ctx, { gain: 0.35 });
  const flutter = new OscillatorNode(ctx, { type: 'sine', frequency: 0.23 });
  const flutterDepth = new GainNode(ctx, { gain: 0.15 });
  chain(flutter, flutterDepth, dropGain.gain);
  chain(drops, filter(ctx, 'bandpass', 2600, 1.2), dropGain, out);
  return { output: out, sources: [body, drops, flutter] };
}

function buildBrown(ctx) {
  const out = ctx.createGain();
  const src = loopSource(ctx, noiseBuffer(ctx, 'brown'));
  chain(src, filter(ctx, 'lowpass', 700), new GainNode(ctx, { gain: 0.9 }), out);
  return { output: out, sources: [src] };
}

function buildTide(ctx) {
  const out = ctx.createGain();
  const src = loopSource(ctx, noiseBuffer(ctx, 'brown'));
  const swell = new GainNode(ctx, { gain: 0.55 });
  const lfo = new OscillatorNode(ctx, { type: 'sine', frequency: 0.085 });
  const depth = new GainNode(ctx, { gain: 0.4 });
  chain(lfo, depth, swell.gain);
  chain(src, filter(ctx, 'lowpass', 1300), swell, out);
  return { output: out, sources: [src, lfo] };
}

const TRACKS = [
  { name: 'Rainfall', build: buildRain },
  { name: 'Brown noise', build: buildBrown },
  { name: 'Low tide', build: buildTide },
];

class Ambience {
  constructor() {
    this.ctx = null;
    this.graph = null;
    this.index = 0;
    this.volume = 0.64;
    this.playing = false;
    this.levelData = null;
  }

  get trackLabel() {
    return `${TRACKS[this.index].name} / ${String(this.index + 1).padStart(2, '0')}`;
  }

  context() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = new GainNode(this.ctx, { gain: this.volume ** 2 });
      this.analyser = new AnalyserNode(this.ctx, { fftSize: 256 });
      this.levelData = new Uint8Array(this.analyser.fftSize);
      chain(this.master, this.analyser, this.ctx.destination);
    }
    return this.ctx;
  }

  async play() {
    const ctx = this.context();
    await ctx.resume();
    this.stopGraph();
    this.graph = TRACKS[this.index].build(ctx);
    this.graph.output.connect(this.master);
    this.graph.sources.forEach((s) => s.start());
    this.playing = true;
  }

  pause() {
    this.stopGraph();
    this.playing = false;
  }

  stopGraph() {
    if (!this.graph) return;
    const { output, sources } = this.graph;
    const t = this.ctx.currentTime;
    output.gain.setTargetAtTime(0, t, 0.08);
    sources.forEach((s) => s.stop(t + 0.4));
    this.graph = null;
  }

  async step(direction) {
    this.index = (this.index + direction + TRACKS.length) % TRACKS.length;
    if (this.playing) await this.play();
  }

  setVolume(v) {
    this.volume = v;
    // Squared curve: a linear gain slider feels front-loaded to the ear.
    if (this.master) this.master.gain.setTargetAtTime(v ** 2, this.ctx.currentTime, 0.05);
  }

  level() {
    if (!this.playing) return 0;
    this.analyser.getByteTimeDomainData(this.levelData);
    let sum = 0;
    for (const v of this.levelData) sum += ((v - 128) / 128) ** 2;
    return Math.min(1, Math.sqrt(sum / this.levelData.length) * 4);
  }

  chime() {
    const ctx = this.context();
    ctx.resume();
    [660, 990].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.18;
      const osc = new OscillatorNode(ctx, { type: 'sine', frequency: freq });
      const env = new GainNode(ctx, { gain: 0 });
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.18, t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      chain(osc, env, ctx.destination);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }
}

window.Ambience = Ambience;
