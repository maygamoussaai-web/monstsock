import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { LoopOnce, LoopRepeat, type AnimationAction, type Group } from "three";
import { useCallback, useEffect, useRef } from "react";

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
        object.position.x = standX - 4.8 + 4.25 * Math.min(1, t / 1.9);
      } else if (t < 2.18) {
        object.position.x = standX - 0.55 + Math.sin(((t - 1.9) / 0.28) * Math.PI) * 0.12;
      } else {
        object.position.x = standX - 0.55;
      }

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
      object.position.y = -eased * 0.58;
      object.position.x = standX - 0.55 + eased * 0.26;
    } else if (phase.current !== "walk") {
      object.rotation.z += (0 - object.rotation.z) * Math.min(1, dt * 7);
      object.position.y += (0 - object.position.y) * Math.min(1, dt * 7);
      object.position.x += (standX - 0.55 - object.position.x) * Math.min(1, dt * 7);
    }
  });

  return (
    <group ref={root} scale={scale}>
      <primitive object={scene} dispose={null} />
    </group>
  );
}

useGLTF.preload(MODEL_URL);
