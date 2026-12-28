import { useAnimations, useGLTF } from "@react-three/drei";
import { createPortal, useFrame } from "@react-three/fiber";
import { LoopOnce, LoopRepeat, type AnimationAction, type Group, type Material, type Mesh, type Object3D } from "three";
import { useCallback, useEffect, useMemo, useRef } from "react";

const MODEL_URL = "/models/cozy-villager-baker.glb";

/** Character glTF skinné avec ses animations complètes, pas de membres assemblés. */
export function Baker({
  standX,
  scale = 1,
  flying,
  reduced = false,
}: {
  standX: number;
  scale?: number;
  flying: boolean;
  reduced?: boolean;
}) {
  const root = useRef<Group>(null);
  const elapsed = useRef(0);
  const fallElapsed = useRef(-1);
  const phase = useRef("walk");
  const current = useRef<AnimationAction | null>(null);
  const { scene, animations } = useGLTF(MODEL_URL);
  const { actions } = useAnimations(animations, root);
  const hand = useMemo(() => scene.getObjectByName("hand.L") ?? null, [scene]);

  useEffect(() => {
    const replaced: Array<{ mesh: Mesh; original: Material | Material[] }> = [];
    scene.traverse((object: Object3D) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (!materials.some((material) => material.name.startsWith("handL_"))) return;
      replaced.push({ mesh, original: mesh.material });
      const edited = materials.map((material) => {
        if (!material.name.startsWith("handL_")) return material;
        const copy = material.clone();
        copy.visible = false;
        return copy;
      });
      mesh.material = Array.isArray(mesh.material) ? edited : edited[0];
    });
    return () => {
      for (const item of replaced) item.mesh.material = item.original;
    };
  }, [scene]);

  const play = useCallback((name: string, once = false) => {
    const next = actions[name];
    if (!next || current.current === next) return;
    current.current?.fadeOut(0.28);
    next.reset();
    next.enabled = true;
    next.setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.fadeIn(0.28).play();
    current.current = next;
  }, [actions]);

  useEffect(() => {
    elapsed.current = 0;
    fallElapsed.current = -1;
    phase.current = "walk";
    play(reduced ? "idle" : "walk");
    return () => {
      current.current?.stop();
      current.current = null;
    };
  }, [play, reduced]);

  useEffect(() => {
    if (flying) {
      fallElapsed.current = 0;
      phase.current = "react";
      play("idle");
    } else if (fallElapsed.current >= 0) {
      fallElapsed.current = -1;
      phase.current = "settled";
      play("idle");
    }
  }, [flying, play]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.04);
    elapsed.current += dt;
    const t = elapsed.current;
    const object = root.current;
    if (!object) return;

    if (!reduced && fallElapsed.current < 0) {
      if (t < 1.9) {
        const progress = Math.max(0, Math.min(1, t / 1.9));
        const eased = progress * progress * (3 - 2 * progress);
        object.position.x = standX - 4.8 + 4.25 * eased;
      } else if (t < 2.18) {
        object.position.x = standX - 0.55 + Math.sin(((t - 1.9) / 0.28) * Math.PI) * 0.12;
      } else {
        object.position.x = standX - 0.55;
      }

      const cardLook = Math.max(0, Math.min(1, (t - 2.12) / 0.42));
      const greeting = Math.max(0, Math.min(1, (t - 2.68) / 0.32));
      object.rotation.y = cardLook * 0.14 - greeting * 0.1;

      if (phase.current === "walk" && t >= 1.78) {
        phase.current = "idle-before-gesture";
        play("idle");
      } else if (phase.current === "idle-before-gesture" && t >= 2.62) {
        phase.current = "wave";
        play("wave", true);
      } else if (phase.current === "wave" && t >= 3.72) {
        phase.current = "settled";
        play("idle");
      }
    }

    const fall = fallElapsed.current;
    if (fall >= 0) {
      fallElapsed.current += dt;
      if (fall >= 0.2 && phase.current === "react") {
        phase.current = "jump";
        play("jump", true);
      }
      const tip = Math.max(0, Math.min(1, (fall - 0.62) / 0.62));
      const eased = tip * tip * (3 - 2 * tip);
      object.rotation.z = -0.03 - eased * 1.35;
      object.rotation.y = 0.12 + Math.min(0.18, fall * 0.12);
      object.position.y = -eased * 0.58;
      object.position.x = standX - 0.55 + eased * 0.26;
    } else if (phase.current !== "walk") {
      object.rotation.z += (0 - object.rotation.z) * Math.min(1, dt * 7);
      object.rotation.y += (0 - object.rotation.y) * Math.min(1, dt * 5);
      object.position.y += (0 - object.position.y) * Math.min(1, dt * 7);
      object.position.x += (standX - 0.55 - object.position.x) * Math.min(1, dt * 7);
    }
  });

  return (
    <group ref={root} scale={scale}>
      <primitive object={scene} dispose={null} />
      {hand && createPortal(<BaguetteProp />, hand)}
    </group>
  );
}

function BaguetteProp() {
  return (
    <group position={[0, -0.015, 0.075]} rotation={[0.08, 0, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <capsuleGeometry args={[0.034, 0.39, 5, 12]} />
        <meshStandardMaterial color="#c77b39" roughness={0.82} />
      </mesh>
      {[-0.14, -0.045, 0.05, 0.145].map((x) => (
        <mesh key={x} position={[x, 0, 0.031]} rotation={[0, 0, -0.62]}>
          <capsuleGeometry args={[0.004, 0.055, 2, 6]} />
          <meshStandardMaterial color="#8b4d26" roughness={0.92} />
        </mesh>
      ))}
    </group>
  );
}

useGLTF.preload(MODEL_URL);
