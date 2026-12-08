import { Canvas, useFrame, type ThreeElements } from "@react-three/fiber";
import { Float, OrbitControls, Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { useMemo, useRef, useState, Suspense } from "react";
import * as THREE from "three";

/* ---------------------------------------------------------------- vinyl ---- */
function Vinyl({
  scale = 1,
  position = [0, 0, 0] as [number, number, number],
  color = "#1ed760",
  speed = 1,
  bass = 0,
}: {
  scale?: number;
  position?: [number, number, number];
  color?: string;
  speed?: number;
  bass?: number;
}) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (g.current) {
      g.current.rotation.y += d * (speed + bass * 1.4);
    }
  });
  const grooves = useMemo(() => new Array(10).fill(0).map((_, i) => 0.44 + i * 0.12), []);
  return (
    <group ref={g} position={position} scale={scale + bass * 0.08}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[1.65, 1.65, 0.055, 72]} />
        <meshStandardMaterial color="#090a12" roughness={0.28} metalness={0.88} />
      </mesh>
      {grooves.map((r, i) => (
        <mesh key={i} position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r, r + 0.042, 72]} />
          <meshBasicMaterial
            color={i % 3 === 0 ? "#22d3ee" : color}
            transparent
            opacity={0.16 + i * 0.015 + bass * 0.25}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {/* label */}
      <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.47, 48]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6 + bass * 1.2} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.038, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.14, 0.42, 48]} />
        <meshBasicMaterial color="#05060c" side={THREE.DoubleSide} />
      </mesh>
      {/* sheen */}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.65, 72, 0, Math.PI / 3]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.08} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------- cyber orbital rings -- */
