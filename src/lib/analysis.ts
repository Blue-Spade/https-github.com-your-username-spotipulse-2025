import { TRACKS, GENRES, type Track, type FeatureKey } from "@/data/dataset";

/* ----------------------------------------------------------- utilities ---- */
export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
export const std = (a: number[]) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(mean(a.map((v) => (v - m) ** 2)));
};
export function pearson(x: number[], y: number[]) {
  const n = Math.min(x.length, y.length);
  if (!n) return 0;
  const mx = mean(x.slice(0, n)), my = mean(y.slice(0, n));
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const a = x[i] - mx, b = y[i] - my;
    num += a * b; dx += a * a; dy += b * b;
  }
  const den = Math.sqrt(dx * dy);
  return den === 0 ? 0 : num / den;
}

/* --------------------------------------------------------- aggregates ----- */
export type GenreStat = {
  genre: string;
  color: string;
  count: number;
  streams: number;
  avgEnergy: number;
  avgValence: number;
  avgDance: number;
  avgTempo: number;
  avgAcoustic: number;
  avgSkip: number;
  avgPop: number;
};

export function genreStats(tracks: Track[]): GenreStat[] {
  return GENRES.map((g) => {
    const t = tracks.filter((x) => x.genre === g.name);
    return {
      genre: g.name,
      color: g.color,
      count: t.length,
      streams: t.reduce((s, x) => s + x.streams, 0),
      avgEnergy: mean(t.map((x) => x.energy)),
      avgValence: mean(t.map((x) => x.valence)),
      avgDance: mean(t.map((x) => x.danceability)),
      avgTempo: mean(t.map((x) => x.tempo)),
      avgAcoustic: mean(t.map((x) => x.acousticness)),
      avgSkip: mean(t.map((x) => x.skipRate)),
      avgPop: mean(t.map((x) => x.popularity)),
    };
  }).filter((g) => g.count > 0).sort((a, b) => b.streams - a.streams);
}

export function yearlyStats(tracks: Track[]) {
  const years = [...new Set(tracks.map((t) => t.year))].sort();
  return years.map((y) => {
    const t = tracks.filter((x) => x.year === y);
    return {
      year: y,
      tracks: t.length,
      streams: t.reduce((s, x) => s + x.streams, 0),
      energy: mean(t.map((x) => x.energy)),
      valence: mean(t.map((x) => x.valence)),
      danceability: mean(t.map((x) => x.danceability)),
      acousticness: mean(t.map((x) => x.acousticness)),
      avgTempo: mean(t.map((x) => x.tempo)),
      skipRate: mean(t.map((x) => x.skipRate)),
    };
  });
}

export function topArtists(tracks: Track[], n = 10) {
  const map = new Map<string, { artist: string; genre: string; color: string; streams: number; tracks: number; pop: number[] }>();
  for (const t of tracks) {
    const cur = map.get(t.artist) ?? { artist: t.artist, genre: t.genre, color: t.genreColor, streams: 0, tracks: 0, pop: [] };
    cur.streams += t.streams;
    cur.tracks += 1;
    cur.pop.push(t.popularity);
    map.set(t.artist, cur);
  }
  return [...map.values()]
    .map((a) => ({ ...a, avgPop: mean(a.pop), avgStreamPerTrack: a.streams / a.tracks }))
    .sort((a, b) => b.streams - a.streams)
    .slice(0, n);
}

/* --------------------------------------------------- correlation matrix --- */
export const CORR_FEATURES: FeatureKey[] = [
  "energy", "danceability", "valence", "acousticness", "tempo", "loudness",
  "instrumentalness", "speechiness", "streams", "skipRate", "popularity",
];

export function corrMatrix(tracks: Track[], feats: FeatureKey[] = CORR_FEATURES) {
  return feats.map((f1) => feats.map((f2) => pearson(tracks.map((t) => t[f1] as number), tracks.map((t) => t[f2] as number))));
}

/** Pearson |r| based feature ranking — mirrors the RandomForest importances. */
export function featureImportance(tracks: Track[]) {
  const feats: FeatureKey[] = [
    "energy", "danceability", "valence", "acousticness", "tempo", "loudness",
    "instrumentalness", "speechiness", "liveness", "skipRate",
  ];
  const raw = feats.map((f) => ({ f, r: pearson(tracks.map((t) => t[f] as number), tracks.map((t) => t.popularity)) }));
  const tot = raw.reduce((s, x) => s + Math.abs(x.r), 0) || 1;
  return raw
    .map((x) => ({ feature: x.f, r: x.r, importance: Math.abs(x.r) / tot }))
    .sort((a, b) => b.importance - a.importance);
}

/* ------------------------------------------------------------ K-means ----- */
export const CLUSTER_FEATURES: FeatureKey[] = [
  "energy", "valence", "danceability", "acousticness", "tempo", "instrumentalness", "speechiness",
];

export type KMeansResult = {
  assignments: number[];
  centroids: number[][];
  inertia: number;
  iterations: number;
  sizes: number[];
};

