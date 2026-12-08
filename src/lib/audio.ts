import type { Track } from "@/data/dataset";

/**
 * Feature-driven synthesiser & live 16-step beat engine.
 * Converts track audio features into multi-groove Web Audio synthesis with:
 *   - Genre-tailored drum kits & 16-step grooves (Phonk 808, Techno 4x4, DnB Break, IDM Glitch, Afro, Lo-Fi)
 *   - Stereo echo delay bus + master sweep filter + soft overdrive
 *   - Live stem mutes (drums, bass, chords, lead) & custom 16-step sequencer overlay
 *   - Instant playable Cyber Soundboard pads
 */
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
};

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const spbToS = (bpm: number, beats: number) => (60 / Math.max(40, bpm)) * beats;

export type BeatLane = "kick" | "snare" | "hat" | "sub808" | "arp";
export type BeatGrid = Record<BeatLane, boolean[]>;
export type PadId = "kick" | "snare" | "hat" | "sub808" | "cowbell" | "fmstab" | "laser" | "chord";

export type StemMutes = {
  drums: boolean;
  bass: boolean;
  chords: boolean;
  lead: boolean;
};

export type AudioFX = {
  tempoScale: number; // 0.75 .. 1.35
  cutoff: number;     // 0.1 .. 1.0
  echo: number;       // 0 .. 0.65
  drive: number;      // 0 .. 1.0
  swing: number;      // 0 .. 0.35
  mutes: StemMutes;
};

export type GrooveId = "cyberphonk" | "techno" | "dnb" | "idm" | "afro" | "lofi";

const makeRow = (steps: number[]): boolean[] => {
  const row = new Array(16).fill(false);
  for (const s of steps) if (s >= 0 && s < 16) row[s] = true;
  return row;
};

export const BEAT_PRESETS: Record<GrooveId, { label: string; bpm: number; color: string; desc: string; grid: BeatGrid }> = {
  cyberphonk: {
    label: "Cyberphonk 808",
    bpm: 142,
    color: "#ff2a6d",
    desc: "Heavy 808 sub + trap hat rolls + cyber cowbell",
    grid: {
      kick: makeRow([0, 3, 8, 10, 14]),
      snare: makeRow([4, 12]),
      hat: makeRow([0, 2, 4, 6, 7, 8, 10, 11, 12, 14, 15]),
      sub808: makeRow([0, 3, 6, 10, 13]),
      arp: makeRow([0, 4, 6, 8, 10, 14]),
    },
  },
  techno: {
    label: "Warehouse 4x4",
    bpm: 130,
    color: "#a3e635",
    desc: "Driving four-on-the-floor kick + offbeat hats + acid pulse",
    grid: {
      kick: makeRow([0, 4, 8, 12]),
      snare: makeRow([4, 12]),
      hat: makeRow([2, 6, 10, 14, 15]),
      sub808: makeRow([0, 2, 4, 6, 8, 10, 12, 14]),
      arp: makeRow([1, 3, 6, 9, 11, 14]),
    },
  },
  dnb: {
    label: "Liquid / Quantum Break",
    bpm: 170,
    color: "#06b6d4",
    desc: "Fast two-step breakbeat + rolling sub + shimmering leads",
    grid: {
      kick: makeRow([0, 10]),
      snare: makeRow([4, 12, 15]),
      hat: makeRow([0, 2, 4, 6, 8, 10, 12, 14]),
      sub808: makeRow([0, 6, 10, 13]),
      arp: makeRow([0, 3, 6, 9, 12, 14]),
    },
  },
  idm: {
    label: "Neural Glitch IDM",
    bpm: 136,
    color: "#00f5d4",
    desc: "Polyrhythmic glitch steps + crystalline FM arpeggios",
    grid: {
      kick: makeRow([0, 5, 7, 11]),
      snare: makeRow([4, 9, 13, 15]),
      hat: makeRow([1, 2, 4, 7, 8, 10, 12, 14, 15]),
      sub808: makeRow([0, 5, 11]),
      arp: makeRow([0, 2, 5, 7, 9, 11, 13, 15]),
    },
  },
  afro: {
    label: "Afro / Bossa Sync",
    bpm: 114,
    color: "#f59e0b",
    desc: "Syncopated log-drum groove + warm chord bounce",
    grid: {
      kick: makeRow([0, 6, 8, 14]),
      snare: makeRow([4, 11, 14]),
      hat: makeRow([0, 2, 3, 6, 8, 10, 11, 14]),
      sub808: makeRow([0, 3, 8, 10]),
      arp: makeRow([2, 6, 10, 12, 15]),
    },
  },
  lofi: {
    label: "Lo-Fi / Ambient Drift",
    bpm: 82,
    color: "#7c9cff",
    desc: "Laid-back swung pocket + brush hats + warm pads",
    grid: {
      kick: makeRow([0, 7, 10]),
      snare: makeRow([4, 12]),
      hat: makeRow([0, 2, 4, 6, 8, 10, 12, 14]),
      sub808: makeRow([0, 8]),
      arp: makeRow([1, 5, 9, 13]),
    },
  },
};

