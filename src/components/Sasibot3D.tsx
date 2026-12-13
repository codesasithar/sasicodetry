import { useEffect, useRef, type RefObject } from "react";
import type * as THREE from "three";
import bodyTextureUrl from "@/assets/sasibot-3d-body.png";
import headTextureUrl from "@/assets/sasibot-3d-head.png";

type ThreeRuntime = typeof import("three");

interface Sasibot3DProps {
  buttonRef: RefObject<HTMLButtonElement>;
  onReady: (ready: boolean) => void;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const loadTexture = (THREE: ThreeRuntime, url: string) =>
  new Promise<THREE.Texture>((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        texture.needsUpdate = true;
        resolve(texture);
      },
      undefined,
      reject,
    );
  });

/**
 * Builds a subtly curved 3D relief plane for the caricature head so turning it
 * left/right and up/down creates genuine volumetric parallax around the face.
 */
const createDomedHeadGeometry = (
  THREE: ThreeRuntime,
  width: number,
  height: number,
  pivotX: number,
  pivotY: number,
) => {
  const geometry = new THREE.PlaneGeometry(width, height, 40, 48);
  const pos = geometry.attributes.position;

  // Head center in local plane coordinates (matching the 864x1152 portrait layout).
  const headCenterX = -0.06;
  const headCenterY = height * 0.22;
  const radiusX = width * 0.34;
  const radiusY = height * 0.24;

  // Nose protrusion center for extra 3D parallax when turning sideways.
  const noseX = -0.03;
  const noseY = height * 0.17;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);

    const dx = (x - headCenterX) / radiusX;
    const dy = (y - headCenterY) / radiusY;
    const r2 = dx * dx + dy * dy;
    const domeZ = r2 < 1.35 ? Math.cos(Math.min(1, Math.sqrt(r2 / 1.35)) * (Math.PI / 2)) * 0.44 : 0;

    const ndx = (x - noseX) / (width * 0.085);
    const ndy = (y - noseY) / (height * 0.065);
    const nr2 = ndx * ndx + ndy * ndy;
    const noseZ = nr2 < 1 ? Math.cos(Math.sqrt(nr2) * (Math.PI / 2)) * 0.14 : 0;

    // Shift geometry relative to the neck pivot so headPivot.rotation turns from the neck.
    pos.setXYZ(i, x - pivotX, y - pivotY, domeZ + noseZ);
  }

  geometry.computeVertexNormals();
  return geometry;
};

/**
 * Builds a gently rounded 3D torso plane so slight body lean feels dimensional.
 */
const createCurvedBodyGeometry = (THREE: ThreeRuntime, width: number, height: number) => {
  const geometry = new THREE.PlaneGeometry(width, height, 24, 32);
  const pos = geometry.attributes.position;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const normX = x / (width * 0.5);
    const curveZ = Math.max(0, 1 - normX * normX) * 0.16;
    pos.setZ(i, curveZ);
  }

  geometry.computeVertexNormals();
  return geometry;
};