export function kmeans(tracks: Track[], k: number, seed = 7, iters = 60): KMeansResult {
  const feats = CLUSTER_FEATURES;
  const data = tracks.map((t) => feats.map((f) => t[f] as number));
  if (!data.length) {
    return { assignments: [], centroids: [], inertia: 0, iterations: 0, sizes: [] };
  }
  const tempoIdx = feats.indexOf("tempo");
  const tempoAll = data.map((d) => d[tempoIdx]);
  const tMin = Math.min(...tempoAll), tMax = Math.max(...tempoAll);
  const norm = data.map((d) => d.map((v, i) => (i === tempoIdx ? (v - tMin) / (tMax - tMin || 1) : v)));

  let s = seed >>> 0;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const centroids: number[][] = [];
  // k-means++ style seeding
  centroids.push([...norm[Math.floor(rand() * norm.length)]]);
  while (centroids.length < k) {
    const d = norm.map((p) => Math.min(...centroids.map((c) => dist2(p, c))));
    const sum = d.reduce((a, b) => a + b, 0) || 1;
    let r = rand() * sum, i = 0;
    while (i < d.length - 1 && r > d[i]) { r -= d[i]; i++; }
    centroids.push([...norm[i]]);
  }

  let assignments = new Array(norm.length).fill(0);
  let iterations = 0;
  for (let it = 0; it < iters; it++) {
    iterations = it + 1;
    let moved = 0;
    norm.forEach((p, i) => {
      let best = 0, bd = Infinity;
      centroids.forEach((c, ci) => { const d = dist2(p, c); if (d < bd) { bd = d; best = ci; } });
      if (assignments[i] !== best) moved++;
      assignments[i] = best;
    });
    const next = centroids.map((_, ci) => {
      const pts = norm.filter((_, i) => assignments[i] === ci);
      return pts.length ? pts[0].map((_, d) => mean(pts.map((p) => p[d]))) : [...centroids[ci]];
    });
    centroids.splice(0, centroids.length, ...next);
    if (!moved) break;
  }
  const inertia = norm.reduce((s2, p, i) => s2 + dist2(p, centroids[assignments[i]]), 0);
  const sizes = centroids.map((_, ci) => norm.filter((_, i) => assignments[i] === ci).length);
  return { assignments, centroids, inertia, iterations, sizes };
}

function dist2(a: number[], b: number[]) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return s;
}

/** Human-readable mood labels derived from centroid coordinates. */
export const MOOD_LABELS = [
  "Euphoric Bangers", "Late-Night Chill", "Rainy Focus", "Wall-Shakers",
  "Melancholy Confessional", "Acoustic Sunlight", "Instrumental Drift", "Hybrid Oddballs",
];
export function moodName(centroid: number[], feats: string[]) {
  const g = (f: string) => centroid[feats.indexOf(f)] ?? 0;
  const e = g("energy"), v = g("valence"), ac = g("acousticness"), in_ = g("instrumentalness"), t = g("tempo");
  if (in_ > 0.62 && e < 0.35) return "Instrumental Drift";
  if (ac > 0.6 && e < 0.4) return "Rainy Focus";
  if (e > 0.8 && v > 0.6) return "Euphoric Bangers";
  if (e > 0.78) return "Wall-Shakers";
  if (t > 0.7 && e > 0.5) return "Groove Machines";
  if (v < 0.4 && e < 0.55) return "Melancholy Confessional";
  if (ac > 0.45 && v > 0.5) return "Acoustic Sunlight";
  if (v > 0.7) return "Sunlit Happy";
  return "Late-Night Chill";
}

/* ------------------------------------------------------- recommender ------ */
export function recommend(seed: Track, pool: Track[], n = 6) {
  const F: FeatureKey[] = ["energy", "valence", "danceability", "acousticness", "tempo", "instrumentalness", "speechiness", "loudness"];
  const temps = pool.map((t) => t.tempo);
  const tMin = Math.min(...temps, seed.tempo), tMax = Math.max(...temps, seed.tempo);
  const v = (t: Track) =>
    F.map((f) => (f === "tempo" ? (t.tempo - tMin) / (tMax - tMin || 1) : f === "loudness" ? (t.loudness + 25) / 20 : t[f]));
  const a = v(seed);
  const na = Math.hypot(...a);
  return pool
    .filter((t) => t.id !== seed.id)
    .map((t) => {
      const b = v(t);
      const dot = a.reduce((s, x, i) => s + x * b[i], 0);
      const sim = dot / ((na * Math.hypot(...b)) || 1);
      return { track: t, score: sim + (t.genre === seed.genre ? 0.06 : 0) };
    })
    .sort((x, y) => y.score - x.score)
    .slice(0, n);
}

/* ------------------------------------------------------- distributions --- */
export function histogram(values: number[], bins = 12, lo?: number, hi?: number) {
  const a = lo ?? Math.min(...values), b = hi ?? Math.max(...values);
  const w = (b - a) / bins || 1;
  const counts = new Array(bins).fill(0);
  values.forEach((v) => {
    const i = Math.min(bins - 1, Math.max(0, Math.floor((v - a) / w)));
    counts[i]++;
  });
  return counts.map((c, i) => ({ bin: +(a + w * (i + 0.5)).toFixed(2), count: c }));
}

/* ----------------------------------------------------------- CSV export --- */
export function toCSV(tracks: Track[]) {
  const cols = [
    "id", "name", "artist", "album", "genre", "release", "duration_ms", "tempo", "key", "mode",
    "danceability", "energy", "valence", "acousticness", "speechiness", "instrumentalness",
    "liveness", "loudness", "popularity", "streams", "playlist_adds", "skip_rate", "region",
  ];
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...tracks.map((t) => [
    t.id, t.name, t.artist, t.album, t.genre, t.release, t.durationMs, t.tempo, t.key, t.mode,
    t.danceability, t.energy, t.valence, t.acousticness, t.speechiness, t.instrumentalness,
    t.liveness, t.loudness, t.popularity, t.streams, t.playlistAdds, t.skipRate, t.region,
  ].map(esc).join(","))].join("\n");
}

export const TOTALS = {
  tracks: TRACKS.length,
  artists: new Set(TRACKS.map((t) => t.artist)).size,
  albums: new Set(TRACKS.map((t) => t.artist + "|" + t.album)).size,
  genres: GENRES.length,
  streams: TRACKS.reduce((s, t) => s + t.streams, 0),
};
