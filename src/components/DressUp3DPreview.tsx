import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import Mascot from './Mascot';
import type { BearOutfit, CharacterId } from '../lib/storage';
import {
  CharacterModelManager,
  FULL_TURN_MS,
  RotationController,
  fullTurnYaw,
  loadCharacterModel,
  normalizeDeg,
} from '../lib/dressup3d';
import bearModelUrl from '../assets/models/bear.glb?url';
import boyModelUrl from '../assets/models/boy.glb?url';
import girlModelUrl from '../assets/models/girl.glb?url';
import foxModelUrl from '../assets/models/fox.glb?url';
import robotModelUrl from '../assets/models/robot.glb?url';

/**
 * §66: three.js character preview for "הדמות שלי".
 * - three.js is imported from the npm package (bundled offline, no CDN).
 * - The whole 3D bundle is only reachable through the lazy `/dressup` route.
 * - Without WebGL the parent receives supported=false and shows the static
 *   Mascot with the same outfit; rotation controls are hidden by the page.
 */

const MODEL_URLS: Record<CharacterId, string> = {
  bear: bearModelUrl,
  boy: boyModelUrl,
  girl: girlModelUrl,
  fox: foxModelUrl,
  robot: robotModelUrl,
};

export interface DressUp3DPreviewHandle {
  rotateBy(deg: number): void;
  spinFullTurn(): void;
  resetView(): void;
  getYaw(): number;
}

interface Props {
  character: CharacterId;
  outfit: BearOutfit;
  onRotationChange?: (deg: number) => void;
  onWebglChange?: (supported: boolean) => void;
}

const TARGET_Y = 1.28;

