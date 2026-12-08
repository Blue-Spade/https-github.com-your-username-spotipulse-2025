import { useMemo, useState } from "react";
import { CLUSTER_FEATURES, moodName, type KMeansResult } from "@/lib/analysis";
import { fmtDur, type Track } from "@/data/dataset";
import { Bar as MiniBar, Chip, Panel, Reveal } from "@/components/ui";
import { Play, Radio } from "lucide-react";

const PALETTE = ["#1ed760", "#22d3ee", "#f0338c", "#a855f7", "#f59e0b", "#84cc16", "#fb7185", "#38bdf8", "#eab308"];

export default function MoodRadio({ tracks, km, onPlay }: { tracks: Track[]; km: KMeansResult; onPlay: (t: Track) => void }) {
  const moods = useMemo(() => {
    return km.centroids
      .map((c, ci) => {
        const pts = tracks.filter((_, i) => km.assignments[i] === ci);
        return { ci, name: moodName(c, CLUSTER_FEATURES), color: PALETTE[ci % PALETTE.length], pts };
      })
      .filter((m) => m.pts.length > 2)
      .sort((a, b) => b.pts.length - a.pts.length);
  }, [tracks, km]);

  const [mood, setMood] = useState<string>(moods[0]?.name ?? "");
  const [minutes, setMinutes] = useState(40);
  const selected = moods.find((m) => m.name === mood) ?? moods[0];

  /** Greedy set builder holding a drifting energy curve — mirrors mood_radio() in 05_recommender.py */
  const set = useMemo(() => {
    if (!selected) return [] as { track: Track; cum: number; target: number }[];
    const pool = [...selected.pts].sort((a, b) => b.streams - a.streams);
    let target = pool.reduce((s, t) => s + t.energy, 0) / pool.length;
    const picked: { track: Track; cum: number; target: number }[] = [];
    let total = 0;
    for (const t of pool) {
      if (Math.abs(t.energy - target) > 0.13) continue;
      picked.push({ track: t, cum: total, target });
      total += t.durationMs / 60000;
      target = Math.min(1, Math.max(0, target + (t.valence > 0.5 ? 0.02 : -0.02)));
      if (total >= minutes) break;
    }
    return picked;
  }, [selected, minutes]);

  const maxDur = Math.max(...set.map((s) => s.track.durationMs), 1);

  if (!selected) return null;

  return (
    <Reveal delay={80}>
      <Panel glow="magenta">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-white">
              <Radio size={16} className="text-magenta" /> Mood radio · automatic DJ set
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Greedy set-builder that walks an energy curve: every pick must sit within ±0.13 of the running target, then the
              target drifts up or down with the track's valence. Same algorithm as{" "}
              <code className="rounded bg-white/8 px-1 text-magenta">mood_radio()</code>.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">length</span>
            <input type="range" min={15} max={90} step={5} value={minutes} onChange={(e) => setMinutes(+e.target.value)} className="w-32" />
            <span className="text-[11px] font-bold text-white tabular-nums">{minutes} min</span>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-1.5">
          {moods.map((m) => (
            <Chip key={m.ci} active={m.name === selected.name} color={m.color} onClick={() => setMood(m.name)}>
              {m.name} · {m.pts.length}
            </Chip>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_240px]">
          {/* energy curve */}
          <div className="rounded-2xl border border-white/8 bg-black/30 p-3">
            <div className="mb-2 flex items-center justify-between text-[10px] tracking-[0.2em] text-slate-500 uppercase">
              <span>energy curve</span>
              <span style={{ color: selected.color }}>{set.length} tracks · {set.reduce((s, x) => s + x.track.durationMs / 60000, 0).toFixed(1)} min</span>
            </div>
            <svg viewBox="0 0 600 130" className="h-32 w-full">
              <defs>
                <linearGradient id="setFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={selected.color} stopOpacity="0.55" />
                  <stop offset="100%" stopColor={selected.color} stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0, 0.25, 0.5, 0.75, 1].map((g) => (
                <line key={g} x1="0" y1={130 - g * 120} x2="600" y2={130 - g * 120} stroke="rgba(255,255,255,.07)" />
              ))}
              {set.length > 1 && (
                <>
                  <polyline
                    points={set.map((s, i) => `${(i / (set.length - 1)) * 600},${130 - s.track.energy * 120}`).join(" ")}
                    fill="none"
                    stroke={selected.color}
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={`0,130 ${set.map((s, i) => `${(i / (set.length - 1)) * 600},${130 - s.track.energy * 120}`).join(" ")} 600,130`}
                    fill="url(#setFill)"
                  />
                  {set.map((s, i) => (
                    <circle
                      key={s.track.id}
                      cx={(i / (set.length - 1)) * 600}
                      cy={130 - s.track.energy * 120}
                      r={3 + (s.track.streams / 1e9) * 6}
                      fill={selected.color}
                    />
                  ))}
                </>
              )}
            </svg>
            <div className="mt-1 flex justify-between text-[9px] text-slate-600">
              <span>0.0</span><span>energy 0.5</span><span>1.0</span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-2xl border border-white/8 bg-black/30 p-3">
            <div>
              <div className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">Selected mood</div>
              <div className="text-base font-black" style={{ color: selected.color }}>{selected.name}</div>
              <div className="mt-1 text-[11px] text-slate-400">{selected.pts.length} candidate tracks in this cluster</div>
            </div>
            <div className="space-y-1.5">
              {([
                ["avg energy", selected.pts.reduce((s, t) => s + t.energy, 0) / selected.pts.length],
                ["avg valence", selected.pts.reduce((s, t) => s + t.valence, 0) / selected.pts.length],
                ["avg skip", selected.pts.reduce((s, t) => s + t.skipRate, 0) / selected.pts.length],
              ] as const).map(([l, v]) => (
                <div key={l}>
                  <div className="flex justify-between text-[10px] text-slate-500"><span>{l}</span><span className="tabular-nums">{v.toFixed(2)}</span></div>
                  <MiniBar v={v} color={selected.color} height={4} />
                </div>
              ))}
            </div>
            <button
              onClick={() => set[0] && onPlay(set[0].track)}
              className="flex items-center justify-center gap-2 rounded-xl bg-spot px-3 py-2 text-[11px] font-bold text-ink transition hover:brightness-110"
            >
              <Play size={11} fill="currentColor" /> start the set
            </button>
          </div>
        </div>

        {/* set list */}
        <div className="mt-4 grid gap-1.5 sm:grid-cols-2">
          {set.map((s, i) => (
            <button
              key={s.track.id}
              onClick={() => onPlay(s.track)}
              className="glass glass-hover group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left"
            >
              <span className="w-5 shrink-0 text-right font-mono text-[10px] text-slate-600">{i + 1}</span>
              <span className="h-6 w-1 shrink-0 rounded-full" style={{ background: selected.color, opacity: 0.35 + s.track.energy * 0.65 }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-bold text-white">{s.track.name}</span>
                <span className="block truncate text-[10px] text-slate-500">{s.track.artist} · {fmtDur(s.track.durationMs)}</span>
                <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/8">
                  <span className="block h-full rounded-full" style={{ width: `${(s.track.durationMs / maxDur) * 100}%`, background: selected.color }} />
                </span>
              </span>
              <span className="shrink-0 text-right text-[9px] text-slate-500">
                <span className="block tabular-nums text-slate-300">{s.track.energy.toFixed(2)} e</span>
                <span className="block">{s.track.tempo} bpm</span>
              </span>
            </button>
          ))}
        </div>
      </Panel>
    </Reveal>
  );
}
