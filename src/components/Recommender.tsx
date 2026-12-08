import { useMemo, useState } from "react";
import { recommend } from "@/lib/analysis";
import { fmtNum, type Track } from "@/data/dataset";
import { Bar as MiniBar, Panel, Reveal } from "@/components/ui";
import { Play, Search, Sparkles, ArrowRight } from "lucide-react";

export default function Recommender({ tracks, onPlay }: { tracks: Track[]; onPlay: (t: Track) => void }) {
  const pool = useMemo(() => [...tracks].sort((a, b) => b.popularity - a.popularity).slice(0, 120), [tracks]);
  const [seedId, setSeedId] = useState<string>(pool[0]?.id ?? "");
  const [q, setQ] = useState("");
  const seed = tracks.find((t) => t.id === seedId) ?? pool[0];
  const recs = useMemo(() => (seed ? recommend(seed, tracks, 6) : []), [seed, tracks]);
  const options = useMemo(
    () => (q ? pool.filter((t) => `${t.name} ${t.artist} ${t.genre}`.toLowerCase().includes(q.toLowerCase())).slice(0, 8) : pool.slice(0, 8)),
    [q, pool],
  );

  if (!seed) return null;

  const cmp = (a: number, b: number) => 1 - Math.min(1, Math.abs(a - b));

  return (
    <Reveal>
      <Panel glow="cyan">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-white">
              <Sparkles size={16} className="text-cyan2" /> Content-based recommender
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Cosine similarity over 8 weighted, scaled audio dimensions (+0.06 same-genre bonus) — exactly what{" "}
              <code className="rounded bg-white/8 px-1 text-cyan2">05_recommender.py</code> does with a sparse 650×650 matrix.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span className="rounded-full border border-white/10 bg-white/4 px-2 py-1">650 × 650 matrix</span>
            <span className="rounded-full border border-white/10 bg-white/4 px-2 py-1">hit-rate@5 evaluated</span>
          </div>
        </div>

        {/* seed picker */}
        <div className="relative mb-5">
          <div className="glass flex items-center gap-2 rounded-2xl px-3 py-2">
            <Search size={14} className="shrink-0 text-slate-500" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Search the catalogue — try "${pool[1]?.name ?? "Neon Skyline"}"`}
              className="w-full bg-transparent text-sm text-white placeholder:text-slate-600 focus:outline-none"
            />
            <button
              onClick={() => onPlay(seed)}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-spot px-3 py-1.5 text-[11px] font-bold text-ink transition hover:brightness-110"
            >
              <Play size={10} fill="currentColor" /> sonify
            </button>
          </div>
          {q && (
            <div className="absolute top-full z-20 mt-2 w-full overflow-hidden rounded-2xl border border-white/12 bg-[#0a0d18]/95 backdrop-blur">
              {options.length === 0 && <div className="px-3 py-3 text-xs text-slate-500">No match in the current filter.</div>}
              {options.map((o) => (
                <button
                  key={o.id}
                  onClick={() => { setSeedId(o.id); setQ(""); }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition hover:bg-white/6"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: o.genreColor }} />
                  <span className="font-semibold text-white">{o.name}</span>
                  <span className="truncate text-slate-500">{o.artist}</span>
                  <span className="ml-auto shrink-0 text-slate-600">{o.tempo}bpm</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-[260px_1fr]">
          {/* seed card */}
          <div className="glass rounded-2xl p-4">
            <div className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">Seed track</div>
            <div className="mt-1 text-lg leading-tight font-bold text-white">{seed.name}</div>
            <div className="text-xs text-slate-400">{seed.artist}</div>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: `${seed.genreColor}22`, color: seed.genreColor, border: `1px solid ${seed.genreColor}55` }}>
              {seed.genre}
            </div>
            <div className="mt-3 space-y-2">
              {([["energy", seed.energy], ["valence", seed.valence], ["danceability", seed.danceability], ["acousticness", seed.acousticness]] as const).map(([l, v]) => (
                <div key={l}>
                  <div className="flex justify-between text-[10px] text-slate-500"><span>{l}</span><span className="tabular-nums">{v}</span></div>
                  <MiniBar v={v} color={seed.genreColor} height={4} />
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
              <div className="rounded-lg bg-white/4 px-2 py-1.5"><div className="text-slate-500">streams</div><div className="font-bold text-white">{fmtNum(seed.streams)}</div></div>
              <div className="rounded-lg bg-white/4 px-2 py-1.5"><div className="text-slate-500">tempo</div><div className="font-bold text-white">{seed.tempo} bpm</div></div>
            </div>
          </div>

          {/* recommendations */}
          <div className="space-y-2.5">
            {recs.map((r, i) => (
              <button
                key={r.track.id}
                onClick={() => onPlay(r.track)}
                className="glass glass-hover group flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[11px] font-black transition group-hover:scale-110"
                  style={{ background: `${r.track.genreColor}1f`, color: r.track.genreColor, border: `1px solid ${r.track.genreColor}44` }}>
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold text-white">{r.track.name}</span>
                    <span className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold" style={{ background: `${r.track.genreColor}1f`, color: r.track.genreColor }}>
                      {r.track.genre}
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-slate-500">{r.track.artist} · {fmtNum(r.track.streams)} streams · {r.track.tempo} bpm</div>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {([["e", r.track.energy, seed.energy], ["v", r.track.valence, seed.valence], ["d", r.track.danceability, seed.danceability], ["a", r.track.acousticness, seed.acousticness]] as const).map(([l, v, s]) => (
                      <div key={l} title={`${l}: ${v} vs seed ${s}`}>
                        <MiniBar v={v} color={cmp(v, s) > 0.85 ? "#1ed760" : "#64748b"} height={3} />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-black tabular-nums text-spot">{(r.score * 100).toFixed(0)}%</div>
                  <div className="text-[9px] tracking-wide text-slate-500 uppercase">match</div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-slate-600 transition group-hover:translate-x-1 group-hover:text-spot" />
              </button>
            ))}
          </div>
        </div>
      </Panel>
    </Reveal>
  );
}
