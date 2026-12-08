import { useEffect, useRef, useState } from "react";
import { fmtNum, type Track } from "@/data/dataset";
import { synth } from "@/lib/audio";
import { Panel } from "@/components/ui";
import { Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, Sliders, Sparkles } from "lucide-react";

const BARS = 28;

export default function Player({
  track,
  queue,
  onPick,
}: {
  track: Track | null;
  queue: Track[];
  onPick: (t: Track) => void;
}) {
  const [levels, setLevels] = useState<number[]>(new Array(BARS).fill(0));
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [autoNext, setAutoNext] = useState(true);
  const [echoBoost, setEchoBoost] = useState(false);
  const raf = useRef<number | null>(null);
  const autoNextRef = useRef(autoNext);
  autoNextRef.current = autoNext;

  useEffect(() => {
    if (!track) return;
    setPlaying(true);
    setProgress(0);
    synth.play(track, 26);
    synth.onEnded = () => {
      if (autoNextRef.current && queue.length > 1) {
        const curIdx = queue.findIndex((t) => t.id === track.id);
        const nextTrack = queue[(curIdx + 1) % queue.length];
        if (nextTrack) {
          onPick(nextTrack);
          return;
        }
      }
      setPlaying(false);
      setLevels(new Array(BARS).fill(0));
    };
    const start = performance.now();
    let last = 0;
    const loop = () => {
      const now = performance.now();
      if (now - last > 40) {
        last = now;
        setLevels(synth.levels(BARS));
        setProgress(Math.min(1, (now - start) / 26000));
      }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      synth.stop();
    };
  }, [track]);

  const idx = track ? queue.findIndex((t) => t.id === track.id) : -1;
  const next = () => idx >= 0 && queue.length > 0 && onPick(queue[(idx + 1) % queue.length]);
  const prev = () => idx >= 0 && queue.length > 0 && onPick(queue[(idx - 1 + queue.length) % queue.length]);
  const shuffle = () => {
    if (!queue.length) return;
    const pick = queue[Math.floor(Math.random() * queue.length)];
    if (pick) onPick(pick);
  };
  const toggleEcho = () => {
    const nextVal = !echoBoost;
    setEchoBoost(nextVal);
    synth.setFX({ echo: nextVal ? 0.52 : 0.2, drive: nextVal ? 0.28 : 0.12 });
  };

  if (!track) return null;
  const bass = levels.length ? (levels[0] + levels[1] + levels[2]) / 3 : 0;

  return (
    <div className="fixed bottom-0 left-0 z-50 w-full px-3 pb-3">
      <Panel glow="cyan" className="mx-auto max-w-6xl rounded-2xl border border-cyan2/25 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3.5">
          <div className="flex items-center gap-1.5">
            <button
              onClick={prev}
              disabled={queue.length < 2}
              title="Previous track"
              className="grid h-8 w-8 place-items-center rounded-full border border-white/12 text-slate-300 transition hover:border-spot/60 hover:text-spot disabled:opacity-30"
            >
              <SkipBack size={13} />
            </button>
            <button
              onClick={() => {
                if (playing) {
                  synth.stop();
                  setPlaying(false);
                } else {
                  synth.play(track, 26);
                  setPlaying(true);
                }
              }}
              className="grid h-11 w-11 place-items-center rounded-full bg-spot text-ink shadow-[0_0_28px_-4px_#1ed760] transition hover:scale-105"
            >
              {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
            </button>
            <button
              onClick={next}
              disabled={queue.length < 2}
              title="Next track"
              className="grid h-8 w-8 place-items-center rounded-full border border-white/12 text-slate-300 transition hover:border-spot/60 hover:text-spot disabled:opacity-30"
            >
              <SkipForward size={13} />
            </button>
            <button
              onClick={shuffle}
              disabled={queue.length < 2}
              title="Play random track"
              className="grid h-8 w-8 place-items-center rounded-full border border-white/12 text-slate-300 transition hover:border-cyan2/60 hover:text-cyan2 disabled:opacity-30"
            >
              <Shuffle size={13} />
            </button>
          </div>

          {/* spinning reactive disc */}
          <div
            className="relative h-11 w-11 shrink-0 transition-transform duration-75"
            style={{ transform: `scale(${1 + bass * 0.14})` }}
          >
            <div className="absolute inset-0 rounded-full border-[6px] border-[#0b0b12] bg-[#111219]" />
            <div
              className="absolute inset-0 animate-[spin360_3.4s_linear_infinite] rounded-full border border-white/10"
              style={{
                background: `conic-gradient(from 0deg, ${track.genreColor}55, transparent 30%, ${track.genreColor}44 60%, transparent 90%)`,
                boxShadow: playing ? `0 0 18px ${track.genreColor}66` : undefined,
              }}
            />
            <div
              className="absolute top-1/2 left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ background: track.genreColor }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="truncate text-sm font-bold text-white">{track.name}</span>
              <span className="shrink-0 text-[10px] font-semibold" style={{ color: track.genreColor }}>
                {track.genre}
              </span>
            </div>
            <div className="truncate text-[11px] text-slate-400">
              {track.artist} · {fmtNum(track.streams)} streams · {track.tempo} bpm · {track.key} {track.mode}
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="text-[9px] tabular-nums text-slate-500">{Math.round(progress * 26)}s</span>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/8">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-spot via-cyan2 to-magenta"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
              <span className="text-[9px] text-slate-500">26s</span>
            </div>
          </div>

          {/* live spectrum */}
          <div className="hidden h-10 items-end gap-[3px] sm:flex">
            {levels.map((l, i) => (
              <div
                key={i}
                className="w-[4px] rounded-full transition-[height] duration-75"
                style={{
                  height: `${Math.max(3, l * 40)}px`,
                  background: `linear-gradient(180deg,#22d3ee,#1ed760)`,
                  opacity: 0.35 + l * 0.65,
                  boxShadow: l > 0.6 ? "0 0 10px #1ed76099" : undefined,
                }}
              />
            ))}
          </div>

          {/* Quick Cyber Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setAutoNext((v) => !v)}
              title="Auto-DJ next track when preview ends"
              className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[10px] font-bold transition ${
                autoNext
                  ? "border-spot/50 bg-spot/15 text-spot"
                  : "border-white/12 bg-white/4 text-slate-400 hover:text-white"
              }`}
            >
              <Repeat size={11} /> Auto-DJ
            </button>
            <button
              onClick={toggleEcho}
              title="Toggle Space Echo & Overdrive"
              className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[10px] font-bold transition ${
                echoBoost
                  ? "border-magenta/50 bg-magenta/15 text-magenta"
                  : "border-white/12 bg-white/4 text-slate-400 hover:text-white"
              }`}
            >
              <Sparkles size={11} /> Echo
            </button>
            <a
              href="#studio"
              title="Open Beat Studio & FX"
              className="hidden items-center gap-1 rounded-xl border border-cyan2/40 bg-cyan2/10 px-2.5 py-1.5 text-[10px] font-bold text-cyan2 transition hover:bg-cyan2/20 md:flex"
            >
              <Sliders size={11} /> Studio
            </a>
          </div>
        </div>
      </Panel>
    </div>
  );
}
