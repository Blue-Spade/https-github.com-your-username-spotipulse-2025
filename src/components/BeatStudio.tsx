import { useEffect, useState } from "react";
import type { Track } from "@/data/dataset";
import {
  BEAT_PRESETS,
  cloneGrid,
  grooveForGenre,
  synth,
  type AudioFX,
  type BeatGrid,
  type BeatLane,
  type GrooveId,
  type PadId,
} from "@/lib/audio";
import { Chip, Panel, Reveal } from "@/components/ui";
import { Cpu, Flame, Play, Shuffle, Sliders, Sparkles, Square, Trash2, Volume2, VolumeX, Waves } from "lucide-react";

const LANES: { key: BeatLane; label: string; color: string }[] = [
  { key: "kick", label: "KICK", color: "#1ed760" },
  { key: "snare", label: "SNARE", color: "#22d3ee" },
  { key: "hat", label: "HI-HAT", color: "#facc15" },
  { key: "sub808", label: "808 SUB", color: "#f0338c" },
  { key: "arp", label: "CYBER ARP", color: "#a855f7" },
];

const PADS: { id: PadId; label: string; keyHint: string; color: string }[] = [
  { id: "kick", label: "Cyber Kick", keyHint: "1", color: "#1ed760" },
  { id: "snare", label: "Crisp Snare", keyHint: "2", color: "#22d3ee" },
  { id: "hat", label: "Trap Hat", keyHint: "3", color: "#facc15" },
  { id: "sub808", label: "Sub 808", keyHint: "4", color: "#ff2a6d" },
  { id: "cowbell", label: "Phonk Bell", keyHint: "5", color: "#f59e0b" },
  { id: "fmstab", label: "FM Stab", keyHint: "6", color: "#00f5d4" },
  { id: "laser", label: "Laser Sweep", keyHint: "7", color: "#3b82f6" },
  { id: "chord", label: "Neon Chord", keyHint: "8", color: "#a855f7" },
];