function CyberRings({ bass = 0, treble = 0, overdrive = false }: { bass?: number; treble?: number; overdrive?: boolean }) {
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const cage = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, d) => {
    const mult = overdrive ? 1.8 : 1;
    if (r1.current) {
      r1.current.rotation.z += d * 0.28 * mult;
      r1.current.rotation.x = Math.PI / 2.6 + Math.sin(clock.elapsedTime * 0.6) * 0.14;
      r1.current.scale.setScalar(1 + bass * 0.16);
    }
    if (r2.current) {
      r2.current.rotation.z -= d * 0.36 * mult;
      r2.current.rotation.y = Math.cos(clock.elapsedTime * 0.5) * 0.25;
      r2.current.scale.setScalar(1 + treble * 0.14);
    }
    if (cage.current) {
      cage.current.rotation.y += d * 0.15 * mult;
      cage.current.rotation.x -= d * 0.09 * mult;
      cage.current.scale.setScalar(1 + bass * 0.12);
    }
  });

  return (
    <group position={[0, 0.3, 0]}>
      <mesh ref={r1}>
        <torusGeometry args={[2.55, 0.022, 16, 96]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.9 + bass * 1.4} toneMapped={false} />
      </mesh>
      <mesh ref={r2} rotation={[0.5, 0.4, 0]}>
        <torusGeometry args={[2.95, 0.018, 16, 96]} />
        <meshStandardMaterial color="#f0338c" emissive="#f0338c" emissiveIntensity={0.8 + treble * 1.5} toneMapped={false} />
      </mesh>
      <mesh ref={cage}>
        <icosahedronGeometry args={[3.45, 1]} />
        <meshBasicMaterial color="#1ed760" wireframe transparent opacity={overdrive ? 0.16 + bass * 0.22 : 0.07 + bass * 0.14} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------- orbiting discs ---- */
function OrbitDiscs({
  onPickDisc,
  overdrive = false,
}: {
  onPickDisc?: (idx: number) => void;
  overdrive?: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const discs = useMemo(
    () =>
      new Array(8).fill(0).map((_, i) => ({
        r: 3.55 + (i % 3) * 0.85,
        y: -1.4 + (i % 4) * 1.0,
        speed: (0.14 + (i % 3) * 0.05) * (overdrive ? 1.65 : 1),
        phase: (i / 8) * Math.PI * 2,
        color: ["#ff2a6d", "#00f5d4", "#1ed760", "#3b82f6", "#facc15", "#f0338c", "#a855f7", "#22d3ee"][i % 8],
        size: 0.36 + (i % 3) * 0.11,
      })),
    [overdrive],
  );
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.children.forEach((c, i) => {
      const d = discs[i];
      const t = clock.elapsedTime * d.speed + d.phase;
      c.position.set(Math.cos(t) * d.r, d.y + Math.sin(t * 1.7) * 0.36, Math.sin(t) * d.r);
      c.rotation.z = t * 0.6;
      const target = hovered === i ? 1.65 : 1;
      c.scale.lerp(new THREE.Vector3(target, target, target), 0.14);
    });
  });
  return (
    <group ref={group}>
      {discs.map((d, i) => (
        <mesh
          key={i}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(i);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setHovered(null);
            document.body.style.cursor = "auto";
          }}
          onClick={(e) => {
            e.stopPropagation();
            onPickDisc?.(i);
          }}
          castShadow
        >
          <cylinderGeometry args={[d.size, d.size, 0.065, 40]} />
          <meshStandardMaterial
            color={d.color}
            emissive={d.color}
            emissiveIntensity={hovered === i ? 1.8 : 0.75}
            roughness={0.22}
            metalness={0.65}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/* --------------------------------------------------------- equaliser ------ */
function EqualiserRing({ levels, overdrive = false }: { levels: number[]; overdrive?: boolean }) {
  const bars = 52;
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.y += overdrive ? 0.0055 : 0.0024;
    group.current.children.forEach((c, i) => {
      const m = c as THREE.Mesh;
      const a = clock.elapsedTime * (overdrive ? 2.4 : 1.6) + i * 0.26;
      const live = levels[i % Math.max(1, levels.length)] ?? 0;
      const h = 0.35 + Math.abs(Math.sin(a)) * (overdrive ? 2.0 : 1.5) * (0.45 + live * 1.55);
      m.scale.y = THREE.MathUtils.lerp(m.scale.y, h, 0.28);
      m.position.y = m.scale.y / 2;
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = (overdrive ? 0.8 : 0.45) + live * 2.1;
    });
  });
  const colors = ["#1ed760", "#22d3ee", "#f0338c", "#00f5d4"];
  return (
    <group ref={group} position={[0, -2.6, 0]}>
      {new Array(bars).fill(0).map((_, i) => {
        const a = (i / bars) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 3.25, 0.5, Math.sin(a) * 3.25]}>
            <boxGeometry args={[0.13, 1, 0.13]} />
            <meshStandardMaterial color={colors[i % 4]} emissive={colors[i % 4]} emissiveIntensity={0.65} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
}

/* --------------------------------------------------------- particle dust -- */
function Dust({ overdrive = false }: { overdrive?: boolean }) {
  const pts = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const n = 850;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 4 + Math.random() * 9.5;
      const t = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(t) * r;
      pos[i * 3 + 1] = Math.random() * 14 - 6;
      pos[i * 3 + 2] = Math.sin(t) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useFrame((_, d) => {
    if (pts.current) {
      pts.current.rotation.y += d * (overdrive ? 0.11 : 0.04);
      pts.current.rotation.x += d * (overdrive ? 0.025 : 0.008);
    }
  });
  return (
    <points ref={pts} geometry={geo}>
      <pointsMaterial
        size={overdrive ? 0.075 : 0.055}
        color={overdrive ? "#22d3ee" : "#9ff5c8"}
        transparent
        opacity={0.78}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

function Rig() {
  useFrame(({ camera, pointer }) => {
    camera.position.x += (pointer.x * 1.65 - camera.position.x) * 0.035;
    camera.position.y += (2.4 + pointer.y * 0.9 - camera.position.y) * 0.035;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function HeroScene({
  levels = [] as number[],
  accentColor = "#1ed760",
  overdrive = false,
  onPickDisc,
}: {
  levels?: number[];
  accentColor?: string;
  overdrive?: boolean;
  onPickDisc?: (idx: number) => void;
}) {
  const bass = levels.length ? (levels[0] + levels[1] + levels[2]) / 3 : 0;
  const treble = levels.length ? (levels[12] + levels[16] + levels[20]) / 3 : 0;

  return (
    <Canvas
      dpr={[1, 1.7]}
      camera={{ position: [0, 2.4, 8.4], fov: 46 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      shadows
    >
      <color attach="background" args={["#05060c"]} />
      <fog attach="fog" args={["#05060c", 9, 20]} />
      <ambientLight intensity={0.55} />
      <spotLight position={[6, 9, 5]} angle={0.5} penumbra={1} intensity={95} color={accentColor} castShadow />
      <spotLight position={[-7, 6, -4]} angle={0.6} penumbra={1} intensity={75} color="#f0338c" />
      <pointLight position={[0, -3, 4]} intensity={32} color="#22d3ee" />
      <Suspense fallback={null}>
        <Float speed={1.5} rotationIntensity={0.28} floatIntensity={0.75}>
          <group position={[0, 0.4, 0]} rotation={[0.16, 0, 0]}>
            <Vinyl speed={overdrive ? 1.45 : 0.85} scale={1.15} color={accentColor} bass={bass} />
          </group>
        </Float>
        <CyberRings bass={bass} treble={treble} overdrive={overdrive} />
        <OrbitDiscs onPickDisc={onPickDisc} overdrive={overdrive} />
        <EqualiserRing levels={levels} overdrive={overdrive} />
        <Dust overdrive={overdrive} />
        <Sparkles
          count={overdrive ? 120 : 75}
          scale={[12, 8, 12]}
          size={overdrive ? 3.2 : 2.5}
          speed={overdrive ? 0.9 : 0.4}
          color="#22d3ee"
          opacity={0.65}
        />
        <Rig />
        <EffectComposer>
          <Bloom
            intensity={overdrive ? 1.25 : 0.9}
            luminanceThreshold={0.2}
            luminanceSmoothing={0.7}
            mipmapBlur
            radius={0.74}
          />
          <Vignette eskil={false} offset={0.28} darkness={0.85} />
        </EffectComposer>
      </Suspense>
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate
        autoRotateSpeed={overdrive ? 0.7 : 0.35}
        maxPolarAngle={Math.PI / 1.75}
        minPolarAngle={Math.PI / 4}
      />
    </Canvas>
  );
}

export type ThreeProps = ThreeElements;
