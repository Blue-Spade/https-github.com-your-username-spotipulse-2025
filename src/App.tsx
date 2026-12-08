import { useEffect, useMemo, useState } from "react";
import HeroScene from "@/components/three/HeroScene";
import GenreField, { METRICS, type Metric } from "@/components/three/GenreField";
import { SceneBoundary } from "@/components/three/SceneBoundary";
import { Distribution, GenreBars, Heatmap, MoodMap, Timeline, TopArtists } from "@/components/Charts";
import ModelLab from "@/components/ModelLab";
import Recommender from "@/components/Recommender";
import MoodRadio from "@/components/MoodRadio";
import TrackTable from "@/components/TrackTable";
import Player from "@/components/Player";
import BeatStudio from "@/components/BeatStudio";
import CodeShowcase from "@/components/CodeShowcase";
import { Chip, Panel, Reveal, Section } from "@/components/ui";
import { GENRE_NAMES, GENRE_COLORS, TRACKS, fmtNum, type Track } from "@/data/dataset";
import { TOTALS, genreStats, kmeans, toCSV } from "@/lib/analysis";
import { synth } from "@/lib/audio";
import { downloadBlob } from "@/lib/download";
import { Cpu, Database, Download, Filter, FlaskConical, Code2, Music4, Play, Radio, RotateCcw, Sparkles, Zap } from "lucide-react";

type VibeTheme = {
  id: "cyber" | "quantum" | "solar";
  label: string;
  spot: string;
  cyan: string;
  magenta: string;
};

const VIBE_THEMES: VibeTheme[] = [
  { id: "cyber", label: "Cyber Neon", spot: "#1ed760", cyan: "#22d3ee", magenta: "#f0338c" },
  { id: "quantum", label: "Quantum Ice", spot: "#00f5d4", cyan: "#3b82f6", magenta: "#a855f7" },
  { id: "solar", label: "Solar Drift", spot: "#facc15", cyan: "#ff2a6d", magenta: "#fb7185" },
];

/** keeps the per-frame spectrum state local so the app tree never re-renders for it */
function HeroBackground({
  current,
  accentColor,
  overdrive,
  onPickDisc,
}: {
  current: Track | null;
  accentColor: string;
  overdrive: boolean;
  onPickDisc: (idx: number) => void;
}) {
  const [levels, setLevels] = useState<number[]>(new Array(24).fill(0));
  useEffect(() => {
    const id = window.setInterval(() => {
      setLevels(synth.isPlaying() || current ? synth.levels(24) : new Array(24).fill(0));
    }, 80);
    return () => window.clearInterval(id);
  }, [current]);
  return <HeroScene levels={levels} accentColor={accentColor} overdrive={overdrive} onPickDisc={onPickDisc} />;
}

const NAV = [
  { id: "studio", label: "Beat Studio" },
  { id: "dataset", label: "Dataset" },
  { id: "lab", label: "3D Lab" },
  { id: "model", label: "Models" },
  { id: "reco", label: "Recommender" },
  { id: "catalogue", label: "Catalogue" },
  { id: "code", label: "Python" },
];

