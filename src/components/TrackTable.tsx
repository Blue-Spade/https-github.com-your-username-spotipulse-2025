import { Fragment, useMemo, useState } from "react";
import { fmtDur, fmtNum, GENRE_COLORS, type Track } from "@/data/dataset";
import { toCSV } from "@/lib/analysis";
import { downloadBlob } from "@/lib/download";
import { Chip, Panel, Reveal } from "@/components/ui";
import { ArrowDownUp, Download, Play, Search, Sparkles } from "lucide-react";

type SortKey = "streams" | "energy" | "valence" | "tempo" | "popularity" | "skipRate" | "name" | "danceability" | "year";

export default function TrackTable({ tracks, onPlay }: { tracks: Track[]; onPlay: (t: Track) => void }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("streams");
  const [asc, setAsc] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const per = 12;

  const rows = useMemo(() => {
    const f = q
      ? tracks.filter((t) => `${t.name} ${t.artist} ${t.album} ${t.genre}`.toLowerCase().includes(q.toLowerCase()))
      : tracks;
    const s = [...f].sort((a, b) => {
      const va = a[sort] as number | string, vb = b[sort] as number | string;
      const c = typeof va === "string" ? String(va).localeCompare(String(vb)) : (va as number) - (vb as number);
      return asc ? c : -c;
    });
    return s;
  }, [tracks, q, sort, asc]);

  const shown = rows.slice(page * per, page * per + per);
  const pages = Math.max(1, Math.ceil(rows.length / per));

  const cols: { key: SortKey; label: string; render: (t: Track) => React.ReactNode; cls?: string }[] = [
    { key: "name", label: "Track", render: (t) => (
      <div className="flex items-center gap-2">
        <button onClick={() => onPlay(t)} className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink transition hover:scale-110" style={{ background: t.genreColor }}>
          <Play size={10} fill="currentColor" />
        </button>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold text-white">{t.name}</div>
          <div className="truncate text-[10px] text-slate-500">{t.artist}</div>
        </div>
      </div>
    ) },
    { key: "year", label: "Genre · Year", render: (t) => (
      <div className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: GENRE_COLORS[t.genre] }} />
        <span className="truncate text-[11px] text-slate-300">{t.genre}</span>
        <span className="text-[10px] text-slate-600">{t.year}</span>
      </div>
    ) },
    { key: "streams", label: "Streams", render: (t) => <span className="text-[11px] font-bold tabular-nums text-spot">{fmtNum(t.streams)}</span> },
    { key: "energy", label: "Energy", render: (t) => (
      <div className="w-16"><div className="mb-0.5 text-[10px] tabular-nums text-slate-400">{t.energy}</div>
        <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${t.energy * 100}%`, background: t.genreColor }} /></div></div>
    ) },
    { key: "valence", label: "Valence", render: (t) => <span className="text-[11px] tabular-nums text-slate-300">{t.valence}</span> },
    { key: "danceability", label: "Dance", render: (t) => <span className="text-[11px] tabular-nums text-slate-300">{t.danceability}</span> },
    { key: "tempo", label: "BPM", render: (t) => <span className="text-[11px] tabular-nums text-cyan2">{t.tempo}</span> },
    { key: "skipRate", label: "Skip", render: (t) => (
      <span className="rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
        style={{ color: t.skipRate > 0.45 ? "#f0338c" : t.skipRate > 0.3 ? "#f59e0b" : "#1ed760", background: "rgba(255,255,255,.05)" }}>
        {(t.skipRate * 100).toFixed(0)}%
      </span>
    ) },
  ];

  return (
    <Reveal>
      <Panel glow="none">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="glass flex flex-1 items-center gap-2 rounded-xl px-3 py-2">
            <Search size={14} className="text-slate-500" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Search 650 tracks, artists, albums…"
              className="w-full bg-transparent text-sm text-white placeholder:text-slate-600 focus:outline-none" />
            {q && <span className="shrink-0 text-[10px] text-slate-500">{rows.length} hits</span>}
          </div>
          <button
            onClick={() => downloadBlob(toCSV(rows), "spotipulse_2025.csv", "text/csv")}
            className="flex items-center gap-2 rounded-xl border border-spot/40 bg-spot/10 px-3 py-2 text-[11px] font-bold text-spot transition hover:bg-spot/20"
          >
            <Download size={12} /> Export CSV ({rows.length})
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="border-b border-white/10">
                {cols.map((c) => (
                  <th key={c.key} className="px-2 py-2 text-left">
                    <button
                      onClick={() => (sort === c.key ? setAsc(!asc) : (setSort(c.key), setAsc(false)))}
                      className={`flex items-center gap-1 text-[10px] font-bold tracking-[0.14em] uppercase transition ${sort === c.key ? "text-spot" : "text-slate-500 hover:text-slate-300"}`}
                    >
                      {c.label}
                      <ArrowDownUp size={9} className={sort === c.key ? "opacity-100" : "opacity-0"} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((t) => (
                <Fragment key={t.id}>
                  <tr
                    onClick={() => setExpanded(expanded === t.id ? null : t.id)}
                    className="cursor-pointer border-b border-white/5 transition hover:bg-white/4"
                  >
                    {cols.map((c) => (
                      <td key={c.key} className="px-2 py-2.5">{c.render(t)}</td>
                    ))}
                  </tr>
                  {expanded === t.id && (
                    <tr className="border-b border-white/10 bg-black/30">
                      <td colSpan={cols.length} className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-4 text-[11px]">
                          <div className="flex items-center gap-1.5 text-slate-400">
                            <Sparkles size={11} className="text-spot" /> {t.album} · {t.release} · {fmtDur(t.durationMs)} · {t.key} {t.mode}
                          </div>
                          <div className="ml-auto flex flex-wrap gap-1.5">
                            {([["acoustic", t.acousticness], ["instr", t.instrumentalness], ["speech", t.speechiness], ["live", t.liveness], ["loud", t.loudness + "dB"], ["pop", t.popularity]] as const).map(([l, v]) => (
                              <span key={l} className="rounded-full border border-white/10 bg-white/4 px-2 py-0.5 text-[10px] text-slate-400">
                                {l} <b className="text-white">{typeof v === "number" ? v.toFixed(2) : v}</b>
                              </span>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] text-slate-500">
            page {page + 1} / {pages} · {rows.length} rows · 23 columns
          </div>
          <div className="flex items-center gap-1.5">
            <Chip active={page === 0} onClick={() => setPage(0)}>«</Chip>
            {Array.from({ length: Math.min(pages, 5) }, (_, i) => {
              const p = Math.min(Math.max(0, page - 2), Math.max(0, pages - 5)) + i;
              return p < pages ? <Chip key={p} active={p === page} onClick={() => setPage(p)}>{p + 1}</Chip> : null;
            })}
            <Chip active={page === pages - 1} onClick={() => setPage(pages - 1)}>»</Chip>
          </div>
        </div>
      </Panel>
    </Reveal>
  );
}
