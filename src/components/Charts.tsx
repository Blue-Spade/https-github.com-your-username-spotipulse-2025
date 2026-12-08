import {
  Area, Bar, CartesianGrid, Cell, ComposedChart, Legend, Line, ResponsiveContainer,
  Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from "recharts";
import { useMemo, useState } from "react";
import { fmtNum, type Track } from "@/data/dataset";
import { corrMatrix, genreStats, histogram, topArtists, yearlyStats, CORR_FEATURES, type GenreStat } from "@/lib/analysis";
import { Bar as MiniBar } from "@/components/ui";
import { Play } from "lucide-react";

const axis = { stroke: "#475569", fontSize: 10, tickLine: false } as const;
const gridProps = { stroke: "rgba(255,255,255,.07)" } as const;

/* ------------------------------------------------------------ mood map ---- */
export function MoodMap({ tracks, clusters, onPlay }: { tracks: Track[]; clusters: number[]; onPlay: (t: Track) => void }) {
  const data = useMemo(
    () => tracks.map((t, i) => ({ ...t, x: t.energy, y: t.valence, z: t.streams, c: clusters[i] ?? 0 })),
    [tracks, clusters],
  );
  const palette = ["#1ed760", "#22d3ee", "#f0338c", "#a855f7", "#f59e0b", "#84cc16", "#fb7185", "#38bdf8", "#eab308", "#2dd4bf"];
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={330}>
        <ScatterChart margin={{ top: 8, right: 12, bottom: 18, left: -8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="x" name="energy" {...axis} domain={[0, 1]} type="number" label={{ value: "energy →", fill: "#64748b", fontSize: 10, position: "insideBottom", offset: -12 }} />
          <YAxis dataKey="y" name="valence" {...axis} domain={[0, 1]} label={{ value: "valence →", fill: "#64748b", fontSize: 10, angle: -90, position: "insideLeft" }} />
          <ZAxis dataKey="z" range={[18, 340]} />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as Track & { c: number };
              return (
                <div className="rounded-xl border border-white/15 bg-black/85 px-3 py-2 text-xs backdrop-blur">
                  <div className="font-bold text-white">{d.name}</div>
                  <div className="text-slate-400">{d.artist} · {d.genre}</div>
                  <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] text-slate-300">
                    <span>energy <b style={{ color: palette[d.c % palette.length] }}>{d.energy}</b></span>
                    <span>valence <b style={{ color: palette[d.c % palette.length] }}>{d.valence}</b></span>
                    <span>tempo <b>{d.tempo}</b></span>
                    <span>streams <b>{fmtNum(d.streams)}</b></span>
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-[10px] text-spot">
                    <Play size={9} /> click to sonify
                  </div>
                </div>
              );
            }}
          />
          {palette.slice(0, Math.max(...data.map((d) => d.c)) + 1).map((_, i) => (
            <Scatter
              key={i}
              data={data.filter((d) => d.c === i)}
              fill={palette[i % palette.length]}
              fillOpacity={0.55}
              onClick={(e: unknown) => {
                const p = e as { payload?: Track };
                if (p?.payload) onPlay(p.payload);
              }}
              style={{ cursor: "pointer" }}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 -z-0">
        <div className="absolute top-1/2 left-0 h-px w-full bg-white/8" />
        <div className="absolute top-0 left-1/2 h-full w-px bg-white/8" />
        {[
          ["top-2 left-3", "ENERGETIC · HAPPY"],
          ["top-2 right-3", "TURNT · MOODY"],
          ["bottom-2 left-3", "CALM · SWEET"],
          ["bottom-2 right-3", "SAD · STILL"],
        ].map(([pos, label]) => (
          <div key={label} className={`absolute ${pos} text-[9px] tracking-[0.18em] text-slate-500 uppercase`}>
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------- genre radar ---- */
export function GenreBars({ tracks, metric }: { tracks: Track[]; metric: keyof GenreStat }) {
  const stats = genreStats(tracks);
  const max = Math.max(...stats.map((s) => s[metric] as number), 0.001);
  return (
    <div className="space-y-2.5">
      {stats.map((s) => (
        <div key={s.genre} className="group">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-300 group-hover:text-white">{s.genre}</span>
            <span className="tabular-nums text-slate-500">
              {metric === "streams" ? fmtNum(s.streams) : (s[metric] as number).toFixed(2)} · {s.count} trk
            </span>
          </div>
          <MiniBar v={(s[metric] as number) / max} color={s.color} height={7} />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ timeline ---- */
export function Timeline({ tracks }: { tracks: Track[] }) {
  const data = yearlyStats(tracks);
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: -18 }}>
        <defs>
          <linearGradient id="gStreams" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1ed760" stopOpacity={0.7} />
            <stop offset="100%" stopColor="#1ed760" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="year" {...axis} />
        <YAxis yAxisId="l" {...axis} tickFormatter={(v: number) => fmtNum(v)} />
        <YAxis yAxisId="r" orientation="right" domain={[0, 1]} {...axis} />
        <Tooltip
          contentStyle={{ background: "rgba(6,8,16,.92)", border: "1px solid rgba(255,255,255,.14)", borderRadius: 12, fontSize: 12, color: "#e2e8f0" }}
          formatter={((v: number, n: string) => [n === "streams" ? fmtNum(v) : Number(v).toFixed(2), n]) as never}
        />
        <Legend wrapperStyle={{ fontSize: 10, color: "#94a3b8" }} />
        <Area yAxisId="l" dataKey="streams" name="streams" stroke="#1ed760" fill="url(#gStreams)" strokeWidth={2} />
        <Line yAxisId="r" dataKey="energy" name="energy" stroke="#f0338c" strokeWidth={2.5} dot={{ r: 3, fill: "#f0338c" }} />
        <Line yAxisId="r" dataKey="valence" name="valence" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 3, fill: "#22d3ee" }} />
        <Line yAxisId="r" dataKey="acousticness" name="acousticness" stroke="#a855f7" strokeWidth={1.6} strokeDasharray="4 4" dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------- heatmap ---- */
export function Heatmap({ tracks }: { tracks: Track[] }) {
  const [hover, setHover] = useState<[number, number] | null>(null);
  const m = useMemo(() => corrMatrix(tracks), [tracks]);
  const feats = CORR_FEATURES;
  const color = (v: number) => {
    const a = Math.min(1, Math.abs(v));
    return v >= 0 ? `rgba(30,215,96,${0.12 + a * 0.85})` : `rgba(240,51,140,${0.12 + a * 0.85})`;
  };
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[520px]">
        <div className="grid" style={{ gridTemplateColumns: `110px repeat(${feats.length}, minmax(0,1fr))` }}>
          <div />
          {feats.map((f) => (
            <div key={f} className="pb-1 text-center text-[9px] font-semibold tracking-wide text-slate-500 uppercase">
              {f.slice(0, 9)}
            </div>
          ))}
          {feats.map((rf, i) => (
            <div key={rf} className="contents">
              <div className="flex items-center pr-2 text-right text-[10px] font-semibold text-slate-400">{rf}</div>
              {feats.map((cf, j) => {
                const v = m[i][j];
                return (
                  <button
                    key={cf}
                    onMouseEnter={() => setHover([i, j])}
                    onMouseLeave={() => setHover(null)}
                    className="m-[2px] flex h-8 items-center justify-center rounded-md text-[10px] font-bold transition-transform duration-200 hover:z-10 hover:scale-110"
                    style={{ background: i === j ? "rgba(255,255,255,.1)" : color(v), color: Math.abs(v) > 0.45 ? "#05060c" : "#94a3b8" }}
                    title={`${rf} vs ${cf}: r = ${v.toFixed(3)}`}
                  >
                    {i === j ? "—" : v.toFixed(2)}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-4 text-[10px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-6 rounded" style={{ background: "rgba(30,215,96,.85)" }} /> positive r
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-6 rounded" style={{ background: "rgba(240,51,140,.85)" }} /> negative r
          </span>
          {hover && (
            <span className="ml-auto font-mono text-cyan2">
              r({feats[hover[0]]}, {feats[hover[1]]}) = {m[hover[0]][hover[1]].toFixed(3)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ histogram ---- */
export function Distribution({ tracks, feature }: { tracks: Track[]; feature: "tempo" | "loudness" | "durationMs" | "energy" }) {
  const values = tracks.map((t) => (feature === "durationMs" ? t.durationMs / 60000 : (t[feature] as number)));
  const lo = feature === "tempo" ? 50 : feature === "loudness" ? -24 : feature === "durationMs" ? 1.5 : 0;
  const hi = feature === "tempo" ? 185 : feature === "loudness" ? 0 : feature === "durationMs" ? 8 : 1;
  const data = histogram(values, 26, lo, hi);
  const label = feature === "durationMs" ? "minutes" : feature === "tempo" ? "BPM" : feature === "loudness" ? "dB" : "level";
  return (
    <ResponsiveContainer width="100%" height={190}>
      <ComposedChart data={data} margin={{ top: 8, right: 6, bottom: 12, left: -24 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="bin" {...axis} tickFormatter={((v: number) => (feature === "energy" ? v.toFixed(1) : String(v))) as never} label={{ value: label, fill: "#64748b", fontSize: 10, position: "insideBottom", offset: -10 }} />
        <YAxis {...axis} />
        <Tooltip
          contentStyle={{ background: "rgba(6,8,16,.92)", border: "1px solid rgba(255,255,255,.14)", borderRadius: 12, fontSize: 11 }}
          formatter={((v: number) => [`${v} tracks`, "count"]) as never}
          labelFormatter={((l: number) => `${label}: ${l}`) as never}
        />
        <Bar dataKey="count" radius={[3, 3, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={i % 3 === 0 ? "#22d3ee" : i % 3 === 1 ? "#1ed760" : "#a855f7"} fillOpacity={0.85} />
          ))}
        </Bar>
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/* ----------------------------------------------------------- top artists -- */
export function TopArtists({ tracks, onPlay }: { tracks: Track[]; onPlay: (t: Track) => void }) {
  const rows = topArtists(tracks, 8);
  const max = Math.max(...rows.map((r) => r.streams));
  return (
    <div className="space-y-2">
      {rows.map((r, i) => {
        const top = tracks.find((t) => t.artist === r.artist && t.artist === r.artist)!;
        const best = tracks.filter((t) => t.artist === r.artist).sort((a, b) => b.streams - a.streams)[0] ?? top;
        return (
          <div key={r.artist} className="glass glass-hover flex items-center gap-3 rounded-xl px-3 py-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs font-black" style={{ background: `${r.color}22`, color: r.color, border: `1px solid ${r.color}55` }}>
              {i + 1}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-bold text-white">{r.artist}</span>
                <span className="shrink-0 text-[11px] tabular-nums text-slate-400">{fmtNum(r.streams)} streams</span>
              </div>
              <div className="mt-1"><MiniBar v={r.streams / max} color={r.color} height={5} /></div>
              <button onClick={() => best && onPlay(best)} className="mt-1 flex items-center gap-1 truncate text-[10px] text-slate-500 transition hover:text-spot">
                <Play size={9} /> {best?.name} · {r.genre}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