export function grooveForGenre(genre: string): GrooveId {
  if (genre.includes("Phonk") || genre.includes("Cyberphonk") || genre.includes("Trap")) return "cyberphonk";
  if (genre.includes("Techno") || genre.includes("Synthwave") || genre.includes("Solaris")) return "techno";
  if (genre.includes("Drum") || genre.includes("Quantum") || genre.includes("Hyperpop")) return "dnb";
  if (genre.includes("IDM") || genre.includes("Psych")) return "idm";
  if (genre.includes("Afro") || genre.includes("Bossa") || genre.includes("Monsoon") || genre.includes("K-Indie")) return "afro";
  return "lofi";
}

export function cloneGrid(g: BeatGrid): BeatGrid {
  return {
    kick: [...g.kick],
    snare: [...g.snare],
    hat: [...g.hat],
    sub808: [...g.sub808],
    arp: [...g.arp],
  };
}

export class TrackSynth {
  ctx: AudioContext | null = null;
  analyser: AnalyserNode | null = null;
  master: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private echoSend: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private shaper: WaveShaperNode | null = null;

  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private track: Track | null = null;
  private loopMode = false;
  private loopConfig: { bpm: number; root: number; mode: "major" | "minor"; groove: GrooveId } = {
    bpm: 132,
    root: 40,
    mode: "minor",
    groove: "cyberphonk",
  };
  private noise: AudioBuffer | null = null;
  private stopAt = 0;
  private rafId: number | null = null;

  onEnded: (() => void) | null = null;
  onStep: ((step16: number) => void) | null = null;

  private customGrid: BeatGrid | null = null;
  private fx: AudioFX = {
    tempoScale: 1,
    cutoff: 0.85,
    echo: 0.24,
    drive: 0.12,
    swing: 0.06,
    mutes: { drums: false, bass: false, chords: false, lead: false },
  };

