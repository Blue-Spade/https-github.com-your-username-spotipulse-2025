/**
 * SPOTIPULSE 2025  —  an original, fully synthetic "Spotify-style" audio-features dataset.
 * -----------------------------------------------------------------------------
 * Every artist, album and track in here is invented for this project. The values
 * are produced by a deterministic seeded generator (mulberry32) so the dataset is
 * reproducible, and the statistical structure is deliberately modelled so that
 * real relationships emerge (energy vs. streams, valence vs. skip-rate, tempo
 * clusters per genre, ...) — which is what makes the Python analysis interesting.
 */

/* ------------------------------------------------------------------ rng ---- */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20251207);
const range = (a: number, b: number) => a + rnd() * (b - a);
const jitter = (a: number, b: number) => (rnd() - 0.5) * (a + rnd() * (b - a));
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];

/* --------------------------------------------------------------- genres ---- */
export type GenreProfile = {
  name: string;
  color: string;
  tempo: [number, number];
  energy: number;
  valence: number;
  acoustic: number;
  dance: number;
  speech: number;
  instr: number;
  loud: number;
  dur: [number, number];
  adjectives: readonly string[];
  nouns: readonly string[];
};

export const GENRES: GenreProfile[] = [
  {
    name: "Neon Synthwave", color: "#f0338c", tempo: [98, 118], energy: 0.74, valence: 0.56,
    acoustic: 0.06, dance: 0.6, speech: 0.05, instr: 0.55, loud: -6.5, dur: [210, 280],
    adjectives: ["Neon", "Chrome", "Cassette", "Analog", "Vapour", "Midnight", "Laser"],
    nouns: ["Skyline", "Mirage", "Cruiser", "Arcade", "Highway", "Sunset", "Circuit"],
  },
  {
    name: "Afro-Fusion", color: "#f59e0b", tempo: [102, 126], energy: 0.81, valence: 0.82,
    acoustic: 0.16, dance: 0.87, speech: 0.13, instr: 0.12, loud: -5.4, dur: [180, 250],
    adjectives: ["Golden", "Sunlit", "Kente", "Mango", "Jubilant", "Radiant", "Bazaar"],
    nouns: ["Marketplace", "Drums", "Lagoon", "Harvest", "Dancefloor", "Equator", "Bloom"],
  },
  {
    name: "Lo-Fi Rain", color: "#7c9cff", tempo: [70, 88], energy: 0.24, valence: 0.42,
    acoustic: 0.82, dance: 0.48, speech: 0.07, instr: 0.78, loud: -14.2, dur: [120, 200],
    adjectives: ["Paper", "Dusty", "Sleepy", "Rainy", "Tender", "Faded", "Quiet"],
    nouns: ["Window", "Cassette", "Study", "Rain", "Polaroid", "Kettle", "Dream"],
  },
  {
    name: "Hyperpop Bloom", color: "#22d3ee", tempo: [142, 172], energy: 0.96, valence: 0.62,
    acoustic: 0.02, dance: 0.81, speech: 0.1, instr: 0.2, loud: -3.8, dur: [95, 165],
    adjectives: ["Glitch", "Sugar", "Bubble", "Digital", "Candy", "Turbo", "Hyper"],
    nouns: ["Overload", "Bloom", "Static", "Bounce", "Firework", "Panic", "Static"],
  },
  {
    name: "Indie Folktronica", color: "#84cc16", tempo: [92, 114], energy: 0.52, valence: 0.55,
    acoustic: 0.56, dance: 0.54, speech: 0.06, instr: 0.3, loud: -9.1, dur: [200, 275],
    adjectives: ["Wooden", "Wildflower", "Homemade", "Wandering", "Amber", "Pine", "Copper"],
    nouns: ["Harbour", "Lantern", "Field", "Riverbed", "Attic", "Cartography", "Winter"],
  },
  {
    name: "Liquid Drum & Bass", color: "#06b6d4", tempo: [168, 176], energy: 0.87, valence: 0.62,
    acoustic: 0.05, dance: 0.76, speech: 0.04, instr: 0.62, loud: -6.0, dur: [280, 380],
    adjectives: ["Liquid", "Velvet", "Rolling", "Aqua", "Fractal", "Silken", "Orbit"],
    nouns: ["Current", "Roller", "Signal", "Machine", "Nightbus", "Halfway", "Circuit"],
  },
  {
    name: "Neo-Soul Noir", color: "#a855f7", tempo: [76, 94], energy: 0.46, valence: 0.34,
    acoustic: 0.52, dance: 0.71, speech: 0.16, instr: 0.14, loud: -8.4, dur: [215, 300],
    adjectives: ["Velvet", "Smoke", "Blue", "Satin", "Noir", "Crooked", "Amber"],
    nouns: ["Confession", "Cigarette", "Basement", "Letter", "Afterhours", "Cathedral", "Skin"],
  },
  {
    name: "Desert Psych Rock", color: "#fb7185", tempo: [108, 142], energy: 0.82, valence: 0.5,
    acoustic: 0.2, dance: 0.42, speech: 0.06, instr: 0.63, loud: -5.9, dur: [300, 430],
    adjectives: ["Sunburnt", "Dune", "Kaleidoscope", "Feral", "Sandstone", "Rattlesnake", "Cosmic"],
    nouns: ["Ritual", "Canyon", "Vertigo", "Riot", "Mirage", "Bonfire", "Plateau"],
  },
  {
    name: "Monsoon Ghazal Pop", color: "#eab308", tempo: [88, 112], energy: 0.62, valence: 0.7,
    acoustic: 0.46, dance: 0.66, speech: 0.22, instr: 0.2, loud: -7.3, dur: [220, 320],
    adjectives: ["Mogul", "Jasmine", "Peacock", "Marigold", "Silken", "Rooftop", "Henna"],
    nouns: ["Monsoon", "Bazaar", "Rooftop", "Rickshaw", "Mehfil", "Monsoon", "Locket"],
  },
  {
    name: "Nordic Ambient", color: "#38bdf8", tempo: [58, 74], energy: 0.14, valence: 0.3,
    acoustic: 0.93, dance: 0.16, speech: 0.03, instr: 0.93, loud: -20.5, dur: [320, 520],
    adjectives: ["Glacial", "Pale", "Fjord", "Snowblind", "Hollow", "Aurora", "Winter"],
    nouns: ["Fjord", "Silence", "Icefield", "Tide", "Lantern", "Cathedral", "Drift"],
  },
  {
    name: "Trap Séance", color: "#8b5cf6", tempo: [128, 152], energy: 0.88, valence: 0.28,
    acoustic: 0.08, dance: 0.91, speech: 0.31, instr: 0.12, loud: -5.2, dur: [150, 215],
    adjectives: ["Obsidian", " Séance", "Phantom", "Grimy", "Hexed", "Midnight", "Chrome"],
    nouns: ["Séance", "Trapdoor", "Omen", "Vault", "Prayer", "Fever", "Static"],
  },
  {
    name: "Bossa Chillwave", color: "#2dd4bf", tempo: [92, 110], energy: 0.4, valence: 0.76,
    acoustic: 0.62, dance: 0.6, speech: 0.06, instr: 0.4, loud: -10.6, dur: [190, 260],
    adjectives: ["Salt", "Ipanema", "Lazy", "Coral", "Coconut", "Sunlit", "Breezy"],
    nouns: ["Tide", "Pavement", "Bossa", "Veranda", "Lagoon", "Summer", "Cooler"],
  },
  {
    name: "K-Indie Sparkle", color: "#f472b6", tempo: [104, 132], energy: 0.7, valence: 0.86,
    acoustic: 0.3, dance: 0.72, speech: 0.09, instr: 0.18, loud: -6.8, dur: [180, 240],
    adjectives: ["Sparkle", "Seoul", "Cotton", "Bunny", "Soda", "Petal", "Sugar"],
    nouns: ["Parade", "Cinema", "Busstop", "Diary", "Fireworks", "Confession", "Spring"],
  },
  {
    name: "Warehouse Techno", color: "#a3e635", tempo: [124, 136], energy: 0.93, valence: 0.48,
    acoustic: 0.04, dance: 0.95, speech: 0.05, instr: 0.8, loud: -5.0, dur: [330, 480],
    adjectives: ["Concrete", "Steel", "Warehouse", "Ketamine", "Bunker", "Industrial", "Analog"],
    nouns: ["Machine", "Loop", "Tunnel", "Strobe", "Concrete", "Hangar", "Dynamo"],
  },
  {
    name: "Cyberphonk Drift", color: "#ff2a6d", tempo: [132, 152], energy: 0.94, valence: 0.38,
    acoustic: 0.03, dance: 0.92, speech: 0.14, instr: 0.48, loud: -4.1, dur: [135, 195],
    adjectives: ["Cyber", "Phantom", "Turbo", "Chrome", "Overclock", "Nitro", "Midnight"],
    nouns: ["Drift", "Cowbell", "Protocol", "Chassis", "Vortex", "Telemetry", "Apex"],
  },
  {
    name: "Neural IDM", color: "#00f5d4", tempo: [118, 146], energy: 0.78, valence: 0.49,
    acoustic: 0.09, dance: 0.64, speech: 0.04, instr: 0.88, loud: -6.9, dur: [210, 320],
    adjectives: ["Neural", "Quantum", "Silicon", "Vector", "Fractal", "Tensor", "Cryo"],
    nouns: ["Lattice", "Kernel", "Echo", "Synapse", "Matrix", "Pulse", "Algorithm"],
  },
  {
    name: "Quantum Bass", color: "#3b82f6", tempo: [140, 160], energy: 0.95, valence: 0.44,
    acoustic: 0.02, dance: 0.86, speech: 0.08, instr: 0.66, loud: -3.6, dur: [185, 260],
    adjectives: ["Quantum", "Subzero", "Ion", "Plasma", "Hyper", "Laser", "Orbital"],
    nouns: ["Reactor", "Subwoofer", "Wobble", "Collider", "Photon", "Surge", "Gravity"],
  },
  {
    name: "Solaris Synthpop", color: "#facc15", tempo: [112, 126], energy: 0.79, valence: 0.85,
    acoustic: 0.08, dance: 0.83, speech: 0.07, instr: 0.28, loud: -5.5, dur: [195, 255],
    adjectives: ["Solaris", "Prism", "Hologram", "Electric", "Astral", "Starlight", "Laser"],
    nouns: ["Horizon", "Satellite", "Heartbeat", "Comet", "Euphoria", "Uplink", "Wave"],
  },
];