const DressUp3DPreview = forwardRef<DressUp3DPreviewHandle, Props>(
  function DressUp3DPreview({ character, outfit, onRotationChange, onWebglChange }, ref) {
    const stageRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const managerRef = useRef<CharacterModelManager | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controllerRef = useRef(new RotationController());
    const characterRef = useRef(character);
    const outfitRef = useRef(outfit);
    const canRenderRef = useRef(false);
    const spinRafRef = useRef(0);
    const [supported, setSupported] = useState<boolean | null>(null);
    const [modelReady, setModelReady] = useState(false);
    const [activeCharacter, setActiveCharacter] = useState<CharacterId | null>(null);

    characterRef.current = character;
    outfitRef.current = outfit;

    const publish = () => {
      const node = stageRef.current;
      const manager = managerRef.current;
      if (!node) return;
      const yaw = controllerRef.current.yaw;
      node.dataset.yaw = String(Math.round(normalizeDeg(yaw)));
      node.dataset.rotation = node.dataset.yaw;
      node.dataset.webgl = supported === false ? 'false' : canRenderRef.current ? 'true' : 'false';
      node.dataset.characterObjects = String(manager?.characterObjects.length ?? 0);
      const active = manager?.currentId ?? activeCharacter ?? characterRef.current;
      node.dataset.character = active;
      node.dataset.model = manager?.currentId ?? '';
      node.dataset.fur = outfitRef.current.fur;
      node.dataset.hat = outfitRef.current.hat;
      node.dataset.accessory = outfitRef.current.accessory;
      node.dataset.shirt = outfitRef.current.shirt;
      node.dataset.pants = outfitRef.current.pants;
      node.dataset.shoes = outfitRef.current.shoes ?? 'classic';
    };

    const applyYaw = (deg: number) => {
      controllerRef.current.yaw = normalizeDeg(deg);
      const manager = managerRef.current;
      if (manager) {
        manager.characterLayer.rotation.y = THREE.MathUtils.degToRad(
          controllerRef.current.yaw,
        );
      }
      publish();
      onRotationChange?.(controllerRef.current.yaw);
    };

    const cancelSpin = () => {
      if (spinRafRef.current) {
        cancelAnimationFrame(spinRafRef.current);
        spinRafRef.current = 0;
      }
      if (stageRef.current) delete stageRef.current.dataset.spinning;
    };

    const resetView = () => {
      cancelSpin();
      controllerRef.current.reset();
      if (managerRef.current) managerRef.current.characterLayer.rotation.y = 0;
      publish();
      onRotationChange?.(0);
    };

    const spinFullTurn = () => {
      cancelSpin();
      const start = controllerRef.current.yaw;
      const stage = stageRef.current;
      if (stage) stage.dataset.spinning = 'true';
      const t0 = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, Math.max(0, (now - t0) / FULL_TURN_MS));
        applyYaw(fullTurnYaw(start, progress));
        if (progress < 1 && stageRef.current) {
          spinRafRef.current = requestAnimationFrame(step);
        } else {
          spinRafRef.current = 0;
          applyYaw(start);
          if (stageRef.current) delete stageRef.current.dataset.spinning;
        }
      };
      spinRafRef.current = requestAnimationFrame(step);
    };

    useImperativeHandle(ref, () => ({
      rotateBy(deg: number) {
        cancelSpin();
        applyYaw(controllerRef.current.yaw + deg);
      },
      spinFullTurn,
      resetView,
      getYaw() {
        return controllerRef.current.yaw;
      },
    }));

    // Create the WebGL renderer and render loop once per mount.
    useEffect(() => {
      const stage = stageRef.current;
      const canvas = canvasRef.current;
      if (!stage || !canvas) return;
      const hasWebGL =
        typeof window !== 'undefined' && 'WebGLRenderingContext' in window;
      if (!hasWebGL) {
        setSupported(false);
        onWebglChange?.(false);
        return;
      }
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
        });
      } catch {
        setSupported(false);
        onWebglChange?.(false);
        return;
      }

      let disposed = false;
      canRenderRef.current = true;
      rendererRef.current = renderer;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
      cameraRef.current = camera;

      const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7f9c, 2.1);
      scene.add(hemi);
      const key = new THREE.DirectionalLight(0xffffff, 2.3);
      key.position.set(2.5, 4, 4);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xffe3f0, 1.2);
      rim.position.set(-3, 2.5, -3);
      scene.add(rim);

      const manager = new CharacterModelManager(
        async (id) => loadCharacterModel(MODEL_URLS[id]),
        scene,
      );
      managerRef.current = manager;

      const resize = () => {
        if (disposed) return;
        const rect = stage.getBoundingClientRect();
        const width = Math.max(1, Math.round(rect.width));
        const height = Math.max(1, Math.round(rect.height));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      };
      resize();
      let resizeObserver: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(stage);
      } else {
        window.addEventListener('resize', resize);
      }

      const updateCamera = () => {
        const pitch = controllerRef.current.pitch;
        const dist = controllerRef.current.distance;
        camera.position.set(
          0,
          TARGET_Y + Math.sin(pitch) * dist,
          Math.cos(pitch) * dist,
        );
        camera.lookAt(0, TARGET_Y, 0);
      };

      const basePixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(basePixelRatio);
      renderer.setClearColor(0x000000, 0);

      // §66.5: if FPS stays under 30 for two seconds, lower render resolution.
      let raf = 0;
      let lastTime = performance.now();
      let lowFpsMs = 0;
      let reducedQuality = false;
      const tick = (now: number) => {
        if (disposed) return;
        const dt = Math.max(0, now - lastTime);
        lastTime = now;
        // Ignore huge gaps (tab hidden / debugger) so they do not count as low FPS.
        if (dt > 0 && dt < 250) {
          const fps = 1000 / dt;
          if (fps < 30) lowFpsMs += dt;
          else lowFpsMs = Math.max(0, lowFpsMs - dt * 0.5);
          if (lowFpsMs >= 2000 && !reducedQuality) {
            reducedQuality = true;
            renderer.setPixelRatio(Math.max(0.5, basePixelRatio * 0.6));
            resize();
            stage.dataset.quality = 'reduced';
          }
        }
        updateCamera();
        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);

      setSupported(true);
      onWebglChange?.(true);
      publish();

      return () => {
        disposed = true;
        canRenderRef.current = false;
        cancelAnimationFrame(raf);
        if (spinRafRef.current) cancelAnimationFrame(spinRafRef.current);
        if (resizeObserver) resizeObserver.disconnect();
        else window.removeEventListener('resize', resize);
        manager.dispose();
        managerRef.current = null;
        renderer.dispose();
        rendererRef.current = null;
        cameraRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // §66.3: switch/replace the model whenever the selected character changes.
    useEffect(() => {
      if (!supported) return;
      const manager = managerRef.current;
      if (!manager) return;
      let cancelled = false;
      manager
        .switchCharacter(character, outfitRef.current)
        .then((applied) => {
          if (cancelled || !applied || !managerRef.current) return;
          managerRef.current.applyOutfit(character, outfitRef.current);
          setModelReady(true);
          setActiveCharacter(character);
          publish();
        })
        .catch(() => {
          if (cancelled) return;
          setSupported(false);
          setModelReady(false);
          onWebglChange?.(false);
        });
      return () => {
        cancelled = true;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [character, supported]);

    // §66.4: item changes replace only that slot's mesh.
    useEffect(() => {
      outfitRef.current = outfit;
      if (!supported) return;
      const manager = managerRef.current;
      if (manager && manager.currentId === character) {
        manager.applyOutfit(character, outfit);
      }
      publish();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [outfit, character, supported]);

    useEffect(() => {
      publish();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeCharacter, modelReady, supported]);

    // Wheel zoom is non-passive so the page does not scroll while zooming.
    useEffect(() => {
      const stage = stageRef.current;
      if (!stage) return;
      const onWheel = (event: WheelEvent) => {
        if (!canRenderRef.current) return;
        event.preventDefault();
        controllerRef.current.wheelZoom(event.deltaY);
      };
      stage.addEventListener('wheel', onWheel, { passive: false });
      return () => stage.removeEventListener('wheel', onWheel);
    }, []);

    const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
      if (!canRenderRef.current) return;
      cancelSpin();
      try {
        event.currentTarget.focus({ preventScroll: true });
      } catch {
        // focus is optional
      }
      controllerRef.current.pointerDown(event.clientX, event.clientY);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // pointer capture is optional
      }
    };

    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      if (!canRenderRef.current) return;
      // Horizontal drag rotates around the vertical axis freely (360°).
      // Vertical drag tilts the camera; the controller clamps it.
      if (controllerRef.current.pointerMove(event.clientX, event.clientY)) {
        applyYaw(controllerRef.current.yaw);
      }
    };

    const stopDragging = (event?: React.PointerEvent<HTMLDivElement>) => {
      controllerRef.current.pointerUp();
      if (event) {
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
          // pointer capture is optional
        }
      }
    };

    const onDoubleClick = () => {
      if (!canRenderRef.current) return;
      resetView();
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!canRenderRef.current) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        applyYaw(controllerRef.current.yaw - 45);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        applyYaw(controllerRef.current.yaw + 45);
      } else if (event.key === 'Home') {
        event.preventDefault();
        resetView();
      }
    };

    const showFallback = supported === false || !modelReady;

    return (
      <div
        ref={stageRef}
        className="dressup-3d-stage"
        data-dressup-3d="true"
        data-character={supported === false ? character : activeCharacter ?? character}
        data-yaw={Math.round(normalizeDeg(controllerRef.current.yaw))}
        tabIndex={0}
        role="group"
        aria-label="תצוגה תלת־ממדית של הדמות"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onDoubleClick={onDoubleClick}
        onKeyDown={onKeyDown}
      >
        <canvas
          ref={canvasRef}
          className="dressup-3d-canvas"
          style={{ visibility: supported && modelReady ? 'visible' : 'hidden' }}
          aria-hidden="true"
        />
        {showFallback ? (
          <div className="dressup-3d-fallback" aria-hidden="true">
            <Mascot mood="cheering" outfit={outfit} />
          </div>
        ) : null}
      </div>
    );
  },
);

export default DressUp3DPreview;
