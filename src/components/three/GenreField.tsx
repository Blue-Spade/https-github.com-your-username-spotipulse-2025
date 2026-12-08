import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html, Grid } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useRef, useState } from "react";
import * as THREE from "three";
import { fmtNum } from "@/data/dataset";
import type { GenreStat } from "@/lib/analysis";

export type Metric = "streams" | "avgEnergy" | "avgValence" | "avgDance" | "avgTempo" | "avgAcoustic" | "avgSkip" | "avgPop" | "count";

export const METRICS: { key: Metric; label: string; fmt: (s: GenreStat) => string; max: (s: GenreStat[]) => number }[] = [
  { key: "streams", label: "Total streams", fmt: (s) => fmtNum(s.streams), max: (a) => Math.max(...a.map((s) => s.streams)) },
  { key: "avgEnergy", label: "Avg energy", fmt: (s) => s.avgEnergy.toFixed(2), max: (a) => Math.max(...a.map((s) => s.avgEnergy), 0.2) },
  { key: "avgValence", label: "Avg valence", fmt: (s) => s.avgValence.toFixed(2), max: (a) => Math.max(...a.map((s) => s.avgValence), 0.2) },
  { key: "avgDance", label: "Danceability", fmt: (s) => s.avgDance.toFixed(2), max: (a) => Math.max(...a.map((s) => s.avgDance), 0.2) },
  { key: "avgTempo", label: "Avg tempo", fmt: (s) => s.avgTempo.toFixed(0) + " BPM", max: (a) => Math.max(...a.map((s) => s.avgTempo)) },
  { key: "avgAcoustic", label: "Acousticness", fmt: (s) => s.avgAcoustic.toFixed(2), max: (a) => Math.max(...a.map((s) => s.avgAcoustic), 0.2) },
  { key: "avgSkip", label: "Skip rate", fmt: (s) => (s.avgSkip * 100).toFixed(0) + "%", max: (a) => Math.max(...a.map((s) => s.avgSkip), 0.1) },
  { key: "count", label: "Track count", fmt: (s) => String(s.count), max: (a) => Math.max(...a.map((s) => s.count)) },
];

type PillarProps = {
  stat: GenreStat;
  index: number;
  total: number;
  value: number;
  max: number;
  color: string;
  active: boolean;
  onHover: (s: GenreStat | null) => void;
  onSelect: (s: GenreStat) => void;
  t: number;
};

function Pillar({ stat, index, total, value, max, color, active, onHover, onSelect }: PillarProps) {
  const mesh = useRef<THREE.Mesh>(null);
  const label = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const angle = (index / total) * Math.PI * 2;
  const radius = 4.6;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const targetH = 0.6 + (value / (max || 1)) * 7.2;

  useFrame(({ clock }) => {
    const pulse = 1 + Math.sin(clock.elapsedTime * 2.2 + index) * 0.035;
    const goal = targetH * pulse;
    if (mesh.current) {
      const cur = mesh.current.scale.y;
      const next = cur + (goal - cur) * 0.08;
      mesh.current.scale.set(1, next, 1);
      mesh.current.position.y = next / 2;
    }
    if (glow.current) {
      glow.current.position.y = targetH + 0.18;
      glow.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3 + index) * 0.12);
    }
    if (label.current) label.current.rotation.y = -angle;
  });

  return (
    <group position={[x, 0, z]}>
      <mesh
        ref={mesh}
        castShadow
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(stat);
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(stat);
        }}
      >
        <boxGeometry args={[1.15, 1, 1.15]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={active ? 1.6 : 0.5}
          metalness={0.55}
          roughness={0.22}
          toneMapped={false}
        />
      </mesh>
      {/* cap glow */}
      <mesh ref={glow} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.94, 40]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.75, 0.95, 40]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
      <group ref={label} position={[0, 0.08, 0]}>
        <Html center distanceFactor={13} position={[0, 0.1, 0.75]} zIndexRange={[10, 0]}>
          <div
            className="pointer-events-none -translate-y-6 rounded-lg px-2 py-1 text-[9px] font-bold tracking-wide whitespace-nowrap"
            style={{
              background: active ? color : "rgba(6,8,16,.82)",
              color: active ? "#05060c" : "#cbd5e1",
              border: `1px solid ${color}66`,
              boxShadow: `0 0 18px ${color}55`,
            }}
          >
            {stat.genre}
          </div>
        </Html>
      </group>
    </group>
  );
}

export default function GenreField({
  stats, metric, onSelect, selected,
}: { stats: GenreStat[]; metric: Metric; onSelect: (s: GenreStat | null) => void; selected: string | null }) {
  const [hover, setHover] = useState<GenreStat | null>(null);
  const def = METRICS.find((m) => m.key === metric)!;
  const max = def.max(stats);
  return (
    <div className="relative h-[440px] w-full overflow-hidden rounded-3xl border border-white/10 sm:h-[520px]">
      <Canvas dpr={[1, 1.7]} shadows camera={{ position: [0, 9.5, 13], fov: 45 }}>
        <color attach="background" args={["#070912"]} />
        <fog attach="fog" args={["#070912", 16, 34]} />
        <ambientLight intensity={0.6} />
        <spotLight position={[10, 16, 8]} angle={0.55} penumbra={1} intensity={140} color="#ffffff" castShadow />
        <pointLight position={[-10, 6, -8]} intensity={45} color="#22d3ee" />
        <pointLight position={[8, -4, 8]} intensity={30} color="#f0338c" />
        {stats.map((s, i) => (
          <Pillar
            key={s.genre}
            stat={s}
            index={i}
            total={stats.length}
            value={s[metric] as number}
            max={max}
            color={s.color}
            active={hover?.genre === s.genre || selected === s.genre}
            onHover={setHover}
            onSelect={(sel) => onSelect(sel.genre === selected ? null : sel)}
            t={i}
          />
        ))}
        <Grid
          position={[0, -0.02, 0]}
          args={[34, 34]}
          cellSize={1.2}
          cellColor="#1b2540"
          cellThickness={0.7}
          sectionSize={6}
          sectionColor="#1ed760"
          sectionThickness={1.1}
          fadeDistance={34}
          fadeStrength={1.4}
          infiniteGrid
        />
        <EffectComposer>
          <Bloom intensity={0.7} luminanceThreshold={0.3} mipmapBlur radius={0.7} />
        </EffectComposer>
        <OrbitControls autoRotate autoRotateSpeed={0.4} maxPolarAngle={Math.PI / 2.15} minDistance={9} maxDistance={26} enablePan={false} />
      </Canvas>

      <div className="pointer-events-none absolute top-4 left-4 rounded-xl border border-white/10 bg-black/55 px-3 py-2 backdrop-blur">
        <div className="text-[10px] tracking-[0.2em] text-slate-400 uppercase">Rendering</div>
        <div className="text-sm font-bold text-white">{def.label}</div>
        {hover ? (
          <div className="mt-1 text-xs" style={{ color: hover.color }}>
            {hover.genre} · <span className="text-white">{def.fmt(hover)}</span>
          </div>
        ) : (
          <div className="mt-1 text-[11px] text-slate-500">drag to orbit · click a pillar</div>
        )}
      </div>
    </div>
  );
}
