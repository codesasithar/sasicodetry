import { useEffect, useRef, type RefObject } from "react";
import type * as THREE from "three";
import bodyTextureUrl from "@/assets/sasibot-3d-body.png";
import mascotTextureUrl from "@/assets/sasibot-3d-mascot.png";
import { clamp, smoothstep, type DetailedHeadRig, type ThreeRuntime } from "./sasibot/landmarks";

interface Sasibot3DProps {
  buttonRef: RefObject<HTMLButtonElement>;
  onReady: (ready: boolean) => void;
}

const Sasibot3D = ({ buttonRef, onReady }: Sasibot3DProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let disposed = false;
    let animationFrame = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let threeRuntime: ThreeRuntime | null = null;
    let rig: DetailedHeadRig | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let removeResizeListener: (() => void) | undefined;
    let resumeAnimation: (() => void) | undefined;
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    let idleHandle: number | undefined;
    let fallbackTimer: number | undefined;
    const button = buttonRef.current;
    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let lastPointerMoveAt = 0;
    let hovering = false;

    const updatePoint = (clientX: number, clientY: number) => {
      pointerX = clientX;
      pointerY = clientY;
      lastPointerMoveAt = performance.now();
    };
    const updatePointer = (event: PointerEvent | MouseEvent) => {
      updatePoint(event.clientX, event.clientY);
    };
    const updateTouch = (event: TouchEvent) => {
      const touch = event.touches[0] ?? event.changedTouches[0];
      if (!touch) return;
      updatePoint(touch.clientX, touch.clientY);
    };
    const onEnter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      hovering = true;
      updatePointer(event);
    };
    const onLeave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") hovering = false;
    };

    window.addEventListener("pointermove", updatePointer, { passive: true });
    window.addEventListener("pointerdown", updatePointer, { passive: true });
    window.addEventListener("mousemove", updatePointer, { passive: true });
    window.addEventListener("touchstart", updateTouch, { passive: true });
    window.addEventListener("touchmove", updateTouch, { passive: true });
    window.addEventListener("touchend", updateTouch, { passive: true });
    button?.addEventListener("pointerenter", onEnter);
    button?.addEventListener("pointerleave", onLeave);

    const removeInputListeners = () => {
      window.removeEventListener("pointermove", updatePointer);
      window.removeEventListener("pointerdown", updatePointer);
      window.removeEventListener("mousemove", updatePointer);
      window.removeEventListener("touchstart", updateTouch);
      window.removeEventListener("touchmove", updateTouch);
      window.removeEventListener("touchend", updateTouch);
      button?.removeEventListener("pointerenter", onEnter);
      button?.removeEventListener("pointerleave", onLeave);
    };

    const initialize = async () => {
      try {
        const [THREE, { createSasibotScene }] = await Promise.all([
          import("three"),
          import("./sasibot/createSasibotRig"),
        ]);
        if (disposed || !canvasRef.current || !button) return;
        threeRuntime = THREE;

        const canvas = canvasRef.current;
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        });
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;

        scene = new THREE.Scene();

        const camera = new THREE.PerspectiveCamera(26, 9 / 16, 0.1, 40);
        camera.position.set(0, 0.04, 8.95);
        camera.lookAt(0, 0.04, 0);

        const builtRig = await createSasibotScene(
          THREE,
          renderer,
          scene,
          bodyTextureUrl,
          mascotTextureUrl,
        );
        if (disposed || !canvasRef.current) {
          builtRig.textures.forEach((t) => t.dispose());
          builtRig.disposeExtra();
          return;
        }
        rig = builtRig;

        const resize = () => {
          if (!renderer || !canvasRef.current) return;
          const { width, height } = canvasRef.current.getBoundingClientRect();
          if (width <= 0 || height <= 0) return;
          const maxPixelRatio = window.matchMedia("(pointer: coarse), (max-width: 767px)").matches ? 1.5 : 2;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        };

        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);
        window.addEventListener("resize", resize);
        removeResizeListener = () => window.removeEventListener("resize", resize);
        resize();

        const clock = new THREE.Clock();
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let elapsed = 0;
        let nextBlink = 3.1;
        let doubleBlinkPending = false;
        let nextSaccadeAt = 1.6;
        let saccadeYaw = 0;
        let saccadePitch = 0;
        let smileWeight = 0;
        let browWeight = 0;

        const animate = () => {
          if (!renderer || !scene || !rig || disposed || document.hidden) {
            animationFrame = 0;
            return;
          }
          animationFrame = window.requestAnimationFrame(animate);
          const delta = Math.min(clock.getDelta(), 0.05);
          elapsed += delta;

          const bounds = button.getBoundingClientRect();
          const centerX = bounds.left + bounds.width / 2;
          const eyeLineY = bounds.top + bounds.height * 0.28;
          const horizontalDepth = Math.max(bounds.width * 2.1, window.innerWidth * 0.085);
          const verticalDepth = Math.max(bounds.height * 0.9, window.innerHeight * 0.085);

          // Blend curious idle look-around when idle; lock crisply onto pointer on move.
          const idleSeconds = lastPointerMoveAt ? (performance.now() - lastPointerMoveAt) / 1000 : 10;
          const idleWeight = reducedMotion ? 0 : smoothstep(3.5, 5.5, idleSeconds);

          const cursorYaw = clamp(Math.atan2(pointerX - centerX, horizontalDepth), -0.66, 0.66);
          const cursorPitch = clamp(Math.atan2(pointerY - eyeLineY, verticalDepth), -0.4, 0.4);
          const idleYaw = Math.sin(elapsed * 0.78) * 0.28 + Math.sin(elapsed * 0.31) * 0.08;
          const idlePitch = Math.sin(elapsed * 1.12) * 0.075;
          const breathNod = reducedMotion ? 0 : Math.sin(elapsed * 2.1) * 0.011;

          // Subtle lifelike autonomous eye micro-saccades during idle
          if (!reducedMotion && elapsed >= nextSaccadeAt) {
            saccadeYaw = (Math.random() - 0.5) * 0.07;
            saccadePitch = (Math.random() - 0.5) * 0.04;
            nextSaccadeAt = elapsed + 1.4 + Math.random() * 1.8;
          }

          const lookYaw = cursorYaw * (1 - idleWeight) + idleYaw * idleWeight;
          const lookPitch = cursorPitch * (1 - idleWeight) + idlePitch * idleWeight;
          const headRoll = -lookYaw * 0.11;

          const headSmooth = reducedMotion ? 1 : 1 - Math.exp(-8.5 * delta);
          const eyeSmooth = reducedMotion ? 1 : 1 - Math.exp(-18 * delta);
          const exprSmooth = reducedMotion ? 1 : 1 - Math.exp(-7 * delta);

          // ONLY the 3D head rotates; the waving Pixar plaid-shirt body stays stationary!
          rig.headPivot.rotation.y += (lookYaw * 0.76 - rig.headPivot.rotation.y) * headSmooth;
          rig.headPivot.rotation.x +=
            (lookPitch * 0.72 + breathNod - rig.headPivot.rotation.x) * headSmooth;
          rig.headPivot.rotation.z += (headRoll - rig.headPivot.rotation.z) * headSmooth;

          // Fast, lively 3D eyeball darting ahead of the head turn + idle micro-saccades
          const targetEyeYaw = clamp(lookYaw * 0.36 + saccadeYaw * idleWeight, -0.28, 0.28);
          const targetEyePitch = clamp(lookPitch * 0.32 + saccadePitch * idleWeight, -0.2, 0.2);
          for (const eyeball of rig.eyeballs) {
            eyeball.rotation.y += (targetEyeYaw - eyeball.rotation.y) * eyeSmooth;
            eyeball.rotation.x += (targetEyePitch - eyeball.rotation.x) * eyeSmooth;
          }

          // Smooth Duchenne hover smile & expressive brow-ridge lift morph targets
          const targetSmile = hovering
            ? 1
            : 0.08 + idleWeight * 0.06 * (0.5 + 0.5 * Math.sin(elapsed * 0.6));
          const targetBrow = clamp((hovering ? 0.85 : 0) + Math.max(0, -lookPitch) * 1.15, 0, 1);
          smileWeight += (targetSmile - smileWeight) * exprSmooth;
          browWeight += (targetBrow - browWeight) * exprSmooth;

          // Coordinated natural blink + occasional crisp double-blink
          let blink = 0;
          if (!reducedMotion) {
            const blinkTime = elapsed - nextBlink;
            if (blinkTime >= 0 && blinkTime <= 0.155) {
              blink = Math.sin((blinkTime / 0.155) * Math.PI);
            } else if (blinkTime > 0.155) {
              if (doubleBlinkPending) {
                doubleBlinkPending = false;
                nextBlink = elapsed + 0.12;
              } else {
                doubleBlinkPending = Math.random() < 0.22;
                nextBlink = elapsed + 2.8 + Math.random() * 2.8;
              }
            }
          }

          // Drive real 3D mesh morph targets: [0]=Duchenne smile, [1]=brow lift, [2]=orbital blink squeeze
          const influences = rig.headMesh.morphTargetInfluences;
          if (influences) {
            influences[0] = smileWeight;
            influences[1] = browWeight;
            influences[2] = blink * 0.85;
          }

          // Upper lid tracks vertical gaze smoothly; lower lid lifts gently during Duchenne hover smile!
          const gazeLidOffset = targetEyePitch * 0.38;
          for (const lid of rig.upperLids) {
            lid.group.rotation.x = lid.restRotX + gazeLidOffset + blink * 0.79;
          }
          for (const lid of rig.lowerLids) {
            lid.group.rotation.x =
              lid.restRotX + gazeLidOffset * 0.24 - smileWeight * 0.085 - blink * 0.175;
          }

          // Synchronize 3D groomed eyebrows 1:1 with brow-ridge lift morph + subtle curious gaze tilt!
          const curiousAsym = clamp(lookYaw * 0.16, -0.09, 0.09) * (0.4 + 0.6 * idleWeight);
          for (const brow of rig.eyebrows) {
            const sideLift = browWeight + Math.max(0, brow.side * curiousAsym);
            brow.group.position.y = brow.restY + sideLift * 0.02 - blink * 0.004;
            brow.group.position.z = brow.restZ + sideLift * 0.004;
            brow.group.rotation.z = brow.restRotZ + brow.side * (browWeight * 0.024 + curiousAsym * 0.24);
          }

          rig.root.scale.setScalar(
            rig.root.scale.x + ((hovering ? 1.045 : 1) - rig.root.scale.x) * headSmooth,
          );

          renderer.render(scene, camera);
        };

        resumeAnimation = () => {
          if (animationFrame || document.hidden) return;
          animationFrame = window.requestAnimationFrame(animate);
        };
        renderer.render(scene, camera);
        onReady(true);
        resumeAnimation();
      } catch {
        // Keep the transparent 3D caricature fallback visible if WebGL is unavailable.
      }
    };

    const cancelPendingInitialization = () => {
      if (idleHandle !== undefined) idleWindow.cancelIdleCallback?.(idleHandle);
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
      idleHandle = undefined;
      fallbackTimer = undefined;
    };

    const scheduleInitialization = () => {
      cancelPendingInitialization();
      if (renderer && scene) {
        onReady(true);
        resumeAnimation?.();
        return;
      }
      if (idleWindow.requestIdleCallback) {
        idleHandle = idleWindow.requestIdleCallback(
          () => {
            idleHandle = undefined;
            void initialize();
          },
          { timeout: 2000 },
        );
      } else {
        fallbackTimer = window.setTimeout(() => {
          fallbackTimer = undefined;
          void initialize();
        }, 800);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      } else {
        resumeAnimation?.();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    scheduleInitialization();

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cancelPendingInitialization();
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
      removeResizeListener?.();
      removeInputListeners();
      if (rig) {
        rig.textures.forEach((texture) => texture.dispose());
        rig.disposeExtra();
      }
      if (scene && threeRuntime) {
        const geometries = new Set<THREE.BufferGeometry>();
        const materials = new Set<THREE.Material>();
        scene.traverse((object) => {
          if (!(object instanceof threeRuntime!.Mesh)) return;
          geometries.add(object.geometry);
          const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
          objectMaterials.forEach((material) => materials.add(material));
        });
        geometries.forEach((geometry) => geometry.dispose());
        materials.forEach((material) => material.dispose());
      }
      renderer?.dispose();
    };
  }, [buttonRef, onReady]);

  return <canvas ref={canvasRef} className="scroll-robot-canvas" aria-hidden="true" />;
};

export default Sasibot3D;