const Sasibot3D = ({ buttonRef, onReady }: Sasibot3DProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let disposed = false;
    let animationFrame = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let threeRuntime: ThreeRuntime | null = null;
    let loadedTextures: THREE.Texture[] = [];
    let resizeObserver: ResizeObserver | null = null;
    let removeInputListeners: (() => void) | undefined;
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
    let hovering = false;

    const initialize = async () => {
      try {
        const THREE = await import("three");
        const [bodyTexture, headTexture] = await Promise.all([
          loadTexture(THREE, bodyTextureUrl),
          loadTexture(THREE, headTextureUrl),
        ]);
        if (disposed || !canvasRef.current || !button) {
          bodyTexture.dispose();
          headTexture.dispose();
          return;
        }
        threeRuntime = THREE;
        loadedTextures = [bodyTexture, headTexture];

        const canvas = canvasRef.current;
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        });
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.NoToneMapping;

        scene = new THREE.Scene();

        // Soft neutral-warm lighting so the 3D caricature retains true colors while catching gentle rim shading.
        scene.add(new THREE.AmbientLight(0xffffff, 2.35));
        const keyLight = new THREE.DirectionalLight(0xfff8f0, 0.95);
        keyLight.position.set(-2.5, 4, 5);
        scene.add(keyLight);
        const rimLight = new THREE.DirectionalLight(0xdce8ff, 0.55);
        rimLight.position.set(3, 2, -2);
        scene.add(rimLight);

        const camera = new THREE.PerspectiveCamera(26, 9 / 16, 0.1, 40);
        camera.position.set(0, 0.05, 8.8);
        camera.lookAt(0, 0.05, 0);

        const root = new THREE.Group();
        const bodyGroup = new THREE.Group();
        root.add(bodyGroup);
        scene.add(root);

        // Aspect ratio of the 864x1152 portrait is 3:4 -> 2.75 x 3.67 world units fits cleanly inside 9:16.
        const planeWidth = 2.78;
        const planeHeight = planeWidth * (1152 / 864);

        const bodyMaterial = new THREE.MeshStandardMaterial({
          map: bodyTexture,
          transparent: true,
          alphaTest: 0.02,
          roughness: 0.85,
          metalness: 0.0,
          side: THREE.DoubleSide,
        });
        const bodyGeometry = createCurvedBodyGeometry(THREE, planeWidth, planeHeight);
        const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
        bodyGroup.add(bodyMesh);

        // Neck pivot in world plane coordinates (~45% from top = +0.05 * planeHeight).
        const neckPivotX = -0.05;
        const neckPivotY = planeHeight * 0.04;
        const headPivot = new THREE.Group();
        headPivot.position.set(neckPivotX, neckPivotY, 0.06);
        bodyGroup.add(headPivot);

        const headMaterial = new THREE.MeshStandardMaterial({
          map: headTexture,
          transparent: true,
          alphaTest: 0.02,
          roughness: 0.72,
          metalness: 0.0,
          side: THREE.DoubleSide,
        });
        const headGeometry = createDomedHeadGeometry(THREE, planeWidth, planeHeight, neckPivotX, neckPivotY);
        const headMesh = new THREE.Mesh(headGeometry, headMaterial);
        headPivot.add(headMesh);

        const resize = () => {
          if (!renderer || !canvasRef.current) return;
          const { width, height } = canvasRef.current.getBoundingClientRect();
          if (width <= 0 || height <= 0) return;
          const maxPixelRatio = window.matchMedia("(pointer: coarse)").matches ? 1.35 : 2;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        };

        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);
        window.addEventListener("resize", resize);
        resize();

        const updatePointer = (event: PointerEvent) => {
          pointerX = event.clientX;
          pointerY = event.clientY;
        };
        const updateTouch = (event: TouchEvent) => {
          const touch = event.touches[0] ?? event.changedTouches[0];
          if (!touch) return;
          pointerX = touch.clientX;
          pointerY = touch.clientY;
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
        window.addEventListener("touchstart", updateTouch, { passive: true });
        window.addEventListener("touchmove", updateTouch, { passive: true });
        window.addEventListener("touchend", updateTouch, { passive: true });
        button.addEventListener("pointerenter", onEnter);
        button.addEventListener("pointerleave", onLeave);
        removeInputListeners = () => {
          window.removeEventListener("resize", resize);
          window.removeEventListener("pointermove", updatePointer);
          window.removeEventListener("pointerdown", updatePointer);
          window.removeEventListener("touchstart", updateTouch);
          window.removeEventListener("touchmove", updateTouch);
          window.removeEventListener("touchend", updateTouch);
          button.removeEventListener("pointerenter", onEnter);
          button.removeEventListener("pointerleave", onLeave);
        };

        const clock = new THREE.Clock();
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let elapsed = 0;

        const animate = () => {
          if (!renderer || !scene || disposed || document.hidden) {
            animationFrame = 0;
            return;
          }
          animationFrame = window.requestAnimationFrame(animate);
          const delta = Math.min(clock.getDelta(), 0.05);
          elapsed += delta;

          const bounds = button.getBoundingClientRect();
          const centerX = bounds.left + bounds.width / 2;
          const eyeLineY = bounds.top + bounds.height * 0.28;
          const horizontalDepth = Math.max(bounds.width * 2.2, window.innerWidth * 0.1);
          const verticalDepth = Math.max(bounds.height * 0.95, window.innerHeight * 0.1);

          // Natural 3D look angles locked to the cursor position.
          const lookYaw = clamp(Math.atan2(pointerX - centerX, horizontalDepth), -0.52, 0.52);
          const lookPitch = clamp(Math.atan2(pointerY - eyeLineY, verticalDepth), -0.34, 0.34);
          const smooth = reducedMotion ? 1 : 1 - Math.exp(-9 * delta);

          // Subtle torso lean + expressive head turn & slight inquisitive tilt.
          const targetBodyYaw = lookYaw * 0.22;
          const targetBodyPitch = lookPitch * 0.14;
          const targetHeadYaw = lookYaw - targetBodyYaw;
          const targetHeadPitch = lookPitch - targetBodyPitch;
          const targetHeadRoll = -lookYaw * 0.12;

          bodyGroup.rotation.y += (targetBodyYaw - bodyGroup.rotation.y) * smooth;
          bodyGroup.rotation.x += (targetBodyPitch - bodyGroup.rotation.x) * smooth;
          headPivot.rotation.y += (targetHeadYaw - headPivot.rotation.y) * smooth;
          headPivot.rotation.x += (targetHeadPitch - headPivot.rotation.x) * smooth;
          headPivot.rotation.z += (targetHeadRoll - headPivot.rotation.z) * smooth;

          if (!reducedMotion) {
            bodyGroup.position.y = Math.sin(elapsed * 2.1) * 0.03;
          }

          root.scale.setScalar(root.scale.x + ((hovering ? 1.055 : 1) - root.scale.x) * smooth);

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
        idleHandle = idleWindow.requestIdleCallback(() => {
          idleHandle = undefined;
          void initialize();
        }, { timeout: 2000 });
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
      removeInputListeners?.();
      loadedTextures.forEach((texture) => texture.dispose());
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
