import React, { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float, Environment, ContactShadows, Stars, useTexture, Text, Points, PointMaterial
} from "@react-three/drei";
import * as THREE from "three";

/* ---------- materials ---------- */
function Glass({ color="#ffffff", transmission=0.3, thickness=0.7, rough=0.15, metal=0.2 }) {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({
    color, roughness: rough, metalness: metal, transmission, thickness, clearcoat: 1, clearcoatRoughness: 0.08
  }), [color, transmission, thickness, rough, metal]);
  return <primitive object={mat} attach="material" />;
}
function Gold({ color="#b88a2f" }) {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({
    color, metalness: 1, roughness: 0.25, reflectivity: 1, clearcoat: 0.7
  }), [color]);
  return <primitive object={mat} attach="material" />;
}

/* ---------- brand disc + ring ---------- */
function RedDiscWithLogo() {
  const map = useTexture("/aurak-logo.png");
  return (
    <Float floatIntensity={1.2} rotationIntensity={0.4} speed={0.9}>
      <group position={[0.1, 0.2, 0]}>
        <mesh>
          <cylinderGeometry args={[1.2, 1.2, 0.12, 80]} />
          <Glass color="#b91c1c" transmission={0.15} thickness={0.6} rough={0.2} />
        </mesh>
        <mesh rotation={[0, 0, 0]} position={[0, 0.065, 0]}>
          <cylinderGeometry args={[1.21, 1.21, 0.001, 80]} />
          <meshBasicMaterial map={map} transparent={true} />
        </mesh>
        <mesh scale={[1.28, 1, 1.28]} position={[0, 0.061, 0]}>
          <torusGeometry args={[1.22, 0.03, 16, 100]} />
          <Gold />
        </mesh>

        {/* Arabic/English curved text ring */}
        <Text
          position={[0, 0.11, 0.01]}
          fontSize={0.16}
          color="#b88a2f"
          maxWidth={Math.PI * 2 * 1.35}
          anchorX="center"
          anchorY="middle"
          curveRadius={1.35}
          letterSpacing={0.02}
        >
          الجامعة الأمريكية في رأس الخيمة • AMERICAN UNIVERSITY OF RAS AL KHAIMAH •
        </Text>
      </group>
    </Float>
  );
}

/* ---------- palm path particles ---------- */
// quick palm silhouette using trunk + 5 fronds (polar curves)
function palmPoint(t, arm) {
  // trunk: center spiral
  if (arm === -1) {
    const r = 0.05 + 0.35 * t;
    const a = 8 * t * Math.PI;
    return new THREE.Vector3(r * Math.cos(a), -0.8 + 1.8 * t, r * Math.sin(a));
  }
  // fronds: arcs starting from top
  const base = new THREE.Vector3(0, 0.9, 0);
  const angle = (arm / 5) * Math.PI * 2;
  const span = 0.9;
  const r = span * t * (0.8 + 0.2 * Math.sin(5 * t));
  const y = 0.9 + 0.35 * Math.sin(Math.PI * t) - 0.15 * t;
  return new THREE.Vector3(
    r * Math.cos(angle) * (1 - 0.15 * t),
    y,
    r * Math.sin(angle) * (1 - 0.15 * t)
  ).add(base);
}

function PalmParticles() {
  const ref = useRef();
  const COUNT = 1200;
  const positions = React.useMemo(() => {
    const arr = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const arm = i % 6 - 1;           // -1 trunk, 0..4 fronds
      const t = (i % 200) / 200;       // 0..1 along curve
      const p = palmPoint(t, arm);
      // spread out a tiny bit
      p.x += (Math.random() - 0.5) * 0.06;
      p.y += (Math.random() - 0.5) * 0.06;
      p.z += (Math.random() - 0.5) * 0.06;
      arr.set([p.x, p.y, p.z], i * 3);
    }
    return arr;
  }, []);

  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.12; // slow swirl
  });

  return (
    <group position={[0.1, 0.2, 0]}>
      <Points positions={positions} stride={3} ref={ref}>
        <PointMaterial
          transparent
          color="#b88a2f"
          size={0.02}
          sizeAttenuation
          depthWrite={false}
          opacity={0.9}
        />
      </Points>
    </group>
  );
}

