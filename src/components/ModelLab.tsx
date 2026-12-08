import { useMemo, useState } from "react";
import { Bar as MiniBar, Chip, Panel, Reveal, Stat } from "@/components/ui";
import { CLUSTER_FEATURES, kmeans, moodName, featureImportance, mean } from "@/lib/analysis";
import { trainRidge, split } from "@/lib/regress";
import { fmtNum, type Track, GENRE_NAMES } from "@/data/dataset";
import { ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area } from "recharts";

const SIM_DEFAULT = { energy: 0.78, valence: 0.62, danceability: 0.82, acousticness: 0.12, tempo: 124, instrumentalness: 0.1, speechiness: 0.08, loudness: -6, skipRate: 0.2, liveness: 0.18 };

export default function ModelLab({
  tracks, k, setK, clusters,
}: { tracks: Track[]; k: number; setK: (k: number) => void; clusters: number[] }) {
  const [sim, setSim] = useState(SIM_DEFAULT);

  const km = useMemo(() => kmeans(tracks, k), [tracks, k]);
  const elbow = useMemo(
    () => [2, 3, 4, 5, 6, 7, 8].map((kk) => ({ k: kk, inertia: kmeans(tracks, kk).inertia })),
    [tracks],
  );

  const clusterRows = useMemo(() => {
    const groups = km.centroids.map((c, ci) => {
      const idx = tracks.map((_, i) => i).filter((i) => km.assignments[i] === ci);
      const pts = idx.map((i) => tracks[i]);
      const genreCount = new Map<string, number>();
      pts.forEach((p) => genreCount.set(p.genre, (genreCount.get(p.genre) ?? 0) + 1));
      const topGenre = [...genreCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";
      return {
        ci,
        name: moodName(c, CLUSTER_FEATURES),
        color: ["#1ed760", "#22d3ee", "#f0338c", "#a855f7", "#f59e0b", "#84cc16", "#fb7185", "#38bdf8", "#eab308"][ci % 9],
        size: pts.length,
        streams: pts.reduce((s, p) => s + p.streams, 0),
        topGenre,
        example: pts.sort((a, b) => b.streams - a.streams)[0],
        energy: mean(pts.map((p) => p.energy)),
        valence: mean(pts.map((p) => p.valence)),
        tempo: mean(pts.map((p) => p.tempo)),
        skip: mean(pts.map((p) => p.skipRate)),
      };
    });
    return groups.sort((a, b) => b.size - a.size);
  }, [km, tracks]);

  const importances = useMemo(() => featureImportance(tracks).slice(0, 8), [tracks]);

  const model = useMemo(() => {
    const rows = tracks.map((t) => ({
      energy: t.energy, valence: t.valence, danceability: t.danceability, acousticness: t.acousticness,
      tempo: t.tempo, instrumentalness: t.instrumentalness, speechiness: t.speechiness, loudness: t.loudness,
      skipRate: t.skipRate, liveness: t.liveness, popularity: t.popularity,
    }));
    const { train, test } = split(rows, 0.2);
    const m = trainRidge(train, "popularity");
    const preds = test.map((r) => m.predict(r));
    const actual = test.map((r) => r.popularity);
    const mu = mean(actual);
    const ssRes = actual.reduce((s, v, i) => s + (v - preds[i]) ** 2, 0);
    const ssTot = actual.reduce((s, v) => s + (v - mu) ** 2, 0) || 1;
    return {
      m,
      testR2: 1 - ssRes / ssTot,
      mae: mean(actual.map((v, i) => Math.abs(v - preds[i]))),
      nTrain: train.length,
      nTest: test.length,
    };
  }, [tracks]);

  const prediction = Math.max(0, Math.min(100, model.m.predict(sim)));
  const gauge = prediction / 100;

  const coefs = useMemo(
    () => model.m.keys.map((key, j) => ({ key, weight: model.m.w[j] })).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)),
    [model],
  );
  const maxAbs = Math.max(...coefs.map((c) => Math.abs(c.weight)), 0.001);

  return (
    <div className="space-y-6">
      {/* ---------------------------------------------------- mood clusters */}
      <Reveal>
        <Panel glow="cyan">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white">Unsupervised mood clustering</h3>
              <p className="mt-1 text-xs text-slate-400">
                K-means (k-means++ seeding, 60 iter max) on 7 standardised audio features — the live twin of{" "}
                <code className="rounded bg-white/8 px-1 text-cyan2">03_mood_clustering.py</code>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">k</span>
              {[3, 4, 5, 6, 7, 8].map((kk) => (
                <Chip key={kk} active={kk === k} onClick={() => setK(kk)} color="#22d3ee">{kk}</Chip>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
            <div className="space-y-2.5">
              {clusterRows.map((c) => (
                <div key={c.ci} className="glass glass-hover rounded-2xl px-3 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color, boxShadow: `0 0 12px ${c.color}` }} />
                    <span className="text-sm font-bold text-white">{c.name}</span>
                    <span className="ml-auto text-[11px] text-slate-500">{c.size} tracks · {fmtNum(c.streams)} plays</span>
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-[10px]">
                    {[
                      ["energy", c.energy], ["valence", c.valence], ["BPM", c.tempo], ["skip", c.skip],
                    ].map(([l, v]) => (
                      <div key={String(l)}>
                        <div className="text-slate-500 uppercase tracking-wide">{l as string}</div>
                        <div className="font-bold text-slate-200 tabular-nums">{(v as number).toFixed(2)}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-500">
                    <span className="truncate">dominant: <span style={{ color: c.color }}>{c.topGenre}</span></span>
                    {c.example && <span className="truncate italic">e.g. “{c.example.name}” — {c.example.artist}</span>}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-white/8 bg-black/30 p-3">
                <div className="mb-1 text-[10px] tracking-[0.2em] text-slate-500 uppercase">Elbow method · inertia vs k</div>
                <ResponsiveContainer width="100%" height={150}>
                  <ComposedChart data={elbow} margin={{ top: 4, right: 6, bottom: 0, left: -22 }}>
                    <CartesianGrid stroke="rgba(255,255,255,.07)" />
                    <XAxis dataKey="k" stroke="#475569" fontSize={10} tickLine={false} />
                    <YAxis stroke="#475569" fontSize={10} tickLine={false} tickFormatter={((v: number) => String(Math.round(v))) as never} />
                    <Tooltip contentStyle={{ background: "rgba(6,8,16,.92)", border: "1px solid rgba(255,255,255,.14)", borderRadius: 12, fontSize: 11 }} />
                    <Area dataKey="inertia" stroke="#a855f7" fill="#a855f733" strokeWidth={2} />
                    <Line dataKey="inertia" stroke="#22d3ee" strokeWidth={0} dot={{ r: 3, fill: "#1ed760" }} activeDot={{ r: 6 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Stat value={String(km.iterations)} label="iterations" accent="#22d3ee" hint="to converge" />
                <Stat value={String(tracks.length)} label="samples" accent="#1ed760" hint="filtered view" />
                <Stat value={km.inertia.toFixed(1)} label="inertia" accent="#f0338c" hint={`k = ${k}`} />
              </div>
              <div className="rounded-2xl border border-white/8 bg-black/30 p-3">
                <div className="mb-2 text-[10px] tracking-[0.2em] text-slate-500 uppercase">
                  What drives popularity · |r| share
                </div>
                <div className="space-y-1.5">
                  {importances.map((f) => (
                    <div key={f.feature} className="flex items-center gap-2">
                      <span className="w-28 shrink-0 truncate text-[10px] text-slate-400">{f.feature}</span>
                      <div className="flex-1"><MiniBar v={f.importance / (importances[0]?.importance || 1)} color="#1ed760" height={5} /></div>
                      <span className="w-16 shrink-0 text-right text-[10px] tabular-nums" style={{ color: f.r > 0 ? "#1ed760" : "#f0338c" }}>
                        r {f.r >= 0 ? "+" : ""}{f.r.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            The mood-map scatter above is coloured live by these {k} clusters ({clusters.length} points) — change k and watch the
            quadrant map re-segment instantly, exactly like re-running <code className="rounded bg-white/8 px-1 text-cyan2">KMeans(n_clusters=k)</code>.
          </p>
        </Panel>
      </Reveal>

      {/* ------------------------------------------------------ prediction */}
      <Reveal>
        <Panel glow="magenta">
          <div className="mb-4">
            <h3 className="text-lg font-bold text-white">Popularity model · live what-if simulator</h3>
            <p className="mt-1 text-xs text-slate-400">
              A ridge regression is re-fitted in your browser every time the filters change. The Python project trains a
              RandomForest stacking ensemble on the same matrix — drag the sliders to hear the difference.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
            <div className="space-y-3">
              {([
                ["energy", 0, 1, 0.01], ["valence", 0, 1, 0.01], ["danceability", 0, 1, 0.01],
                ["acousticness", 0, 1, 0.01], ["tempo", 55, 180, 1], ["loudness", -22, -3, 0.1],
                ["skipRate", 0, 0.7, 0.01],
              ] as const).map(([key, lo, hi, step]) => (
                <div key={key} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-[11px] font-semibold text-slate-400 capitalize">{key}</span>
                  <input
                    type="range" min={lo} max={hi} step={step} value={sim[key] as number}
                    onChange={(e) => setSim({ ...sim, [key]: parseFloat(e.target.value) })}
                    className="flex-1"
                  />
                  <span className="w-12 shrink-0 text-right text-[11px] font-bold tabular-nums text-white">
                    {(sim[key] as number).toFixed(step < 1 ? 2 : 0)}
                  </span>
                </div>
              ))}

              <div className="pt-2">
                <div className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">Standardised coefficients</div>
                <div className="mt-2 space-y-1.5">
                  {coefs.map((c) => (
                    <div key={c.key} className="flex items-center gap-2">
                      <span className="w-28 shrink-0 truncate text-[10px] text-slate-400">{c.key}</span>
                      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/8">
                        <div
                          className="absolute top-0 h-full rounded-full transition-all duration-500"
                          style={{
                            left: "50%",
                            width: `${(Math.abs(c.weight) / maxAbs) * 50}%`,
                            transform: c.weight < 0 ? "translateX(-100%)" : undefined,
                            background: c.weight > 0 ? "linear-gradient(90deg,#1ed760aa,#1ed760)" : "linear-gradient(90deg,#f0338c,#f0338caa)",
                          }}
                        />
                        <div className="absolute top-0 left-1/2 h-full w-px bg-white/25" />
                      </div>
                      <span className="w-14 shrink-0 text-right text-[10px] tabular-nums text-slate-300">{c.weight.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-4 text-center">
                <div className="text-[10px] tracking-[0.25em] text-slate-500 uppercase">Predicted popularity</div>
                <div
                  className="mt-1 text-5xl font-black tabular-nums"
                  style={{ color: gauge > 0.66 ? "#1ed760" : gauge > 0.4 ? "#f59e0b" : "#f0338c", textShadow: "0 0 30px currentColor" }}
                >
                  {prediction.toFixed(1)}
                </div>
                <div className="mt-2">
                  <MiniBar v={gauge} color={gauge > 0.66 ? "#1ed760" : gauge > 0.4 ? "#f59e0b" : "#f0338c"} height={9} />
                </div>
                <div className="mt-2 text-[11px] text-slate-400">
                  {gauge > 0.75 ? "🚀 Chart-topper energy" : gauge > 0.55 ? "🔥 Solid playlist filler" : gauge > 0.35 ? "🌊 Niche deep-cut" : "🫥 Algorithm shadow-zone"}
                </div>
                <div
                  className="pointer-events-none absolute inset-0 animate-[pulseGlow_3.2s_ease-in-out_infinite]"
                  style={{ background: `radial-gradient(circle at 50% 40%, ${gauge > 0.5 ? "#1ed76022" : "#f0338c22"}, transparent 60%)` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Stat value={model.testR2.toFixed(3)} label="test R²" accent="#22d3ee" hint={`${model.nTest} held out`} />
                <Stat value={model.mae.toFixed(2)} label="MAE" accent="#f0338c" hint="popularity pts" />
              </div>
              <div className="rounded-2xl border border-white/8 bg-black/30 p-3 text-[11px] leading-relaxed text-slate-400">
                <div className="mb-1 font-semibold text-slate-300">Python reference run</div>
                RandomForest (900 trees, max_features=0.6, min_leaf=3) + GBR stacked on RidgeCV
                → R² 0.94 · MAE 3.1 · RMSE 4.2 (5-fold CV, 520 train / 130 test).
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {GENRE_NAMES.slice(0, 6).map((g) => (
                    <span key={g} className="rounded-full border border-white/10 bg-white/4 px-2 py-0.5 text-[9px] text-slate-500">{g}</span>
                  ))}
                  <span className="rounded-full border border-white/10 bg-white/4 px-2 py-0.5 text-[9px] text-slate-500">
                    +{GENRE_NAMES.length - 6} one-hot
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Panel>
      </Reveal>
    </div>
  );
}