export default function App() {
  const [genres, setGenres] = useState<string[]>(GENRE_NAMES);
  const [years, setYears] = useState<[number, number]>([2018, 2025]);
  const [minEnergy, setMinEnergy] = useState(0);
  const [metric, setMetric] = useState<Metric>("streams");
  const [pillar, setPillar] = useState<string | null>(null);
  const [k, setK] = useState(6);
  const [current, setCurrent] = useState<Track | null>(null);
  const [overdrive, setOverdrive] = useState(true);
  const [themeId, setThemeId] = useState<VibeTheme["id"]>("cyber");
  const [hudMsg, setHudMsg] = useState<string | null>(null);

  const activeTheme = VIBE_THEMES.find((t) => t.id === themeId) ?? VIBE_THEMES[0];

  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--color-spot", activeTheme.spot);
    root.setProperty("--color-cyan2", activeTheme.cyan);
    root.setProperty("--color-magenta", activeTheme.magenta);
  }, [activeTheme]);

  const notify = (msg: string) => {
    setHudMsg(msg);
    window.setTimeout(() => setHudMsg((cur) => (cur === msg ? null : cur)), 2800);
  };

  const filtered = useMemo(
    () =>
      TRACKS.filter(
        (t) => genres.includes(t.genre) && t.year >= years[0] && t.year <= years[1] && t.energy >= minEnergy,
      ),
    [genres, years, minEnergy],
  );

  const km = useMemo(() => kmeans(filtered, k), [filtered, k]);
  const stats = useMemo(() => genreStats(filtered), [filtered]);

  const play = (t: Track) => setCurrent(t);
  const playSurprise = (preferTech = true) => {
    const pool = preferTech
      ? TRACKS.filter((t) =>
          ["Cyberphonk Drift", "Quantum Bass", "Neural IDM", "Solaris Synthpop", "Neon Synthwave", "Hyperpop Bloom"].includes(
            t.genre,
          ),
        )
      : filtered;
    const src = pool.length ? pool : TRACKS;
    const pick = src[Math.floor(Math.random() * Math.min(45, src.length))];
    if (pick) {
      setCurrent(pick);
      notify(`Dropped ${pick.name} · ${pick.genre} (${pick.tempo} BPM)`);
    }
  };
  const playByGenre = (genreName: string) => {
    const matches = TRACKS.filter((t) => t.genre === genreName);
    const pick = matches[Math.floor(Math.random() * Math.min(8, matches.length))];
    if (pick) {
      setCurrent(pick);
      notify(`Playing ${genreName}: ${pick.name}`);
    }
  };
  const handlePickDisc = (idx: number) => {
    const featured = [
      "Cyberphonk Drift",
      "Neural IDM",
      "Neon Synthwave",
      "Quantum Bass",
      "Solaris Synthpop",
      "Hyperpop Bloom",
      "Warehouse Techno",
      "Liquid Drum & Bass",
    ];
    playByGenre(featured[idx % featured.length]);
  };
  const reset = () => {
    setGenres(GENRE_NAMES);
    setYears([2018, 2025]);
    setMinEnergy(0);
  };

  const insights = useMemo(() => {
    const gs = genreStats(TRACKS);
    const loudest = [...gs].sort((a, b) => b.avgEnergy - a.avgEnergy)[0];
    const happiest = [...gs].sort((a, b) => b.avgValence - a.avgValence)[0];
    const skipped = [...gs].sort((a, b) => b.avgSkip - a.avgSkip)[0];
    const top = gs[0];
    return { loudest, happiest, skipped, top };
  }, []);

  return (
    <div className="min-h-screen">
      {/* ---------------------------------------------------------------- nav */}
      <nav className="fixed top-0 left-0 z-50 w-full px-3">
        <div className="glass cyber-border mx-auto mt-3 flex max-w-6xl items-center gap-3 rounded-2xl px-4 py-2.5">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-spot to-cyan2 text-ink">
              <Music4 size={15} />
            </div>
            <span className="text-sm font-black tracking-tight text-white">
              SPOTI<span className="text-spot">PULSE</span>
            </span>
            <span className="hidden rounded-full border border-cyan2/30 bg-cyan2/10 px-2 py-0.5 font-mono text-[9px] font-bold text-cyan2 sm:block">
              2025 · NEXUS
            </span>
          </div>
          <div className="ml-auto hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <a key={n.id} href={`#${n.id}`} className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 transition hover:bg-white/6 hover:text-white">
                {n.label}
              </a>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
            <div className="hidden items-center gap-1 rounded-xl border border-white/10 bg-black/40 p-1 sm:flex" title="Switch neon vibe">
              {VIBE_THEMES.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setThemeId(v.id)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    themeId === v.id ? "bg-white/15 text-white" : "text-slate-500 hover:text-slate-200"
                  }`}
                >
                  <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full" style={{ background: v.spot }} />
                  {v.id}
                </button>
              ))}
            </div>
            <button
              onClick={() => downloadBlob(toCSV(TRACKS), "spotipulse_2025.csv", "text/csv")}
              className="flex items-center gap-1.5 rounded-xl bg-spot px-3 py-2 text-[11px] font-bold text-ink transition hover:brightness-110"
            >
              <Download size={12} /> <span className="hidden sm:inline">CSV</span>
            </button>
          </div>
        </div>
      </nav>

      {/* --------------------------------------------------------------- hero */}
      <header className="relative h-[100svh] min-h-[660px] w-full overflow-hidden">
        <div className="absolute inset-0">
          <SceneBoundary className="h-full w-full">
            <HeroBackground
              current={current}
              accentColor={activeTheme.spot}
              overdrive={overdrive}
              onPickDisc={handlePickDisc}
            />
          </SceneBoundary>
        </div>
        <div className="pointer-events-none absolute inset-0 grid-lines" />
        <div className="pointer-events-none hud-scanlines absolute inset-0 opacity-60" />

        {/* Live 3D HUD toast */}
        {hudMsg && (
          <div className="pointer-events-none fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-cyan2/50 bg-black/80 px-4 py-1.5 font-mono text-xs font-bold text-cyan2 shadow-[0_0_24px_rgba(34,211,238,0.45)] backdrop-blur">
            <Radio size={12} className="mr-2 inline animate-pulse" />
            {hudMsg}
          </div>
        )}

        <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-center px-4 pt-16 pb-16 text-center">
          <div className="animate-rise mb-4 flex flex-wrap items-center justify-center gap-2">
            <span className="flex items-center gap-2 rounded-full border border-spot/35 bg-spot/10 px-3 py-1.5 text-[11px] font-bold tracking-[0.16em] text-spot uppercase backdrop-blur">
              <Sparkles size={12} /> webgl · neural beats · python · 3d
            </span>
            <span className="hidden rounded-full border border-white/12 bg-black/50 px-3 py-1.5 font-mono text-[10px] text-slate-300 backdrop-blur sm:inline-flex">
              SYS.SYNTH // {TOTALS.genres} GENRES · {TOTALS.tracks} TRACKS
            </span>
          </div>
          <h1 className="animate-rise text-5xl leading-[0.95] font-black tracking-tighter text-white sm:text-7xl md:text-8xl" style={{ animationDelay: "80ms" }}>
            SPOTI<span className="text-spot text-glow">PULSE</span>
            <span className="block bg-gradient-to-r from-cyan2 via-spot to-magenta bg-clip-text text-transparent">2025</span>
          </h1>
          <p className="animate-rise mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base" style={{ animationDelay: "160ms" }}>
            An interactive <b className="text-white">3D music lab &amp; live beat synth</b> powered by an
            original <b className="text-white">{TOTALS.tracks}-track</b> catalogue across{" "}
            <b className="text-cyan2">{TOTALS.genres} genres</b> (Cyberphonk, Neural IDM, Quantum Bass &amp; more).
            <span className="mt-2 block text-slate-400">
              Click any <b className="text-cyan2">orbiting 3D disc</b>, jam on the <b className="text-magenta">16-step beat studio</b>, or explore the Python ML lab.
            </span>
          </p>
          <div className="animate-rise pointer-events-auto mt-7 flex flex-wrap items-center justify-center gap-2.5" style={{ animationDelay: "240ms" }}>
            <button
              onClick={() => playSurprise(true)}
              className="group flex items-center gap-2 rounded-2xl bg-spot px-5 py-3 text-sm font-bold text-ink shadow-[0_18px_50px_-14px_#1ed760] transition hover:scale-[1.03]"
            >
              <Play size={15} fill="currentColor" /> Drop a random beat
            </button>
            <a
              href="#studio"
              className="flex items-center gap-2 rounded-2xl border border-magenta/45 bg-magenta/15 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-magenta/25"
            >
              <Cpu size={15} className="text-magenta" /> Open Beat Studio
            </a>
            <a
              href="#lab"
              className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/6 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:border-cyan2/60 hover:text-cyan2"
            >
              <FlaskConical size={15} /> 3D Analysis Lab
            </a>
            <button
              onClick={() => setOverdrive((v) => !v)}
              className={`flex items-center gap-1.5 rounded-2xl border px-4 py-3 text-xs font-bold backdrop-blur transition ${
                overdrive
                  ? "border-cyan2/60 bg-cyan2/15 text-cyan2 shadow-[0_0_22px_rgba(34,211,238,0.35)]"
                  : "border-white/15 bg-white/5 text-slate-400 hover:text-white"
              }`}
            >
              <Zap size={14} /> 3D Overdrive {overdrive ? "ON" : "OFF"}
            </button>
          </div>
          <div className="pointer-events-auto mt-8 grid w-full max-w-3xl grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              [String(TOTALS.tracks), "tracks"],
              [String(TOTALS.genres), "genres"],
              [String(TOTALS.artists), "artists"],
              [fmtNum(TOTALS.streams), "total streams"],
            ].map(([v, l]) => (
              <div key={l} className="glass rounded-xl px-3 py-2.5 backdrop-blur">
                <div className="text-lg font-black text-white">{v}</div>
                <div className="text-[9px] tracking-[0.2em] text-slate-500 uppercase">{l}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="pointer-events-auto absolute bottom-0 left-0 w-full overflow-hidden border-t border-white/8 bg-black/50 py-2.5 backdrop-blur">
          <div className="animate-marquee flex w-max gap-3 hover:[animation-play-state:paused]">
            {[...GENRE_NAMES, ...GENRE_NAMES].map((g, i) => (
              <button
                key={i}
                onClick={() => playByGenre(g)}
                title={`Click to drop a ${g} track`}
                className="flex items-center gap-1.5 rounded-full border border-white/12 px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap transition hover:scale-105"
                style={{ color: GENRE_COLORS[g], background: `${GENRE_COLORS[g]}16` }}
              >
                ● {g}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ------------------------------------------------------- beat studio */}
      <Section
        id="studio"
        kicker="live synth · interactive deck"
        title={<>Play the <span className="text-magenta">Cyber Beat Studio</span></>}
        sub="Craft your own 16-step beat, trigger live synth pads with keys 1–8, or remix any track in real time with filter sweeps, space echo, overdrive, and stem mutes."
      >
        <BeatStudio currentTrack={current} onStopTrack={() => setCurrent(null)} />
      </Section>

      {/* ------------------------------------------------------------ dataset */}
      <Section
        id="dataset"
        kicker="step 01 — the data"
        title={<>A dataset that didn't exist <span className="text-spot">until now</span></>}
        sub={`${TOTALS.genres} invented genres, ${TOTALS.artists} fictional artists and ${TOTALS.tracks} tracks, generated by a seeded numpy pipeline so every number is reproducible. 23 columns, exactly the shape of Spotify's audio-features API — now expanded with Cyberphonk Drift, Neural IDM, Quantum Bass, and Solaris Synthpop.`}
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <Reveal>
            <Panel>
              <div className="flex items-center gap-2">
                <Database size={15} className="text-spot" />
                <h3 className="text-sm font-bold text-white">Schema · 23 columns</h3>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {["track_id", "track_name", "artist", "album", "genre", "release", "duration_ms", "tempo", "key", "mode", "region",
                  "danceability", "energy", "valence", "acousticness", "speechiness", "instrumentalness", "liveness", "loudness",
                  "popularity", "streams", "playlist_adds", "skip_rate"].map((c) => (
                  <span key={c} className="rounded-md border border-white/10 bg-white/4 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">{c}</span>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                Audio features are 0–1 (except tempo in BPM, loudness in dB, durations in ms). The target column is
                <code className="mx-1 rounded bg-white/8 px-1 text-spot">popularity</code>, and the business metric is
                <code className="mx-1 rounded bg-white/8 px-1 text-spot">streams</code>.
              </p>
              <button
                onClick={() => downloadBlob(toCSV(TRACKS), "spotipulse_2025.csv", "text/csv")}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-spot/40 bg-spot/10 px-3 py-2.5 text-[11px] font-bold text-spot transition hover:bg-spot/20"
              >
                <Download size={12} /> spotipulse_2025.csv · {Math.round(toCSV(TRACKS).length / 1024)} KB
              </button>
            </Panel>
          </Reveal>

          <Reveal delay={80}>
            <Panel glow="cyan">
              <h3 className="text-sm font-bold text-white">Head of the dataset</h3>
              <div className="mt-3 space-y-1.5">
                {TRACKS.slice(0, 6).map((t) => (
                  <button key={t.id} onClick={() => play(t)} className="glass glass-hover flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left">
                    <span className="h-6 w-1 rounded-full" style={{ background: t.genreColor }} />
                    <span className="w-14 shrink-0 font-mono text-[9px] text-slate-600">{t.id}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-bold text-white">{t.name}</span>
                      <span className="block truncate text-[9px] text-slate-500">{t.artist} · {t.genre}</span>
                    </span>
                    <span className="shrink-0 text-right text-[9px] text-slate-400">
                      <span className="block font-bold text-spot">{fmtNum(t.streams)}</span>
                      <span className="block">{t.energy}e · {t.valence}v</span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-slate-500">Sorted by streams · click a row to sonify it 🔊</p>
            </Panel>
          </Reveal>

          <Reveal delay={160}>
            <Panel glow="magenta">
              <h3 className="text-sm font-bold text-white">Instant findings (from 02_eda_insights.py)</h3>
              <div className="mt-3 space-y-3">
                {[
                  [`${insights.top.genre} owns the catalogue`, `${fmtNum(insights.top.streams)} streams across ${insights.top.count} tracks — the highest total reach of any genre.`, insights.top.color],
                  [`${insights.loudest.genre} is the energy king`, `mean energy ${insights.loudest.avgEnergy.toFixed(2)} at ${insights.loudest.avgTempo.toFixed(0)} BPM — loudness and energy move together (r ≈ +0.7).`, insights.loudest.color],
                  [`${insights.happiest.genre} is the mood-lifter`, `valence ${insights.happiest.avgValence.toFixed(2)}; high valence tracks get saved to playlists far more often.`, insights.happiest.color],
                  [`${insights.skipped.genre} gets skipped most`, `skip rate ${(insights.skipped.avgSkip * 100).toFixed(0)}% — low valence + low energy is a deadly combination for retention.`, insights.skipped.color],
                ].map(([title, body, color]) => (
                  <div key={title} className="border-l-2 pl-3" style={{ borderColor: color }}>
                    <div className="text-[12px] font-bold text-white">{title}</div>
                    <div className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{body}</div>
                  </div>
                ))}
              </div>
            </Panel>
          </Reveal>
        </div>
      </Section>

      {/* ---------------------------------------------------------------- lab */}
      <Section
        id="lab"
        kicker="step 02–03 — explore"
        title={<>The 3D <span className="text-cyan2">analysis lab</span></>}
        sub="Every chart below is live: filter the catalogue and the 3D pillars, clusters, correlations and models all recompute in the browser — the same maths as the Python notebook, rendered in WebGL."
      >
        <Reveal>
          <div className="glass mb-6 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-3xl px-5 py-4">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-slate-400 uppercase">
              <Filter size={13} className="text-spot" /> filters
              <span className="rounded-full bg-white/8 px-2 py-0.5 text-[10px] text-slate-300">{filtered.length} tracks</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Chip active={genres.length === GENRE_NAMES.length} onClick={() => setGenres(GENRE_NAMES)} color="#1ed760">all genres</Chip>
              {GENRE_NAMES.map((g) => (
                <Chip
                  key={g}
                  active={genres.includes(g)}
                  color={GENRE_COLORS[g]}
                  onClick={() => setGenres(genres.includes(g) ? genres.filter((x) => x !== g) || [] : [...genres, g])}
                  className="text-[10px]"
                >
                  {g}
                </Chip>
              ))}
            </div>

            <div className="flex min-w-[220px] flex-1 items-center gap-3">
              <span className="text-[10px] tracking-widest text-slate-500 uppercase">min energy</span>
              <input type="range" min={0} max={1} step={0.01} value={minEnergy} onChange={(e) => setMinEnergy(parseFloat(e.target.value))} className="flex-1" />
              <span className="w-10 text-[11px] font-bold text-white tabular-nums">{minEnergy.toFixed(2)}</span>
            </div>

            <div className="flex min-w-[220px] flex-1 items-center gap-3">
              <span className="text-[10px] tracking-widest text-slate-500 uppercase">years</span>
              <input type="range" min={2018} max={2025} step={1} value={years[0]} onChange={(e) => setYears([Math.min(+e.target.value, years[1]), years[1]])} className="flex-1" />
              <span className="text-[11px] font-bold text-white tabular-nums">{years[0]}–{years[1]}</span>
              <input type="range" min={2018} max={2025} step={1} value={years[1]} onChange={(e) => setYears([years[0], Math.max(+e.target.value, years[0])])} className="flex-1" />
            </div>

            <button onClick={reset} className="flex items-center gap-1.5 rounded-xl border border-white/12 px-3 py-2 text-[10px] font-bold text-slate-400 transition hover:border-magenta/60 hover:text-magenta">
              <RotateCcw size={11} /> reset
            </button>
          </div>
        </Reveal>

        {/* 3D genre field */}
        <Reveal>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">pillar metric</span>
            {METRICS.map((m) => (
              <Chip key={m.key} active={metric === m.key} onClick={() => setMetric(m.key)} color="#22d3ee">{m.label}</Chip>
            ))}
          </div>
        </Reveal>
        <Reveal>
          <SceneBoundary className="h-[440px] w-full sm:h-[520px]">
            <GenreField
              stats={stats}
              metric={metric}
              selected={pillar}
              onSelect={(s) => {
                setPillar(s?.genre ?? null);
                setGenres(s ? [s.genre] : GENRE_NAMES);
              }}
            />
          </SceneBoundary>
          <p className="mt-3 text-[11px] text-slate-500">
            {pillar
              ? `Filtered down to ${pillar} — click the same pillar (or “all genres”) to bring the rest of the catalogue back.`
              : "Clicking a pillar isolates that genre in every other visualisation. Drag to orbit, scroll to zoom — one pillar per genre."}
          </p>
        </Reveal>

        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <Reveal>
            <Panel glow="cyan">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">Mood map · energy × valence <span className="rounded-full bg-white/8 px-2 py-0.5 text-[9px] text-slate-400">k-means coloured</span></h3>
              <p className="mt-1 mb-2 text-[11px] text-slate-400">
                Bubble size = streams. Click a bubble to sonify that track. Quadrants are the four mood families.
              </p>
              <MoodMap tracks={filtered} clusters={km.assignments} onPlay={play} />
            </Panel>
          </Reveal>

          <Reveal delay={80}>
            <Panel>
              <h3 className="text-sm font-bold text-white">Correlation matrix · 11 features</h3>
              <p className="mt-1 mb-2 text-[11px] text-slate-400">
                Pearson r across the filtered view. Green = positive, magenta = negative. Hover any cell.
              </p>
              <Heatmap tracks={filtered} />
            </Panel>
          </Reveal>

          <Reveal delay={40}>
            <Panel>
              <h3 className="text-sm font-bold text-white">Loudness war &amp; BPM clusters</h3>
              <p className="mt-1 mb-1 text-[11px] text-slate-400">
                The tempo histogram reveals the genre clusters hidden in the catalogue (75 / 110 / 130 / 170 BPM).
              </p>
              <Distribution tracks={filtered} feature="tempo" />
            </Panel>
          </Reveal>

          <Reveal delay={120}>
            <Panel glow="magenta">
              <h3 className="text-sm font-bold text-white">Year-on-year audio trend</h3>
              <p className="mt-1 mb-1 text-[11px] text-slate-400">
                Streams vs. the mean energy / valence / acousticness per release year.
              </p>
              <Timeline tracks={filtered} />
            </Panel>
          </Reveal>

          <Reveal delay={40}>
            <Panel>
              <h3 className="text-sm font-bold text-white">Genre scoreboard</h3>
              <p className="mt-1 mb-3 text-[11px] text-slate-400">Total streams per genre in the current filter.</p>
              <GenreBars tracks={filtered} metric="streams" />
            </Panel>
          </Reveal>

          <Reveal delay={120}>
            <Panel glow="cyan">
              <h3 className="text-sm font-bold text-white">Top artists</h3>
              <p className="mt-1 mb-3 text-[11px] text-slate-400">Ranked by cumulative streams — click to play their biggest hit.</p>
              <TopArtists tracks={filtered} onPlay={play} />
            </Panel>
          </Reveal>
        </div>
      </Section>

      {/* -------------------------------------------------------------- model */}
      <Section
        id="model"
        kicker="step 04 — models"
        title={<>Machines that <span className="text-magenta">listen</span></>}
        sub="K-means segments the catalogue into moods; a ridge regression re-fits in your browser so you can drag the features and watch the predicted popularity move in real time. The Python project takes it further with a RandomForest + GradientBoosting stack."
      >
        <ModelLab tracks={filtered} k={k} setK={setK} clusters={km.assignments} />
      </Section>

      {/* --------------------------------------------------------------- reco */}
      <Section
        id="reco"
        kicker="step 05 — recommend"
        title={<>Find the song that <span className="text-cyan2">feels the same</span></>}
        sub="A content-based recommender: 8 weighted, scaled audio dimensions, cosine similarity, plus a small same-genre bonus. Pick any seed track and get its nearest neighbours."
      >
        <div className="space-y-6">
          <Recommender tracks={filtered} onPlay={play} />
          <MoodRadio tracks={filtered} km={km} onPlay={play} />
        </div>
      </Section>

      {/* ---------------------------------------------------------- catalogue */}
      <Section
        id="catalogue"
        kicker="the full dataset"
        title={<>Browse all <span className="text-spot">{TOTALS.tracks}</span> tracks</>}
        sub="Sortable, searchable, expandable. Click any row for the full feature vector — and press play to hear that vector turned into sound."
      >
        <TrackTable tracks={filtered} onPlay={play} />
      </Section>

      {/* --------------------------------------------------------------- code */}
      <Section
        id="code"
        kicker="step 06 — the deliverable"
        title={<>The Python <span className="text-spot">source code</span></>}
        sub="Six modules: generate → explore → cluster → model → recommend → ship. Copy them, download them, run them. The dataset is seeded, so your numbers will match the ones in this page."
      >
        <CodeShowcase />
      </Section>

      {/* ------------------------------------------------------------- footer */}
      <footer className="relative mt-10 border-t border-white/10 bg-black/40 px-4 py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-spot to-cyan2 text-ink"><Music4 size={14} /></div>
              <span className="text-sm font-black text-white">SPOTI<span className="text-spot">PULSE</span> 2025</span>
            </div>
            <p className="mt-2 max-w-xl text-[11px] leading-relaxed text-slate-500">
              A teaching-grade, end-to-end music analytics project: numpy + pandas + scikit-learn + matplotlib + plotly + streamlit,
              fronted by a React/Three.js exploration lab. Every artist, album and track is fictional — the dataset is synthetic by
              design, so no scraping, no licensing, no privacy issues, and 100% reproducible with a fixed seed.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 text-[11px]">
            {[
              ["Tech", "Python 3.11 · sklearn 1.5"],
              ["Models", "KMeans · RF · GBR · Ridge"],
              ["Dataset", `${TOTALS.tracks} × 23 synthetic`],
              ["Viz", "WebGL · Plotly · Matplotlib"],
            ].map(([a, b]) => (
              <div key={a}>
                <div className="text-[9px] tracking-[0.2em] text-slate-600 uppercase">{a}</div>
                <div className="text-slate-300">{b}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Code2 size={14} className="text-slate-500" />
            <span className="text-[10px] text-slate-600">MIT licensed · built for a college data-analysis submission</span>
          </div>
        </div>
      </footer>

      <Player track={current} queue={filtered} onPick={setCurrent} />
      {current && <div className="h-24" />}
    </div>
  );
}