const ARTISTS: { name: string; genre: string; base: number; region: string; listeners: number }[] = [
  { name: "Vaporlane", genre: "Neon Synthwave", base: 82, region: "Berlin", listeners: 4.1 },
  { name: "Cassette Ghost", genre: "Neon Synthwave", base: 68, region: "Stockholm", listeners: 1.8 },
  { name: "Mira Vex", genre: "Neon Synthwave", base: 59, region: "Toronto", listeners: 0.9 },
  { name: "Kwesi Bloom", genre: "Afro-Fusion", base: 94, region: "Lagos", listeners: 18.4 },
  { name: "Zamari Okonjo", genre: "Afro-Fusion", base: 76, region: "Lagos", listeners: 5.2 },
  { name: "Adaeze Rainfall", genre: "Afro-Fusion", base: 63, region: "Cape Town", listeners: 1.4 },
  { name: "Tumbler & Kite", genre: "Afro-Fusion", base: 55, region: "Nairobi", listeners: 0.6 },
  { name: "Sixteen Rainy Mornings", genre: "Lo-Fi Rain", base: 71, region: "Global", listeners: 3.3 },
  { name: "Kettle Theory", genre: "Lo-Fi Rain", base: 64, region: "Tokyo", listeners: 1.1 },
  { name: "Mellowbray", genre: "Lo-Fi Rain", base: 52, region: "Seoul", listeners: 0.5 },
  { name: "Hexadecimal Heart", genre: "Hyperpop Bloom", base: 88, region: "Los Angeles", listeners: 9.7 },
  { name: "Sugar Static", genre: "Hyperpop Bloom", base: 74, region: "London", listeners: 3.9 },
  { name: "Glitter Vandal", genre: "Hyperpop Bloom", base: 61, region: "Seoul", listeners: 1.2 },
  { name: "The Copper Lanterns", genre: "Indie Folktronica", base: 79, region: "Dublin", listeners: 6.0 },
  { name: "Riverbed Cartography", genre: "Indie Folktronica", base: 67, region: "Melbourne", listeners: 2.2 },
  { name: "Pine & Static", genre: "Indie Folktronica", base: 58, region: "Vancouver", listeners: 0.8 },
  { name: "Silken Orbit", genre: "Liquid Drum & Bass", base: 85, region: "London", listeners: 11.2 },
  { name: "Nightbus Fractals", genre: "Liquid Drum & Bass", base: 72, region: "Bristol", listeners: 3.4 },
  { name: "Aqua Dynamo", genre: "Liquid Drum & Bass", base: 57, region: "Belo Horizonte", listeners: 0.7 },
  { name: "Satin Basements", genre: "Neo-Soul Noir", base: 81, region: "New Orleans", listeners: 7.5 },
  { name: "Odile Fontaine", genre: "Neo-Soul Noir", base: 66, region: "Paris", listeners: 2.0 },
  { name: "Blue Hour Choir", genre: "Neo-Soul Noir", base: 54, region: "Chicago", listeners: 0.5 },
  { name: "Kaleidoscope Dune", genre: "Desert Psych Rock", base: 78, region: "Joshua Tree", listeners: 5.6 },
  { name: "Rattlesnake Chorus", genre: "Desert Psych Rock", base: 69, region: "Austin", listeners: 2.8 },
  { name: "Sunburnt Ritual", genre: "Desert Psych Rock", base: 60, region: "Marrakesh", listeners: 1.1 },
  { name: "Marigold Mehfil", genre: "Monsoon Ghazal Pop", base: 86, region: "Mumbai", listeners: 13.9 },
  { name: "Jasmine Rickshaw", genre: "Monsoon Ghazal Pop", base: 73, region: "Delhi", listeners: 4.4 },
  { name: "Rooftop Henna", genre: "Monsoon Ghazal Pop", base: 62, region: "Karachi", listeners: 1.3 },
  { name: "Aurora Drift Unit", genre: "Nordic Ambient", base: 75, region: "Reykjavík", listeners: 4.8 },
  { name: "Fjord Silence", genre: "Nordic Ambient", base: 65, region: "Oslo", listeners: 2.1 },
  { name: "Snowblind Tide", genre: "Nordic Ambient", base: 53, region: "Tromsø", listeners: 0.6 },
  { name: "Obsidian Vault", genre: "Trap Séance", base: 91, region: "Atlanta", listeners: 22.8 },
  { name: "Phantom Omen", genre: "Trap Séance", base: 77, region: "Chicago", listeners: 6.1 },
  { name: "Hexed Cassette", genre: "Trap Séance", base: 64, region: "London", listeners: 1.6 },
  { name: "Coral Veranda", genre: "Bossa Chillwave", base: 74, region: "São Paulo", listeners: 3.7 },
  { name: "Coconut Tide Society", genre: "Bossa Chillwave", base: 63, region: "Rio de Janeiro", listeners: 1.5 },
  { name: "Soda Petal Club", genre: "K-Indie Sparkle", base: 89, region: "Seoul", listeners: 16.3 },
  { name: "Busstop Cinema", genre: "K-Indie Sparkle", base: 71, region: "Busan", listeners: 2.9 },
  { name: "Cotton Fireworks", genre: "K-Indie Sparkle", base: 58, region: "Incheon", listeners: 0.9 },
  { name: "Concrete Hangar", genre: "Warehouse Techno", base: 84, region: "Detroit", listeners: 10.4 },
  { name: "Bunker Dynamo", genre: "Warehouse Techno", base: 70, region: "Berlin", listeners: 4.2 },
  { name: "Strobe Tunnel", genre: "Warehouse Techno", base: 56, region: "Tbilisi", listeners: 1.0 },
  { name: "Kito Marlowe", genre: "Neo-Soul Noir", base: 83, region: "Lagos", listeners: 8.8 },
  { name: "Nordlys Ensemble", genre: "Nordic Ambient", base: 61, region: "Bergen", listeners: 0.9 },
  { name: "Tumbler Wave", genre: "Bossa Chillwave", base: 68, region: "Lisbon", listeners: 2.4 },
  { name: "Vaporlane & Friends", genre: "Hyperpop Bloom", base: 80, region: "Berlin", listeners: 6.6 },
  { name: "Chromatic Vault", genre: "Neon Synthwave", base: 71, region: "Munich", listeners: 2.7 },
  { name: "Sunlit Kora", genre: "Afro-Fusion", base: 83, region: "Dakar", listeners: 9.1 },
  { name: "Paper Umbrella", genre: "Lo-Fi Rain", base: 66, region: "Kyoto", listeners: 1.9 },
  { name: "Bubble Error", genre: "Hyperpop Bloom", base: 79, region: "Manchester", listeners: 4.8 },
  { name: "Moss Circuit", genre: "Indie Folktronica", base: 74, region: "Wellington", listeners: 3.1 },
  { name: "Ripple Dynamo", genre: "Liquid Drum & Bass", base: 81, region: "Leeds", listeners: 6.9 },
  { name: "Crooked Satin", genre: "Neo-Soul Noir", base: 72, region: "Memphis", listeners: 3.6 },
  { name: "Canyon Ritual", genre: "Desert Psych Rock", base: 77, region: "Fes", listeners: 4.4 },
  { name: "Peacock Monsoon", genre: "Monsoon Ghazal Pop", base: 84, region: "Hyderabad", listeners: 10.2 },
  { name: "Glacier Lantern", genre: "Nordic Ambient", base: 69, region: "Trondheim", listeners: 2.3 },
  { name: "Grimy Omen", genre: "Trap Séance", base: 86, region: "Toronto", listeners: 12.4 },
  { name: "Breezy Veranda", genre: "Bossa Chillwave", base: 70, region: "Curitiba", listeners: 2.6 },
  { name: "Petal Soda", genre: "K-Indie Sparkle", base: 82, region: "Daegu", listeners: 7.7 },
  { name: "Steel Loop", genre: "Warehouse Techno", base: 78, region: "Valencia", listeners: 5.3 },
  { name: "Kuroi Drift", genre: "Cyberphonk Drift", base: 92, region: "Tokyo", listeners: 19.6 },
  { name: "Nitro Telemetry", genre: "Cyberphonk Drift", base: 79, region: "Osaka", listeners: 6.4 },
  { name: "Chrome Chassis", genre: "Cyberphonk Drift", base: 68, region: "Warsaw", listeners: 2.5 },
  { name: "Zeta Protocol", genre: "Neural IDM", base: 84, region: "Zurich", listeners: 8.9 },
  { name: "Synapse Lattice", genre: "Neural IDM", base: 73, region: "Amsterdam", listeners: 3.8 },
  { name: "Cryo Kernel", genre: "Neural IDM", base: 62, region: "Helsinki", listeners: 1.4 },
  { name: "Aether Collider", genre: "Quantum Bass", base: 90, region: "London", listeners: 15.8 },
  { name: "Ion Subzero", genre: "Quantum Bass", base: 76, region: "Los Angeles", listeners: 5.5 },
  { name: "Volt Echo", genre: "Quantum Bass", base: 65, region: "Montreal", listeners: 1.9 },
  { name: "Nyx Uplink", genre: "Solaris Synthpop", base: 88, region: "Stockholm", listeners: 14.2 },
  { name: "Prism Satellite", genre: "Solaris Synthpop", base: 75, region: "Seoul", listeners: 4.9 },
  { name: "Astral Horizon", genre: "Solaris Synthpop", base: 64, region: "Melbourne", listeners: 1.7 },
];