  private makeDistortionCurve(amount: number) {
    const k = amount * 35;
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = k <= 0.1 ? x : ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  private ensure() {
    if (!this.ctx) {
      const AC: typeof AudioContext =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;

      this.masterFilter = this.ctx.createBiquadFilter();
      this.masterFilter.type = "lowpass";
      this.masterFilter.frequency.value = 14000;
      this.masterFilter.Q.value = 1.4;

      this.shaper = this.ctx.createWaveShaper();
      this.shaper.curve = this.makeDistortionCurve(this.fx.drive);
      this.shaper.oversample = "2x";

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.72;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 5.5;

      // Echo delay bus
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.24;
      const delayFeedback = this.ctx.createGain();
      delayFeedback.gain.value = 0.34;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = "lowpass";
      delayFilter.frequency.value = 3200;
      this.echoSend = this.ctx.createGain();
      this.echoSend.gain.value = this.fx.echo;

      this.master.connect(this.shaper);
      this.shaper.connect(this.masterFilter);
      this.masterFilter.connect(comp);

      this.masterFilter.connect(this.echoSend);
      this.echoSend.connect(this.delayNode);
      this.delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(this.delayNode);
      delayFilter.connect(comp);

      comp.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      const len = this.ctx.sampleRate * 1.2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  getFX(): AudioFX {
    return { ...this.fx, mutes: { ...this.fx.mutes } };
  }

  setFX(patch: Partial<AudioFX>) {
    this.fx = {
      ...this.fx,
      ...patch,
      mutes: patch.mutes ? { ...this.fx.mutes, ...patch.mutes } : this.fx.mutes,
    };
    if (this.ctx && this.masterFilter) {
      const freq = 350 * Math.pow(52, this.fx.cutoff);
      this.masterFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.04);
    }
    if (this.ctx && this.echoSend) {
      this.echoSend.gain.setTargetAtTime(this.fx.echo, this.ctx.currentTime, 0.04);
    }
    if (this.shaper) {
      this.shaper.curve = this.makeDistortionCurve(this.fx.drive);
    }
  }

  setCustomGrid(grid: BeatGrid | null) {
    this.customGrid = grid ? cloneGrid(grid) : null;
  }

  play(track: Track, seconds = 26) {
    const ctx = this.ensure();
    this.stop(true);
    this.track = track;
    this.loopMode = false;
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.06;
    this.stopAt = ctx.currentTime + seconds;

    if (this.delayNode) {
      this.delayNode.delayTime.setValueAtTime((60 / track.tempo) * 0.75, ctx.currentTime);
    }

    const target = Math.pow(10, (track.loudness + 3) / 20) * 0.58;
    this.master!.gain.cancelScheduledValues(ctx.currentTime);
    this.master!.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.master!.gain.exponentialRampToValueAtTime(Math.max(0.04, target), ctx.currentTime + 0.35);

    this.timer = window.setInterval(() => this.schedule(), 22);
    this.schedule();

    const watch = () => {
      if (!this.ctx || !this.track) return;
      if (!this.loopMode && this.ctx.currentTime > this.stopAt) {
        this.fadeOut();
        return;
      }
      this.rafId = requestAnimationFrame(watch);
    };
    this.rafId = requestAnimationFrame(watch);
  }

  playBeatLoop(config: { bpm: number; root?: number; mode?: "major" | "minor"; groove?: GrooveId }, grid: BeatGrid) {
    const ctx = this.ensure();
    this.stop(true);
    this.track = null;
    this.loopMode = true;
    this.customGrid = cloneGrid(grid);
    this.loopConfig = {
      bpm: config.bpm,
      root: config.root ?? 40,
      mode: config.mode ?? "minor",
      groove: config.groove ?? "cyberphonk",
    };
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.05;

    if (this.delayNode) {
      this.delayNode.delayTime.setValueAtTime((60 / this.loopConfig.bpm) * 0.75, ctx.currentTime);
    }

    this.master!.gain.cancelScheduledValues(ctx.currentTime);
    this.master!.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.master!.gain.exponentialRampToValueAtTime(0.42, ctx.currentTime + 0.15);

    this.timer = window.setInterval(() => this.schedule(), 22);
    this.schedule();
  }

  updateBeatLoopBpm(bpm: number) {
    this.loopConfig.bpm = bpm;
  }

  isPlaying() {
    return this.timer !== null;
  }

  triggerPad(pad: PadId, rootMidi = 40) {
    const ctx = this.ensure();
    if (this.master && this.master.gain.value < 0.05 && !this.timer) {
      this.master.gain.cancelScheduledValues(ctx.currentTime);
      this.master.gain.setValueAtTime(0.42, ctx.currentTime);
    }
    const now = ctx.currentTime + 0.005;
    switch (pad) {
      case "kick":
        this.kick(now, 0.85, 165);
        break;
      case "snare":
        this.snare(now, 0.34);
        break;
      case "hat":
        this.hat(now, 0.2, false);
        break;
      case "sub808":
        this.sub808(now, midi(rootMidi - 12), 0.45, 0.55);
        break;
      case "cowbell":
        this.cowbell(now, 0.25);
        break;
      case "fmstab":
        this.fmStab(now, midi(rootMidi + 12), 0.28, 0.32);
        break;
      case "laser":
        this.laser(now, 0.28);
        break;
      case "chord":
        [0, 3, 7, 10].forEach((iv, i) =>
          this.tone(now + i * 0.012, midi(rootMidi + 12 + iv), 0.75, "triangle", 0.14, 2400),
        );
        break;
    }
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!this.track && !this.loopMode) return;
    const baseBpm = this.track ? this.track.tempo : this.loopConfig.bpm;
    const bpm = baseBpm * this.fx.tempoScale;
    const spb = 60 / Math.max(40, bpm);
    const baseStep = spb / 4;

    while (this.nextTime < ctx.currentTime + 0.22) {
      const pos = this.step % 16;
      const swingAmt = pos % 2 === 1 ? baseStep * this.fx.swing : -baseStep * this.fx.swing * 0.5;
      const fireTime = Math.max(ctx.currentTime + 0.005, this.nextTime + swingAmt);
      if (this.track) {
        this.tickTrack(this.step, fireTime, this.track, bpm);
      } else {
        this.tickLoop(this.step, fireTime, bpm);
      }
      const delayMs = Math.max(0, (fireTime - ctx.currentTime) * 1000);
      const stepSnap = pos;
      window.setTimeout(() => this.onStep?.(stepSnap), delayMs);
      this.nextTime += baseStep;
      this.step++;
    }
  }

  private tickLoop(i: number, time: number, bpm: number) {
    const bar = Math.floor(i / 16);
    const pos = i % 16;
    const grid = this.customGrid ?? BEAT_PRESETS[this.loopConfig.groove].grid;
    const root = this.loopConfig.root;
    const scale = this.loopConfig.groove === "cyberphonk" ? SCALES.phrygian : SCALES[this.loopConfig.mode];
    const { mutes } = this.fx;

    if (!mutes.drums) {
      if (grid.kick[pos]) this.kick(time, 0.78, this.loopConfig.groove === "cyberphonk" ? 165 : 140);
      if (grid.snare[pos]) this.snare(time, 0.26);
      if (grid.hat[pos]) this.hat(time, pos % 2 === 0 ? 0.14 : 0.09, this.loopConfig.groove === "lofi");
    }
    if (!mutes.bass && grid.sub808[pos]) {
      const deg = scale[(bar + Math.floor(pos / 4)) % scale.length];
      this.sub808(time, midi(root + deg - 12), spbToS(bpm, 0.7), 0.44);
    }
    if (!mutes.chords && pos === 0) {
      const triad = this.loopConfig.mode === "major" ? [0, 4, 7, 11] : [0, 3, 7, 10];
      triad.forEach((iv, k) =>
        this.tone(time + k * 0.01, midi(root + 12 + iv), spbToS(bpm, 2.8), "triangle", 0.1, 1800),
      );
    }
    if (!mutes.lead && grid.arp[pos]) {
      const deg = scale[(pos + bar * 2) % scale.length];
      if (this.loopConfig.groove === "cyberphonk") {
        this.cowbell(time, 0.18, midi(root + 24 + deg));
      } else {
        this.fmStab(time, midi(root + 24 + deg), 0.22, 0.18);
      }
    }
  }

  private tickTrack(i: number, time: number, t: Track, bpm: number) {
    const bar = Math.floor(i / 16);
    const pos = i % 16;
    const root = 36 + t.keyIdx;
    const groove = grooveForGenre(t.genre);
    const scale = groove === "cyberphonk" ? SCALES.phrygian : groove === "idm" ? SCALES.dorian : SCALES[t.mode];
    const grid = this.customGrid ?? BEAT_PRESETS[groove].grid;
    const { mutes } = this.fx;

    // ---- Drums
    if (!mutes.drums) {
      if (grid.kick[pos] && t.energy > 0.12) {
        this.kick(time, 0.55 + t.energy * 0.42, groove === "cyberphonk" || groove === "dnb" ? 168 : 142);
      }
      if (grid.hat[pos] && t.energy > 0.15) {
        const soft = t.acousticness > 0.5;
        this.hat(time, (soft ? 0.055 : 0.13) * (t.energy * 0.65 + 0.35), soft);
      }
      if (grid.snare[pos] && t.energy > 0.32) {
        this.snare(time, 0.19 * Math.max(0.4, t.energy));
      }
    }

    // ---- Bass / 808
    if (!mutes.bass && grid.sub808[pos]) {
      const deg = scale[(bar * 2 + Math.floor(pos / 6)) % scale.length];
      if (groove === "cyberphonk" || groove === "dnb") {
        this.sub808(time, midi(root + deg - 12), spbToS(bpm, 0.65), 0.4);
      } else {
        this.tone(
          time,
          midi(root + deg - 12),
          spbToS(bpm, 0.5),
          t.acousticness > 0.55 ? "triangle" : "sawtooth",
          0.32,
          360 + t.energy * 260,
        );
      }
    }

    // ---- Pad chords
    if (!mutes.chords && pos === 0) {
      const triad = t.valence > 0.52 ? [0, 4, 7, 11] : [0, 3, 7, 10];
      triad.forEach((iv, k) =>
        this.tone(
          time + k * 0.012,
          midi(root + 12 + iv),
          spbToS(bpm, 3.2),
          t.acousticness > 0.5 ? "sine" : "triangle",
          0.09 + t.valence * 0.05,
          1500,
        ),
      );
    }

    // ---- Lead arp / cyber cowbell / FM stabs
    if (!mutes.lead) {
      const hitArp = this.customGrid
        ? grid.arp[pos]
        : pos % 2 === 1 && Math.random() < (t.instrumentalness > 0.5 ? 0.95 : 0.6) * (0.4 + t.energy * 0.6);
      if (hitArp) {
        const oct = t.energy > 0.72 ? 24 : 12;
        const deg = scale[(pos + bar * 3) % scale.length];
        if (groove === "cyberphonk" && pos % 4 === 2) {
          this.cowbell(time, 0.16, midi(root + 24 + deg));
        } else if (groove === "idm" || groove === "dnb") {
          this.fmStab(time, midi(root + oct + deg), 0.16 + Math.random() * 0.15, 0.16 + t.energy * 0.12);
        } else {
          this.tone(
            time,
            midi(root + oct + deg),
            0.18 + Math.random() * 0.25,
            t.acousticness > 0.45 ? "triangle" : t.energy > 0.78 ? "sawtooth" : "sine",
            0.15 + t.energy * 0.12,
            1000 + t.energy * 4200,
            t.valence < 0.35,
          );
        }
      }
      if (t.speechiness > 0.18 && pos % 4 === 3) {
        this.blip(time, midi(root + 24 + scale[bar % scale.length]), 0.45 + t.speechiness);
      }
    }
  }

  private tone(time: number, freq: number, dur: number, type: OscillatorType, gain: number, cutoff: number, vibrato = false) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = cutoff;
    f.Q.value = 1.4;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(gain, time + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    if (vibrato) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 5.5;
      lg.gain.value = freq * 0.012;
      lfo.connect(lg).connect(osc.frequency);
      lfo.start(time);
      lfo.stop(time + dur);
    }
    osc.connect(f).connect(g).connect(this.master!);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private sub808(time: number, freq: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq * 1.45, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(32, freq), time + 0.06);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 320;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(gain, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(f).connect(g).connect(this.master!);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private fmStab(time: number, freq: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    carrier.type = "sine";
    carrier.frequency.value = freq;
    mod.type = "triangle";
    mod.frequency.value = freq * 2.01;
    modGain.gain.setValueAtTime(freq * 1.5, time);
    modGain.gain.exponentialRampToValueAtTime(12, time + dur * 0.7);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(gain, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    mod.connect(modGain).connect(carrier.frequency);
    carrier.connect(g).connect(this.master!);
    mod.start(time);
    carrier.start(time);
    mod.stop(time + dur + 0.04);
    carrier.stop(time + dur + 0.04);
  }

  private cowbell(time: number, gain: number, baseFreq = 540) {
    const ctx = this.ctx!;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = "square";
    o2.type = "square";
    o1.frequency.value = baseFreq;
    o2.frequency.value = baseFreq * 1.48;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = baseFreq * 1.8;
    f.Q.value = 3.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
    o1.connect(f);
    o2.connect(f);
    f.connect(g).connect(this.master!);
    o1.start(time);
    o2.start(time);
    o1.stop(time + 0.24);
    o2.stop(time + 0.24);
  }

  private laser(time: number, gain: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(1600, time);
    osc.frequency.exponentialRampToValueAtTime(110, time + 0.26);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(2400, time);
    f.frequency.exponentialRampToValueAtTime(420, time + 0.26);
    f.Q.value = 4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);
    osc.connect(f).connect(g).connect(this.master!);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  private kick(time: number, gain: number, startFreq = 145) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);
    osc.connect(g).connect(this.master!);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  private hat(time: number, gain: number, soft: boolean) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise!;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = soft ? 5200 : 8400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + (soft ? 0.09 : 0.045));
    src.connect(f).connect(g).connect(this.master!);
    src.start(time);
    src.stop(time + 0.12);
  }

