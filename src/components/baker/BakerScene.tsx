/**
 * src/components/baker/BakerScene.tsx
 * ─────────────────────────────────────────────────────────────
 * Scène Three.js dédiée au boulanger 3D procédural.
 *
 * Props :
 *  flying   – true quand la carte commence à s'envoler (déclenche sa chute)
 *  compact  – cadrage mobile (hauteur réduite, caméra rapprochée)
 *
 * Garanties :
 *  • Aucune dépendance CDN — tout est bundlé.
 *  • dpr plafonné à 1.5 sur mobile pour la fluidité.
 *  • L'avion est position:absolute dans le conteneur (pas fixed)
 *    → il ne déborde jamais hors de son panneau.
 *  • prefers-reduced-motion respecté.
 */

import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Baker } from "./Baker";

interface Props {
  flying: boolean;
  compact?: boolean;
}

export function BakerScene({ flying, compact = false }: Props) {
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const cam = compact
    ? { position: [-0.1, 1.3, 7.8] as [number, number, number], fov: 32 }
    : { position: [-0.2, 1.55, 13.2] as [number, number, number], fov: 27 };

  const lookAt: [number, number, number] = compact ? [-0.1, 1.1, 0] : [-0.2, 1.05, 0];

  return (
    <div
      aria-hidden="true"
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: compact ? 200 : 280,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      <Canvas
        style={{ width: "100%", height: "100%", background: "transparent" }}
        camera={cam}
        shadows="soft"
        dpr={[1, compact ? 1.5 : 1.75]}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ camera }) => camera.lookAt(...lookAt)}
      >
        <ambientLight intensity={0.4} />
        <directionalLight
          position={[3.2, 6, 4.2]}
          intensity={1.2}
          color="#fff3e0"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-3, 3.4, -2.4]} intensity={0.48} color="#dfe7f2" />
        <pointLight position={[0.4, 0.3, 1.8]} intensity={0.32} color="#e8c49a" distance={7} />

        <Suspense fallback={null}>
          <Environment resolution={128} frames={1}>
            <Lightformer intensity={1.5} color="#fff6ea" position={[0, 4.5, 1]} scale={[8, 8, 1]} />
            <Lightformer intensity={0.65} color="#e9d7c0" position={[-4, 1.2, 1]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
            <Lightformer intensity={0.45} color="#cdd8e6" position={[4, 1.6, -1]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} />
          </Environment>

          <Baker
            standX={compact ? 0.05 : 0.18}
            scale={compact ? 0.96 : 1.06}
            flying={flying}
            reduced={reducedMotion}
          />
        </Suspense>

        <ContactShadows
          position={[0, 0.001, 0]}
          scale={compact ? 4 : 6}
          blur={2.2}
          opacity={0.42}
          far={2.2}
          resolution={256}
          color="#5a4632"
        />

        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[28, 28]} />
          <shadowMaterial opacity={0.14} color="#4a3728" />
        </mesh>
      </Canvas>

    </div>
  );
}