const KEYS = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const REGIONS = ["Global", "North America", "Europe", "APAC", "LATAM", "MENA", "Africa"];
const ALBUM_SUFFIX = ["", " (Deluxe)", " — Live Sessions", " (Re-mastered)", " EP"];

export type Track = {
  id: string;
  name: string;
  artist: string;
  album: string;
  genre: string;
  genreColor: string;
  year: number;
  month: number;
  release: string;
  durationMs: number;
  tempo: number;
  keyIdx: number;
  key: string;
  mode: "major" | "minor";
  danceability: number;
  energy: number;
  valence: number;
  acousticness: number;
  speechiness: number;
  instrumentalness: number;
  liveness: number;
  loudness: number;
  streams: number;
  popularity: number;
  playlistAdds: number;
  skipRate: number;
  region: string;
};

const r2 = (v: number) => Math.round(v * 100) / 100;

function build(): Track[] {
  const out: Track[] = [];
  const seenNames = new Set<string>();
  let n = 0;
  for (const a of ARTISTS) {
    const g = GENRES.find((x) => x.name === a.genre)!;
    const albumsInCatalog = 2 + Math.floor(rnd() * 2);
    for (let al = 0; al < albumsInCatalog; al++) {
      // album title derived from one of its tracks + a suffix
      const year = 2018 + Math.floor(rnd() * 8);
      const month = 1 + Math.floor(rnd() * 12);
      const tracksOnAlbum = 3 + Math.floor(rnd() * 4);
      let albumTitle = "";
      for (let t = 0; t < tracksOnAlbum; t++) {
        let name = "";
        let guard = 0;
        do {
          const style = rnd();
          if (style < 0.45) name = `${pick(g.adjectives)} ${pick(g.nouns)}`;
          else if (style < 0.72) name = `${pick(g.nouns)} ${pick(["I", "II", "III", "IV", "V"])}`;
          else if (style < 0.88) name = `${pick(g.adjectives)} ${pick(g.nouns)} (${pick(["Reprise", "Interlude", "Outro", "2AM Mix", "Sunrise Edit"])})`;
          else name = pick(g.nouns);
          guard++;
        } while (seenNames.has(name) && guard < 60);
        seenNames.add(name);
        if (!albumTitle) albumTitle = name;

        const tempo = Math.round(range(g.tempo[0], g.tempo[1]));
        const energy = clamp(g.energy + jitter(0.16, 0.05));
        const valence = clamp(g.valence + jitter(0.22, 0.08) - (rnd() < 0.12 ? 0.25 : 0));
        const dance = clamp(g.dance + jitter(0.18, 0.06));
        const acoustic = clamp(g.acoustic + jitter(0.18, 0.06));
        const speech = clamp(g.speech + jitter(0.05, 0.03));
        const instr = clamp(g.instr + jitter(0.25, 0.1));
        const liveness = clamp(0.12 + rnd() * 0.35);
        const loudness = Math.round((g.loud + jitter(2.5, 1.5)) * 10) / 10;
        const durationMs = Math.round(range(g.dur[0], g.dur[1]) * 1000);

        const recency = year >= 2024 ? 6 : year >= 2022 ? 3 : year >= 2020 ? 1 : -3;
        let pop =
          a.base * 0.62 +
          (energy - 0.55) * 26 +
          (dance - 0.6) * 16 +
          (valence - 0.55) * 12 -
          Math.abs(tempo - 118) * 0.055 -
          Math.max(0, instr - 0.7) * 14 +
          recency +
          jitter(14, 6);
        // a handful of genuine viral outliers — makes the EDA spicier
        if (rnd() < 0.035) pop += 30 + rnd() * 22;
        pop = clamp(pop, 8, 99);

        const streams = Math.max(
          12000,
          Math.round((Math.pow(pop, 2.85) / Math.pow(100, 2.85)) * 610_000_000 * (0.55 + rnd() * 0.9)),
        );
        const skipRate = clamp(0.62 - valence * 0.33 - energy * 0.13 + speech * 0.22 + (rnd() - 0.5) * 0.12, 0.04, 0.74);
        const playlistAdds = Math.round(streams * (0.0016 + dance * 0.0038 + valence * 0.0022));

        n++;
        out.push({
          id: `SP-${String(n).padStart(4, "0")}`,
          name,
          artist: a.name,
          album: albumTitle + (albumsInCatalog > 1 ? ALBUM_SUFFIX[al % 2] : ""),
          genre: g.name,
          genreColor: g.color,
          year,
          month,
          release: `${year}-${String(month).padStart(2, "0")}-${
            ["05", "12", "18", "24", "29"][Math.floor(rnd() * 5)]
          }`,
          durationMs,
          tempo,
          keyIdx: Math.floor(rnd() * 12),
          key: KEYS[Math.floor(rnd() * 12)],
          mode: rnd() < 0.58 ? "major" : "minor",
          danceability: r2(dance),
          energy: r2(energy),
          valence: r2(valence),
          acousticness: r2(acoustic),
          speechiness: r2(speech),
          instrumentalness: r2(instr),
          liveness: r2(liveness),
          loudness,
          streams,
          popularity: Math.round(pop),
          playlistAdds,
          skipRate: r2(skipRate),
          region: REGIONS[Math.floor(rnd() * REGIONS.length)],
        });
      }
    }
  }
  // keep the strongest 820 rows so the published catalogue is a fixed size
  return out.sort((x, y) => y.streams - x.streams).slice(0, 820);
}

export const TRACKS: Track[] = build();
export const GENRE_NAMES = GENRES.map((g) => g.name);
export const GENRE_COLORS: Record<string, string> = Object.fromEntries(
  GENRES.map((g) => [g.name, g.color]),
);
export const FEATURE_LABELS = {
  danceability: "Danceability",
  energy: "Energy",
  valence: "Valence (mood)",
  acousticness: "Acousticness",
  speechiness: "Speechiness",
  instrumentalness: "Instrumentalness",
  liveness: "Liveness",
  loudness: "Loudness",
  tempo: "Tempo",
  streams: "Streams",
  skipRate: "Skip rate",
  popularity: "Popularity",
} as const;
export type FeatureKey = keyof typeof FEATURE_LABELS;

export const fmtNum = (n: number) => {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return String(n);
};
export const fmtDur = (ms: number) =>
  `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