// --- Spinning AURAK logo badge ---
function RotatingLogoBadge({ position = [0.6, 0.25, 0.2], scale = 0.45, speed = [0.6, 0.4, 0.7] }) {
  const ref = React.useRef();
  const tex = useTexture("/aurak-logo.png"); // put the PNG in /public as /public/aurak-logo.png

  // rotate on all axes with a pleasant speed
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.rotation.x += dt * speed[0];
    ref.current.rotation.y += dt * speed[1];
    ref.current.rotation.z += dt * speed[2];
  });

  return (
    <group ref={ref} position={position} scale={scale}>
      {/* gold rim */}
      <mesh>
        <torusGeometry args={[1.02, 0.08, 16, 100]} />
        <meshPhysicalMaterial color="#b88a2f" metalness={1} roughness={0.25} />
      </mesh>

      {/* thin white disc for body */}
      <mesh>
        <cylinderGeometry args={[1.0, 1.0, 0.06, 80]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.25} metalness={0.05} clearcoat={0.6} />
      </mesh>

      {/* logo decal on top */}
      <mesh position={[0, 0.035, 0]}>
        <cylinderGeometry args={[1.005, 1.005, 0.001, 80]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
}

/* ---------- floating pieces ---------- */
function GoldRing(props) {
  return (
    <Float floatIntensity={1.2} rotationIntensity={0.5} speed={1.4}>
      <mesh {...props} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.1, 0.07, 16, 100]} />
        <Gold />
      </mesh>
    </Float>
  );
}
function GlassKnot(props) {
  return (
    <Float floatIntensity={1.8} rotationIntensity={0.6} speed={1.1}>
      <mesh {...props}>
        <torusKnotGeometry args={[0.6, 0.22, 220, 18]} />
        <Glass color="#ffffff" transmission={0.45} thickness={0.8} />
      </mesh>
    </Float>
  );
}

/* ---------- exported hero ---------- */
export default function Hero3D({ children }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border bg-gradient-to-b from-aurak-red/5 via-white to-white dark:from-slate-800 dark:via-slate-900 dark:to-slate-900 shadow-soft">
      <div className="absolute inset-0 -z-0">
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.4, 5], fov: 42 }}>
          <color attach="background" args={["transparent"]} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[3, 5, 2]} intensity={1.3} color="#fff6e5" />
          <directionalLight position={[-4, 2, -2]} intensity={0.7} color="#b88a2f" />

          <Suspense fallback={null}>
            <Stars radius={60} depth={40} count={3000} factor={4} fade />
            <PalmParticles />
            <RotatingLogoBadge position={[0.001, 0.25, 0.2]} scale={1.50} />
{/*             <GoldRing position={[-1.8, -0.4, -0.4]} /> */}
{/*             <GlassKnot position={[1.8, 0.0, 0.3]} /> */}
            <ContactShadows position={[0, -1.25, 0]} opacity={0.25} scale={10} blur={2.5} far={4} />
            <Environment preset="city" />
          </Suspense>
        </Canvas>
      </div>

      <div className="relative z-10 px-6 md:px-10 py-12 md:py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="max-w-sm md:max-w-md">
          <div className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-full border bg-white/70 dark:bg-slate-700/80 backdrop-blur text-slate-900 dark:text-slate-100">
            <span className="h-2 w-2 rounded-full bg-aurak-gold" /> AURAK Tutoring
          </div>
          <h1 className="mt-3 text-xl md:text-3xl font-semibold tracking-tight leading-tight text-slate-900 dark:text-slate-900">
            Learn with the best at <span className="text-aurak-red">AURAK</span>
          </h1>
          <p className="mt-2 text-sm md:text-base text-slate-600 dark:text-slate-300 max-w-md">
            Real-time availability, verified tutors, and a delightful<br />booking experience.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <a href="/tutors" className="px-4 py-2 rounded-xl bg-aurak-red text-white">Find a Tutor</a>
            <a href="/catalog" className="px-4 py-2 rounded-xl border text-aurak-red border-aurak-red/30 bg-white/70 dark:bg-white/10 backdrop-blur hover:bg-white dark:hover:bg-white/20">Explore Subjects</a>
          </div>
        </div>
        <div className="shrink-0 w-full md:w-80 md:ml-auto">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 backdrop-blur p-4 shadow-soft">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
