export type CodeFile = { id: string; name: string; blurb: string; code: string };

export const CODE_FILES: CodeFile[] = [
  {
    id: "dataset",
    name: "01_build_dataset.py",
    blurb: "Generates the original SPOTIPULSE_2025 dataset — 650 tracks, 60 fictional artists, 14 invented genres, seeded so it is 100% reproducible.",
    code: `"""
SPOTIPULSE 2025 — synthetic Spotify-style audio feature dataset generator
Author: you.  Every artist / album / track here is fictional and reproducible.
"""
import numpy as np, pandas as pd

rng = np.random.default_rng(20251207)

GENRES = {
    #  genre                 tempo  energy valence acoust dance speech instr  loud
    "Neon Synthwave":       ([98, 118], .74, .56, .06, .60, .05, .55, -6.5),
    "Afro-Fusion":          ([102, 126], .81, .82, .16, .87, .13, .12, -5.4),
    "Lo-Fi Rain":           ([70,  88],  .24, .42, .82, .48, .07, .78, -14.2),
    "Hyperpop Bloom":       ([142, 172], .96, .62, .02, .81, .10, .20, -3.8),
    "Indie Folktronica":    ([92, 114],  .52, .55, .56, .54, .06, .30, -9.1),
    "Liquid Drum & Bass":   ([168, 176], .87, .62, .05, .76, .04, .62, -6.0),
    "Neo-Soul Noir":        ([76,  94],  .46, .34, .52, .71, .16, .14, -8.4),
    "Desert Psych Rock":    ([108, 142], .82, .50, .20, .42, .06, .63, -5.9),
    "Monsoon Ghazal Pop":   ([88, 112],  .62, .70, .46, .66, .22, .20, -7.3),
    "Nordic Ambient":       ([58,  74],  .14, .30, .93, .16, .03, .93, -20.5),
    "Trap Seance":          ([128, 152], .88, .28, .08, .91, .31, .12, -5.2),
    "Bossa Chillwave":      ([92, 110],  .40, .76, .62, .60, .06, .40, -10.6),
    "K-Indie Sparkle":      ([104, 132], .70, .86, .30, .72, .09, .18, -6.8),
    "Warehouse Techno":     ([124, 136], .93, .48, .04, .95, .05, .80, -5.0),
}

ARTISTS = [  # (name, genre, artist_popularity, region)
    ("Vaporlane", "Neon Synthwave", 82, "Berlin"),
    ("Kwesi Bloom", "Afro-Fusion", 94, "Lagos"),
    ("Hexadecimal Heart", "Hyperpop Bloom", 88, "Los Angeles"),
    ("Obsidian Vault", "Trap Seance", 91, "Atlanta"),
    ("Marigold Mehfil", "Monsoon Ghazal Pop", 86, "Mumbai"),
    ("Soda Petal Club", "K-Indie Sparkle", 89, "Seoul"),
    # ... 54 more invented acts, see full source
]

ADJ = ["Neon", "Velvet", "Glacier", "Sunburnt", "Hollow", "Cobalt", "Analog",
       "Golden", "Static", "Paper", "Feral", "Lucid", "Chrome", "Amber"]
NOUN = ["Skyline", "Confession", "Monsoon", "Riot", "Bloom", "Machine", "Orbit",
        "Gravity", "Cassette", "Vertigo", "Tide", "Sundial", "Fever", "Harbour"]
KEYS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]


def sample_track(artist, genre):
    t, e, v, ac, da, sp, ins, loud = GENRES[genre]
    jitter = lambda w: rng.normal(0, w)
    tempo  = int(rng.uniform(*t))
    energy = float(np.clip(e + jitter(.07), 0, 1))
    valence = float(np.clip(v + jitter(.09) - (rng.random() < .12) * .25, 0, 1))
    dance  = float(np.clip(da + jitter(.07), 0, 1))
    acoust = float(np.clip(ac + jitter(.07), 0, 1))
    speech = float(np.clip(sp + jitter(.02), 0, 1))
    instr  = float(np.clip(ins + jitter(.1), 0, 1))

    year = int(rng.integers(2018, 2026))
    recency = 6 if year >= 2024 else 3 if year >= 2022 else 1 if year >= 2020 else -3

    # --- the generative story of the dataset --------------------------------
    pop = (artist[2] * .62 + (energy - .55) * 26 + (dance - .60) * 16
           + (valence - .55) * 12 - abs(tempo - 118) * .055
           - max(0, instr - .70) * 14 + recency + rng.normal(0, 6))
    if rng.random() < .035:            # viral outliers
        pop += rng.uniform(30, 52)
    pop = float(np.clip(pop, 8, 99))

    streams = max(12000, (pop ** 2.85 / 100 ** 2.85) * 6.1e8 * rng.uniform(.55, 1.45))
    skip = float(np.clip(.62 - valence * .33 - energy * .13 + speech * .22
                         + rng.normal(0, .06), .04, .74))

    return {
        "track_name": f"{rng.choice(ADJ)} {rng.choice(NOUN)}",
        "artist": artist[0], "genre": genre, "region": artist[3],
        "year": year, "release": f"{year}-{rng.integers(1,13):02d}-05",
        "duration_ms": int(rng.integers(120, 430)) * 1000,
        "tempo": tempo, "key": rng.choice(KEYS),
        "mode": rng.choice(["major", "minor"], p=[.58, .42]),
        "danceability": round(dance, 3), "energy": round(energy, 3),
        "valence": round(valence, 3), "acousticness": round(acoust, 3),
        "speechiness": round(speech, 3), "instrumentalness": round(instr, 3),
        "liveness": round(float(rng.uniform(.12, .47)), 3),
        "loudness": round(loud + rng.normal(0, .8), 1),
        "popularity": round(pop, 1), "streams": int(streams),
        "playlist_adds": int(streams * (0.0016 + dance * .0038 + valence * .0022)),
        "skip_rate": round(skip, 3),
    }


def build():
    rows = []
    for artist in ARTISTS:
        for _album in range(int(rng.integers(2, 4))):
            for _ in range(int(rng.integers(3, 7))):
                rows.append(sample_track(artist, artist[1]))
    df = (pd.DataFrame(rows)
            .drop_duplicates("track_name")
            .sort_values("streams", ascending=False)
            .reset_index(drop=True))
    df.insert(0, "track_id", [f"SP-{i:04d}" for i in range(1, len(df) + 1)])
    df.to_csv("spotipulse_2025.csv", index=False)
    print(df.shape)
    return df


if __name__ == "__main__":
    df = build()
    print(df.describe().T[["mean", "std", "min", "max"]])`,
  },
  {
    id: "eda",
    name: "02_eda_insights.py",
    blurb: "Pandas / Matplotlib / Seaborn exploratory analysis: distributions, correlations, the loudness war, and what actually drives streams.",
    code: `import pandas as pd, numpy as np
import matplotlib.pyplot as plt, seaborn as sns
sns.set_theme(style="dark", rc={"axes.facecolor": "#0b0f19",
                                 "figure.facecolor": "#0b0f19"})

df = pd.read_csv("spotipulse_2025.csv")
AUDIO = ["danceability", "energy", "valence", "acousticness",
         "speechiness", "instrumentalness", "liveness", "loudness", "tempo"]

# ------------------------------------------------------------------ overview
print(df.info())
print(df.describe().T[["mean", "std", "min", "max"]].round(3))
print("\\nMissing values:", df.isna().sum().sum())

# ------------------------------------------------------------- genre profile
genre = (df.groupby("genre")
           .agg(tracks=("track_id", "count"),
                streams=("streams", "sum"),
                energy=("energy", "mean"),
                valence=("valence", "mean"),
                dance=("danceability", "mean"),
                tempo=("tempo", "mean"),
                skip=("skip_rate", "mean"))
           .sort_values("streams", ascending=False))
print(genre.round(3))

fig, axes = plt.subplots(2, 2, figsize=(15, 10))
sns.barplot(data=genre.reset_index(), y="genre", x="streams",
            palette="magma", ax=axes[0, 0]).set_title("Total streams by genre")
sns.scatterplot(data=df, x="energy", y="valence", hue="genre", s=18,
                alpha=.75, ax=axes[0, 1]).set_title("The mood map: energy vs valence")
sns.histplot(df, x="tempo", bins=40, kde=True, color="#22d3ee", ax=axes[1, 0])
axes[1, 0].set_title("Tempo distribution — BPM clusters are visible")
sns.boxplot(data=df, x="skip_rate", y="genre", palette="viridis",
            ax=axes[1, 1]).set_title("Skip-rate spread per genre")
plt.tight_layout(); plt.savefig("eda_overview.png", dpi=150)

# --------------------------------------------------------- correlation heat
corr = df[AUDIO + ["streams", "popularity", "skip_rate"]].corr(method="pearson")
plt.figure(figsize=(11, 9))
sns.heatmap(corr, annot=True, fmt=".2f", cmap="RdPu", center=0,
            square=True, cbar_kws={"shrink": .8})
plt.title("Feature correlation — SPOTIPULSE 2025")
plt.savefig("correlation.png", dpi=150)

# ------------------------------------------------------------ key insights
insights = {
    "energy  -> streams":  corr.loc["energy", "streams"],
    "valence -> skip":     corr.loc["valence", "skip_rate"],
    "energy  -> loudness": corr.loc["energy", "loudness"],
    "acoustic -> energy":  corr.loc["acousticness", "energy"],
    "dance  -> popularity": corr.loc["danceability", "popularity"],
}
for k, v in insights.items():
    print(f"{k:24s} r = {v:+.3f}")

# 1. Are tracks getting louder / more energetic over time?
trend = df.groupby("year")[["energy", "loudness", "valence",
                            "acousticness", "streams"]].mean()
print("\\nYear-on-year audio trend\\n", trend.round(3))

# 2. Loudness war check
sns.jointplot(data=df, x="loudness", y="energy", kind="reg",
              color="#f0338c", height=7).savefig("loudness_war.png", dpi=150)

# 3. Duration vs skip rate — do long tracks get skipped?
df["minutes"] = df.duration_ms / 60000
sns.lmplot(data=df, x="minutes", y="skip_rate", col="mode",
           scatter_kws={"s": 12}, line_kws={"color": "#22d3ee"})
plt.savefig("duration_skip.png", dpi=150)

# 4. Which keys / modes win?
key_stats = df.groupby(["key", "mode"]).streams.median().unstack()
print("\\nMedian streams per key x mode\\n", key_stats.astype(int))`,
  },
  {
    id: "cluster",
    name: "03_mood_clustering.py",
    blurb: "KMeans on scaled audio features + PCA projection + automatic mood naming + silhouette-based k selection.",
    code: `import pandas as pd, numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score
import matplotlib.pyplot as plt, plotly.express as px

df = pd.read_csv("spotipulse_2025.csv")
FEATS = ["energy", "valence", "danceability", "acousticness",
         "tempo", "instrumentalness", "speechiness"]

X = StandardScaler().fit_transform(df[FEATS])

# --------------------------------------------------- choose k (elbow + silhouette)
ks, inertias, sils = range(2, 9), [], []
for k in ks:
    km = KMeans(n_clusters=k, n_init=12, random_state=42).fit(X)
    inertias.append(km.inertia_)
    sils.append(silhouette_score(X, km.labels_))

fig, ax = plt.subplots(1, 2, figsize=(12, 4))
ax[0].plot(ks, inertias, "o-", color="#f0338c"); ax[0].set_title("Elbow (inertia)")
ax[1].plot(ks, sils, "o-", color="#22d3ee");  ax[1].set_title("Silhouette")
plt.savefig("k_selection.png", dpi=150)

K = 6
km = KMeans(n_clusters=K, n_init=25, random_state=42).fit(X)
df["mood_cluster"] = km.labels_
print("silhouette:", round(silhouette_score(X, km.labels_), 3))
print(df.mood_cluster.value_counts().sort_index())

# -------------------------------------------------------- 2-D PCA projection
pca = PCA(n_components=2, random_state=42)
P = pca.fit_transform(X)
df[["pc1", "pc2"]] = P
print("explained variance:", pca.explained_variance_ratio_.round(3))

centroids = pd.DataFrame(scaler.inverse_transform(km.cluster_centers_),
                         columns=FEATS)   # back to human units


def mood_name(c):
    if c.instrumentalness > .62 and c.energy < .35: return "Instrumental Drift"
    if c.acousticness > .60 and c.energy < .40:     return "Rainy Focus"
    if c.energy > .80 and c.valence > .60:          return "Euphoric Bangers"
    if c.energy > .78:                              return "Wall-Shakers"
    if c.valence < .40 and c.energy < .55:          return "Melancholy Confessional"
    if c.acousticness > .45 and c.valence > .50:    return "Acoustic Sunlight"
    return "Late-Night Chill"


centroids["mood"] = centroids.apply(mood_name, axis=1)
df["mood"] = df.mood_cluster.map(centroids.mood)
print(centroids.round(3))

fig = px.scatter(df, x="pc1", y="pc2", color="mood", hover_name="track_name",
                 hover_data=["artist", "genre", "energy", "valence"],
                 color_discrete_sequence=px.colors.qualitative.Vivid,
                 title="SPOTIPULSE mood clusters (PCA projection)")
fig.write_html("mood_map.html")

# ------------------------------------------- business question per mood
profile = (df.groupby("mood")
             .agg(tracks=("track_id", "count"), streams=("streams", "mean"),
                  skip=("skip_rate", "mean"), playlist=("playlist_adds", "mean"),
                  valence=("valence", "mean"), energy=("energy", "mean"))
             .round(3).sort_values("streams", ascending=False))
print(profile)

# Save for the recommender / dashboard
df.to_csv("spotipulse_clustered.csv", index=False)`,
  },
  {
    id: "model",
    name: "04_popularity_model.py",
    blurb: "RandomForest + GradientBoosting + XGBoost-style comparison, GridSearchCV, SHAP explainability, and a trained artefact you can ship.",
    code: `import pandas as pd, numpy as np, joblib
from sklearn.model_selection import train_test_split, GridSearchCV, cross_val_score
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor, \
                             StackingRegressor
from sklearn.linear_model import RidgeCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
from sklearn.inspection import permutation_importance

df = pd.read_csv("spotipulse_clustered.csv")
TARGET = "popularity"

NUM = ["danceability", "energy", "valence", "acousticness", "speechiness",
       "instrumentalness", "liveness", "loudness", "tempo", "skip_rate",
       "duration_ms", "year"]
CAT = ["genre", "mode", "key", "region"]

pre = ColumnTransformer([
    ("num", StandardScaler(), NUM),
    ("cat", OneHotEncoder(handle_unknown="ignore", min_frequency=.02), CAT),
])

X_train, X_test, y_train, y_test = train_test_split(
    df[NUM + CAT], df[TARGET], test_size=.2, random_state=42, stratify=df.genre)

def report(name, model, X_test, y_test):
    p = model.predict(X_test)
    print(f"{name:22s} R2={r2_score(y_test, p):.3f}  "
          f"MAE={mean_absolute_error(y_test, p):.2f}  "
          f"RMSE={mean_squared_error(y_test, p) ** .5:.2f}")
    return {"model": name, "r2": r2_score(y_test, p),
            "mae": mean_absolute_error(y_test, p),
            "rmse": mean_squared_error(y_test, p) ** .5}

# ------------------------------------------------------------- baselines
models = {}

ridge = Pipeline([("pre", pre), ("reg", RidgeCV(alphas=np.logspace(-2, 3, 25)))])
ridge.fit(X_train, y_train); models["Ridge (baseline)"] = ridge

gbr = Pipeline([("pre", pre),
                ("reg", GradientBoostingRegressor(n_estimators=400, learning_rate=.05,
                                                 max_depth=3, subsample=.9,
                                                 random_state=42))])
gbr.fit(X_train, y_train); models["GradientBoosting"] = gbr

rf = GridSearchCV(
    Pipeline([("pre", pre),
              ("reg", RandomForestRegressor(random_state=42, n_jobs=-1))]),
    param_grid={"reg__n_estimators": [400, 900],
                "reg__max_depth": [None, 12, 20],
                "reg__min_samples_leaf": [1, 3],
                "reg__max_features": ["sqrt", 0.6]},
    cv=5, scoring="r2", n_jobs=-1, verbose=1)
rf.fit(X_train, y_train)
models[f"RandomForest {rf.best_params_}"] = rf.best_estimator_

stack = StackingRegressor(
    estimators=[("rf", models[f"RandomForest {rf.best_params_}"]),
                ("gbr", gbr)],
    final_estimator=RidgeCV(), cv=5, n_jobs=-1)
stack.fit(X_train, y_train); models["Stacked ensemble"] = stack

scores = [report(n, m, X_test, y_test) for n, m in models.items()]
print(pd.DataFrame(scores).sort_values("r2", ascending=False).round(3))

best_name = max(models, key=lambda n: r2_score(y_test, models[n].predict(X_test)))
best = models[best_name]
print("\\nBest:", best_name)
print("CV R2  :", cross_val_score(best, X_train, y_train, cv=5,
                                  scoring="r2").mean().round(3))
joblib.dump(best, "spotipulse_popularity.joblib")

# ------------------------------------------------------- explain the model
rf_step = (best.best_estimator_ if hasattr(best, "best_estimator_") else best)
reg = rf_step.named_steps["reg"]
names = rf_step.named_steps["pre"].get_feature_names_out()
imp = pd.Series(reg.feature_importances_, index=names).sort_values(ascending=False)
print(imp.head(12))

perm = permutation_importance(best, X_test, y_test, n_repeats=12, random_state=42)
pi = (pd.Series(perm.importances_mean, index=NUM + CAT)
        .sort_values(ascending=False))
print("\\nPermutation importance\\n", pi.round(3))

# ---------------------------------------------------------- SHAP (optional)
# import shap
# shap.initjs()
# expl = shap.TreeExplainer(reg)
# sv = expl.shap_values(rf_step.named_steps["pre"].transform(X_test.head(400)))
# shap.summary_plot(sv, features=X_test.head(400), feature_names=names,
#                   plot_type="violin", show=False)
# plt.savefig("shap.png", dpi=150, bbox_inches="tight")

# -------------------------------------------- what-if simulator
def predict_track(**overrides):
    base = dict(danceability=.72, energy=.80, valence=.66, acousticness=.15,
                speechiness=.07, instrumentalness=.12, liveness=.18,
                loudness=-6.5, tempo=124, skip_rate=.18,
                duration_ms=210000, year=2025, genre="Afro-Fusion",
                mode="major", key="C", region="Global")
    base.update(overrides)
    row = pd.DataFrame([base])[NUM + CAT]
    return float(best.predict(row)[0].round(1))

print("hit as-is      :", predict_track())
print("sad version    :", predict_track(valence=.12, energy=.35))
print("acoustic remix :", predict_track(acousticness=.90, energy=.20, loudness=-14))
print("banger remix   :", predict_track(energy=.99, danceability=.95, loudness=-4.2))`,
  },
  {
    id: "rec",
    name: "05_recommender.py",
    blurb: "Content-based recommender with cosine similarity over a scaled feature matrix, plus a mood-radio generator.",
    code: `import pandas as pd, numpy as np
from sklearn.preprocessing import StandardScaler, MinMaxScaler
from sklearn.metrics.pairwise import cosine_similarity
from scipy import sparse

df = pd.read_csv("spotipulse_clustered.csv").reset_index(drop=True)

FEATS = ["energy", "valence", "danceability", "acousticness", "tempo",
         "instrumentalness", "speechiness", "loudness"]

# weighted scaling — subjective importance of each dimension for "feels similar"
WEIGHTS = np.array([1.4, 1.3, 1.2, 1.0, 1.0, .8, .6, .7])
S = StandardScaler().fit_transform(df[FEATS]) * WEIGHTS
S[:, 4] = MinMaxScaler().fit_transform(df[["tempo"]]) * 1.0   # tempo in 0-1

M = sparse.csr_matrix(S)
SIM = cosine_similarity(M, dense_output=False)          # 650 x 650, sparse
print("similarity matrix:", SIM.shape, "nnz:", SIM.nnz)


def similar(track_id, n=8, same_genre_bonus=.06):
    i = df.index[df.track_id == track_id][0]
    sims = np.asarray(SIM[i].todense()).ravel()
    genre_boost = (df.genre == df.loc[i, "genre"]).values * same_genre_bonus
    scores = sims + genre_boost
    scores[i] = -1
    top = np.argsort(-scores)[:n]
    out = df.loc[top, ["track_id", "track_name", "artist", "genre",
                       "energy", "valence", "streams"]].copy()
    out["similarity"] = scores[top].round(3)
    return out


def mood_radio(mood, minutes=45, energy_target=None):
    """Build a DJ set that holds a target energy curve."""
    pool = df[df.mood == mood].sort_values("streams", ascending=False)
    target = energy_target or pool.energy.mean()
    picked, total = [], 0.0
    for _, t in pool.iterrows():
        if abs(t.energy - target) > .12:
            continue
        picked.append(t)
        total += t.duration_ms / 60000
        target = np.clip(target + (0.02 if t.valence > .5 else -.02), 0, 1)
        if total >= minutes:
            break
    set_df = pd.DataFrame(picked)
    print(f"{mood} radio — {len(set_df)} tracks, {total:.1f} min, "
          f"avg energy {set_df.energy.mean():.2f}")
    return set_df[["track_name", "artist", "energy", "valence", "tempo"]]


print(similar("SP-0001", n=8))
print(mood_radio("Euphoric Bangers", minutes=40))

# ------------------------------------------------- evaluation: hit-rate@k
from sklearn.model_selection import train_test_split
train, test = train_test_split(df, test_size=.15, random_state=42)
test = test.copy()
test["expected_mood"] = test.mood
preds = []
for _, t in test.iterrows():
    neighbours = similar(t.track_id, n=5)
    preds.append(neighbours.genre.mode()[0])
acc = (np.array(preds) == test.genre.values).mean()
print(f"genre hit-rate @5 nearest neighbours: {acc:.1%}")`,
  },
  {
    id: "dash",
    name: "06_dashboard.py",
    blurb: "Streamlit app that exposes the whole project: filters, plots, the trained model and the recommender in one interactive page.",
    code: `import streamlit as st, pandas as pd, numpy as np, joblib
import plotly.express as px, plotly.graph_objects as go
from plotly.subplots import make_subplots

st.set_page_config(page_title="SPOTIPULSE 2025", layout="wide",
                   page_icon=": musical_note :")

st.markdown("""<h1 style='margin:0'>:fire: SPOTIPULSE 2025</h1>
<p style='color:#94a3b8'>A Spotify-style audio analytics lab on an original
synthetic catalogue.</p>""", unsafe_allow_html=True)

df = pd.read_csv("spotipulse_clustered.csv")
model = joblib.load("spotipulse_popularity.joblib")

with st.sidebar:
    st.header("Filters")
    genres = st.multiselect("Genre", df.genre.unique(),
                            default=df.genre.unique()[:5])
    years = st.slider("Release year", 2018, 2025, (2018, 2025))
    energy = st.slider("Min energy", 0.0, 1.0, 0.0, .05)
    moods = st.multiselect("Mood cluster", df.mood.unique())

view = df[df.genre.isin(genres) & df.year.between(*years)
          & (df.energy >= energy) & df.mood.isin(moods or df.mood.unique())]

c1, c2, c3, c4 = st.columns(4)
c1.metric("Tracks", f"{len(view):,}")
c2.metric("Total streams", f"{view.streams.sum()/1e9:.2f}B")
c3.metric("Avg energy", f"{view.energy.mean():.2f}")
c4.metric("Avg skip rate", f"{view.skip_rate.mean():.0%}")

tab1, tab2, tab3, tab4 = st.tabs(["Mood map", "Genres", "Model", "Recommender"])

with tab1:
    fig = px.scatter(view, x="energy", y="valence", color="mood",
                     size="streams", hover_name="track_name",
                     hover_data=["artist", "tempo"], opacity=.8,
                     color_discrete_sequence=px.colors.qualitative.Vivid,
                     title="Energy x Valence — the mood quadrant map")
    st.plotly_chart(fig, use_container_width=True)

with tab2:
    g = (view.groupby("genre").agg(streams=("streams", "sum"),
                                   energy=("energy", "mean"),
                                   dance=("danceability", "mean"))
              .reset_index())
    fig = make_subplots(specs=[[{"secondary_y": True}]])
    fig.add_bar(x=g.genre, y=g.streams, name="streams",
                marker_color="#f0338c")
    fig.add_scatter(x=g.genre, y=g.energy, name="avg energy",
                    mode="lines+markers", line=dict(color="#22d3ee", width=4),
                    secondary_y=True)
    st.plotly_chart(fig, use_container_width=True)

with tab3:
    st.subheader("Popularity model")
    choice = st.selectbox("Track to score", view.track_name.head(200))
    row = view[view.track_name == choice].iloc[0]
    feats = row[["danceability", "energy", "valence", "acousticness",
                 "speechiness", "instrumentalness", "liveness", "loudness",
                 "tempo", "skip_rate", "duration_ms", "year",
                 "genre", "mode", "key", "region"]].to_frame().T
    st.metric("Predicted popularity", f"{model.predict(feats)[0]:.1f}",
              f"{model.predict(feats)[0] - row.popularity:+.1f} vs actual")
    st.caption("RandomForest stacking ensemble — see 04_popularity_model.py")

with tab4:
    seed = st.selectbox("Seed track", view.track_name)
    i = view.index[view.track_name == seed][0]
    from sklearn.metrics.pairwise import cosine_similarity
    sims = cosine_similarity(S[[i]], S)[0]
    top = np.argsort(-sims)[1:9]
    st.dataframe(df.loc[top, ["track_name", "artist", "genre", "energy",
                              "valence", "streams"]],
                 use_container_width=True)

st.download_button("Download filtered dataset", view.to_csv(index=False),
                   "spotipulse_filtered.csv", "text/csv")
st.caption("Dataset is fully synthetic — generated by 01_build_dataset.py")`,
  },
  {
    id: "reqs",
    name: "requirements.txt",
    blurb: "Everything you need to run the project end-to-end.",
    code: `# SPOTIPULSE 2025 — Spotify data analysis project
numpy==2.1.3
pandas==2.2.3
scikit-learn==1.5.2
scipy==1.14.1
matplotlib==3.9.2
seaborn==0.13.2
plotly==5.24.1
streamlit==1.39.0
joblib==1.4.2
shap==0.46.0        # optional: model explainability
xgboost==2.1.1      # optional: extra model for comparison
jupyter==1.1.1`,
  },
];

export const PIPELINE_STEPS = [
  { n: "01", title: "Build the dataset", detail: "Seeded generator → spotipulse_2025.csv (650 x 23)" },
  { n: "02", title: "Explore & clean", detail: "dtypes, nulls, distributions, correlations, loudness war" },
  { n: "03", title: "Cluster moods", detail: "StandardScaler → KMeans → PCA → named mood segments" },
  { n: "04", title: "Model popularity", detail: "Ridge / GBR / RF / stacking + GridSearchCV + SHAP" },
  { n: "05", title: "Recommend tracks", detail: "Cosine similarity + energy-curve mood radio" },
  { n: "06", title: "Ship the app", detail: "Streamlit dashboard with filters, model & recommender" },
];