export default function BeatStudio({
  currentTrack,
  onStopTrack,
}: {
  currentTrack: Track | null;
  onStopTrack: () => void;
}) {
  const [preset, setPreset] = useState<GrooveId>("cyberphonk");
  const [grid, setGrid] = useState<BeatGrid>(() => cloneGrid(BEAT_PRESETS.cyberphonk.grid));
  const [bpm, setBpm] = useState<number>(BEAT_PRESETS.cyberphonk.bpm);
  const [looping, setLooping] = useState(false);
  const [activeStep, setActiveStep] = useState<number>(-1);
  const [activePad, setActivePad] = useState<PadId | null>(null);
  const [fx, setFxState] = useState<AudioFX>(() => synth.getFX());

  // Keep studio playhead synced to synth steps
  useEffect(() => {
    synth.onStep = (step) => setActiveStep(step);
    return () => {
      synth.onStep = null;
    };
  }, []);

  // When a dataset track starts playing, exit standalone loop indicator & optionally sync groove display
  useEffect(() => {
    if (currentTrack) {
      setLooping(false);
      const g = grooveForGenre(currentTrack.genre);
      setPreset(g);
    }
  }, [currentTrack]);

  // Keyboard shortcuts 1-8 for live cyber pads
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < PADS.length) {
        const pad = PADS[idx];
        firePad(pad.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentTrack]);

  const firePad = (id: PadId) => {
    const root = currentTrack ? 36 + currentTrack.keyIdx : 40;
    synth.triggerPad(id, root);
    setActivePad(id);
    window.setTimeout(() => setActivePad((cur) => (cur === id ? null : cur)), 150);
  };

  const applyGrid = (next: BeatGrid) => {
    setGrid(next);
    synth.setCustomGrid(next);
  };

  const selectPreset = (id: GrooveId) => {
    const def = BEAT_PRESETS[id];
    setPreset(id);
    setBpm(def.bpm);
    const next = cloneGrid(def.grid);
    applyGrid(next);
    if (looping) {
      synth.updateBeatLoopBpm(def.bpm);
    }
  };

  const toggleStep = (lane: BeatLane, col: number) => {
    const next = cloneGrid(grid);
    next[lane][col] = !next[lane][col];
    applyGrid(next);
    if (next[lane][col]) {
      const padMap: Record<BeatLane, PadId> = {
        kick: "kick",
        snare: "snare",
        hat: "hat",
        sub808: "sub808",
        arp: preset === "cyberphonk" ? "cowbell" : "fmstab",
      };
      firePad(padMap[lane]);
    }
  };

  const randomizeGrid = () => {
    const next: BeatGrid = {
      kick: Array.from({ length: 16 }, (_, i) => (i % 4 === 0 ? Math.random() < 0.78 : Math.random() < 0.22)),
      snare: Array.from({ length: 16 }, (_, i) => (i === 4 || i === 12 ? Math.random() < 0.9 : Math.random() < 0.14)),
      hat: Array.from({ length: 16 }, (_, i) => (i % 2 === 0 ? Math.random() < 0.72 : Math.random() < 0.36)),
      sub808: Array.from({ length: 16 }, (_, i) => (i === 0 ? true : Math.random() < 0.26)),
      arp: Array.from({ length: 16 }, () => Math.random() < 0.38),
    };
    applyGrid(next);
  };

  const clearGrid = () => {
    applyGrid({
      kick: new Array(16).fill(false),
      snare: new Array(16).fill(false),
      hat: new Array(16).fill(false),
      sub808: new Array(16).fill(false),
      arp: new Array(16).fill(false),
    });
  };

  const toggleLoop = () => {
    if (looping) {
      synth.stop();
      setLooping(false);
    } else {
      onStopTrack();
      setLooping(true);
      synth.playBeatLoop(
        {
          bpm,
          groove: preset,
          mode: preset === "afro" ? "major" : "minor",
          root: 40,
        },
        grid,
      );
    }
  };

  const updateFx = (patch: Partial<AudioFX>) => {
    synth.setFX(patch);
    setFxState(synth.getFX());
  };

  const toggleMute = (stem: keyof AudioFX["mutes"]) => {
    updateFx({ mutes: { ...fx.mutes, [stem]: !fx.mutes[stem] } });
  };

  return (
    <div className="space-y-6">
      <Reveal>
        <Panel glow="cyan" className="border border-cyan2/20">
          {/* Header & Transport */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan2/40 bg-cyan2/10 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-cyan2 uppercase">
                  <Cpu size={11} /> Live Synth Engine
                </span>
                {currentTrack && !looping && (
                  <span className="rounded-full border border-spot/40 bg-spot/10 px-2.5 py-0.5 text-[10px] font-semibold text-spot">
                    Live Remixing: {currentTrack.name} ({Math.round(currentTrack.tempo * fx.tempoScale)} BPM)
                  </span>
                )}
              </div>
              <h3 className="mt-2 text-xl font-black text-white sm:text-2xl">
                16-Step Neon Beat Sequencer &amp; Soundboard
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Program beats on the grid, hit keys <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan2">1–8</code> to jam on the cyber pads, or tweak filter &amp; echo while any Spotify track plays.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={toggleLoop}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  looping
                    ? "bg-magenta text-white shadow-[0_0_24px_rgba(240,51,140,0.6)]"
                    : "bg-spot text-ink shadow-[0_0_24px_rgba(30,215,96,0.5)] hover:brightness-110"
                }`}
              >
                {looping ? <Square size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                {looping ? "Stop Beat Loop" : "Play Beat Loop"}
              </button>
              <button
                onClick={randomizeGrid}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan2/50 hover:text-cyan2"
              >
                <Shuffle size={13} /> Mutate
              </button>
              <button
                onClick={clearGrid}
                className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/4 px-3 py-2.5 text-xs font-semibold text-slate-400 transition hover:border-magenta/50 hover:text-magenta"
              >
                <Trash2 size={13} /> Clear
              </button>
            </div>
          </div>

          {/* Preset Grooves */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase">Groove presets</span>
            {(Object.keys(BEAT_PRESETS) as GrooveId[]).map((id) => {
              const p = BEAT_PRESETS[id];
              return (
                <Chip key={id} active={preset === id} color={p.color} onClick={() => selectPreset(id)} className="text-[11px]">
                  {p.label}
                </Chip>
              );
            })}
          </div>

          {/* 16-Step Matrix */}
          <div className="mt-5 overflow-x-auto pb-2">
            <div className="min-w-[680px] space-y-2">
              {LANES.map((lane) => (
                <div key={lane.key} className="flex items-center gap-2">
                  <div className="w-24 shrink-0 font-mono text-[10px] font-bold tracking-wider" style={{ color: lane.color }}>
                    {lane.label}
                  </div>
                  <div className="grid flex-1 grid-cols-16 gap-1.5">
                    {grid[lane.key].map((on, col) => {
                      const isPlayhead = activeStep === col;
                      const beatStart = col % 4 === 0;
                      return (
                        <button
                          key={col}
                          onClick={() => toggleStep(lane.key, col)}
                          aria-label={`${lane.label} step ${col + 1}`}
                          className={`relative h-9 rounded-lg border transition-all duration-100 ${
                            beatStart ? "ring-1 ring-white/10" : ""
                          } ${isPlayhead ? "scale-105 ring-2 ring-white/80" : ""}`}
                          style={{
                            background: on ? lane.color : isPlayhead ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.04)",
                            borderColor: on ? lane.color : "rgba(255,255,255,0.08)",
                            boxShadow: on
                              ? isPlayhead
                                ? `0 0 22px ${lane.color}`
                                : `0 0 12px -2px ${lane.color}88`
                              : undefined,
                            opacity: on ? 1 : 0.72,
                          }}
                        >
                          {col % 4 === 0 && !on && (
                            <span className="absolute inset-0 flex items-center justify-center font-mono text-[8px] text-white/20">
                              {col / 4 + 1}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stem Mixer + Live FX */}
          <div className="mt-6 grid gap-4 border-t border-white/8 pt-5 lg:grid-cols-[260px_1fr]">
            <div className="rounded-2xl border border-white/8 bg-black/30 p-3.5">
              <div className="mb-2.5 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase">
                <Waves size={12} className="text-spot" /> Live Stem Mixer
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["drums", "Drums", "#1ed760"],
                    ["bass", "Bass / 808", "#f0338c"],
                    ["chords", "Pad Chords", "#22d3ee"],
                    ["lead", "Lead Arp", "#a855f7"],
                  ] as const
                ).map(([key, label, color]) => {
                  const muted = fx.mutes[key];
                  return (
                    <button
                      key={key}
                      onClick={() => toggleMute(key)}
                      className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition"
                      style={{
                        borderColor: muted ? "rgba(255,255,255,0.08)" : `${color}77`,
                        background: muted ? "rgba(255,255,255,0.03)" : `${color}1f`,
                        color: muted ? "#64748b" : "#ffffff",
                      }}
                    >
                      <span>{label}</span>
                      {muted ? <VolumeX size={13} /> : <Volume2 size={13} style={{ color }} />}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                <span>Loop BPM</span>
                <span className="font-mono font-bold text-white">{bpm} BPM</span>
              </div>
              <input
                type="range"
                min={70}
                max={180}
                step={1}
                value={bpm}
                onChange={(e) => {
                  const nextBpm = +e.target.value;
                  setBpm(nextBpm);
                  synth.updateBeatLoopBpm(nextBpm);
                }}
                className="mt-1.5 w-full"
              />
            </div>

            <div className="rounded-2xl border border-white/8 bg-black/30 p-3.5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase">
                  <Sliders size={12} className="text-cyan2" /> Real-Time Cyber FX Rack
                </div>
                <button
                  onClick={() =>
                    updateFx({ tempoScale: 1, cutoff: 0.85, echo: 0.24, drive: 0.12, swing: 0.06 })
                  }
                  className="text-[10px] font-semibold text-slate-500 transition hover:text-cyan2"
                >
                  reset FX
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Filter Cutoff",
                    val: `${Math.round(fx.cutoff * 100)}%`,
                    min: 0.12,
                    max: 1,
                    step: 0.01,
                    value: fx.cutoff,
                    onChange: (v: number) => updateFx({ cutoff: v }),
                  },
                  {
                    label: "Space Echo",
                    val: `${Math.round((fx.echo / 0.65) * 100)}%`,
                    min: 0,
                    max: 0.65,
                    step: 0.01,
                    value: fx.echo,
                    onChange: (v: number) => updateFx({ echo: v }),
                  },
                  {
                    label: "Overdrive",
                    val: `${Math.round(fx.drive * 100)}%`,
                    min: 0,
                    max: 1,
                    step: 0.02,
                    value: fx.drive,
                    onChange: (v: number) => updateFx({ drive: v }),
                  },
                  {
                    label: "Speed Shift",
                    val: `${fx.tempoScale.toFixed(2)}×`,
                    min: 0.75,
                    max: 1.35,
                    step: 0.01,
                    value: fx.tempoScale,
                    onChange: (v: number) => updateFx({ tempoScale: v }),
                  },
                ].map((ctrl) => (
                  <div key={ctrl.label} className="rounded-xl border border-white/6 bg-white/3 p-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">{ctrl.label}</span>
                      <span className="font-mono font-bold text-cyan2">{ctrl.val}</span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={ctrl.step}
                      value={ctrl.value}
                      onChange={(e) => ctrl.onChange(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </Reveal>

      {/* Playable Cyber Soundboard */}
      <Reveal delay={80}>
        <Panel glow="magenta">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-white">
                <Flame size={16} className="text-magenta" /> Cyber Soundboard · Live Jam Pads
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Tap pads or press number keys <code className="rounded bg-white/10 px-1 text-magenta">1–8</code> to layer live hits over any playing track.
              </p>
            </div>
            <span className="flex items-center gap-1.5 rounded-full border border-magenta/30 bg-magenta/10 px-3 py-1 text-[10px] font-bold text-magenta">
              <Sparkles size={11} /> Zero-Latency Web Audio
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {PADS.map((pad) => {
              const hit = activePad === pad.id;
              return (
                <button
                  key={pad.id}
                  onMouseDown={() => firePad(pad.id)}
                  className="group relative flex h-24 flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition-all duration-100 active:scale-95"
                  style={{
                    borderColor: hit ? pad.color : `${pad.color}44`,
                    background: hit
                      ? `linear-gradient(155deg, ${pad.color}55, ${pad.color}22)`
                      : `linear-gradient(155deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))`,
                    boxShadow: hit ? `0 0 28px ${pad.color}88` : undefined,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="h-2.5 w-2.5 rounded-full transition-transform group-hover:scale-125"
                      style={{ background: pad.color, boxShadow: `0 0 10px ${pad.color}` }}
                    />
                    <span className="rounded border border-white/15 bg-black/40 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                      {pad.keyHint}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">{pad.label}</div>
                    <div className="text-[9px] tracking-wider uppercase" style={{ color: pad.color }}>
                      trigger
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>
      </Reveal>
    </div>
  );
}
