import { mean } from "./analysis";

/**
 * Ridge regression trained live in the browser on the filtered dataset —
 * the interactive twin of 04_popularity_model.py (which uses a RandomForest
 * stacking ensemble on the same feature matrix).
 */
export type Ridge = {
  keys: string[];
  mu: number[];
  sd: number[];
  w: number[];
  b: number;
  r2: number;
  mae: number;
  rmse: number;
  trainR2: number;
  predict: (row: Record<string, number>) => number;
};

const NORM_KEYS = ["energy", "valence", "danceability", "acousticness", "tempo", "instrumentalness", "speechiness", "loudness", "skipRate", "liveness"];

export function trainRidge(rows: Record<string, number>[], target: string, lambda = 1, epochs = 900, lr = 0.35): Ridge {
  const keys = rows.length ? NORM_KEYS.filter((k) => k in rows[0]) : NORM_KEYS;
  const y = rows.map((r) => r[target] as number);
  const X = rows.map((r) => keys.map((k) => r[k] as number));
  const mu = keys.map((_, j) => mean(X.map((r) => r[j])));
  const sd = keys.map((_, j) => {
    const m = mu[j];
    const s = Math.sqrt(mean(X.map((r) => (r[j] - m) ** 2)));
    return s || 1;
  });
  const Z = X.map((r) => r.map((v, j) => (v - mu[j]) / sd[j]));
  const yMu = mean(y);
  const ySd = Math.sqrt(mean(y.map((v) => (v - yMu) ** 2))) || 1;
  const yz = y.map((v) => (v - yMu) / ySd);

  const n = Z.length || 1, d = keys.length;
  const w = new Array(d).fill(0);
  let b = 0;
  for (let e = 0; e < epochs; e++) {
    const gw = new Array(d).fill(0);
    let gb = 0;
    for (let i = 0; i < Z.length; i++) {
      let p = b;
      for (let j = 0; j < d; j++) p += w[j] * Z[i][j];
      const err = p - yz[i];
      gb += err;
      for (let j = 0; j < d; j++) gw[j] += err * Z[i][j];
    }
    b -= (lr * 2 * gb) / n;
    for (let j = 0; j < d; j++) w[j] -= (lr * 2 * (gw[j] / n + lambda * w[j] / n));
  }

  const predictStd = (z: number[]) => {
    let p = b;
    for (let j = 0; j < d; j++) p += w[j] * z[j];
    return p * ySd + yMu;
  };
  const preds = Z.map(predictStd);
  const ssRes = y.reduce((s, v, i) => s + (v - preds[i]) ** 2, 0);
  const ssTot = y.reduce((s, v) => s + (v - yMu) ** 2, 0) || 1;
  const mae = mean(y.map((v, i) => Math.abs(v - preds[i])));

  return {
    keys, mu, sd, w, b,
    r2: 1 - ssRes / ssTot,
    trainR2: 1 - ssRes / ssTot,
    mae,
    rmse: Math.sqrt(ssRes / y.length),
    predict: (row) => predictStd(keys.map((k, j) => ((row[k] ?? mu[j]) - mu[j]) / sd[j])),
  };
}

/** Train/test split helper (mirrors sklearn train_test_split). */
export function split<T>(arr: T[], testFrac = 0.2, seed = 42) {
  let s = seed >>> 0;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296);
  const tagged = arr.map((x) => ({ x, r: rand() })).sort((a, b) => a.r - b.r);
  const cut = Math.max(1, Math.floor(tagged.length * (1 - testFrac)));
  return { train: tagged.slice(0, cut).map((t) => t.x), test: tagged.slice(cut).map((t) => t.x) };
}