  private snare(time: number, gain: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise!;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 1950;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
    src.connect(f).connect(g).connect(this.master!);
    src.start(time);
    src.stop(time + 0.2);
  }

  private blip(time: number, freq: number, gain: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(freq, time);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq * 1.6;
    f.Q.value = 6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.07 * gain, time + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
    osc.connect(f).connect(g).connect(this.master!);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  /** 24 normalised spectrum bars for the visualiser. */
  levels(bars = 24): number[] {
    if (!this.analyser) return new Array(bars).fill(0);
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    const out: number[] = [];
    const per = Math.floor(data.length / bars) || 1;
    for (let i = 0; i < bars; i++) {
      let m = 0;
      for (let j = 0; j < per; j++) m = Math.max(m, data[i * per + j] ?? 0);
      out.push(Math.min(1, (m / 255) * 1.35));
    }
    return out;
  }

  private fadeOut() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
    this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    window.setTimeout(() => {
      this.stop();
      this.onEnded?.();
    }, 950);
  }

  stop(silent = false) {
    if (this.timer) { window.clearInterval(this.timer); this.timer = null; }
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
      this.master.gain.exponentialRampToValueAtTime(0.0001, now + (silent ? 0.02 : 0.22));
    }
    this.track = null;
    this.loopMode = false;
    this.onStep?.(-1);
  }
}

export const synth = new TrackSynth();
