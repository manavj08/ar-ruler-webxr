// ============================================================
// useWebXR Hook
// Manages the WebXR AR session lifecycle and hit-testing.
// ============================================================

import { useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { useAppDispatch } from './useTypedRedux';
import {
  setARSessionActive,
  setHitTestSupported,
  setError,
} from '../store/measurementSlice';
import type { HitTestResult } from '../types';

interface UseWebXROptions {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  onHitTest?: (result: HitTestResult | null) => void;
  onFrame?: (frame: XRFrame, pose: XRViewerPose | undefined) => void;
}

export function useWebXR({ canvasRef, onHitTest, onFrame }: UseWebXROptions) {
  const dispatch = useAppDispatch();

  // Three.js objects
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  // WebXR state
  const sessionRef = useRef<XRSession | null>(null);
  const referenceSpaceRef = useRef<XRReferenceSpace | null>(null);
  const hitTestSourceRef = useRef<XRHitTestSource | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  // ----------------------------------------------------------
  // Initialise Three.js renderer bound to the AR canvas
  // ----------------------------------------------------------
  const initThreeJS = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,         // Transparent background (shows camera feed)
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.xr.enabled = true;
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Ambient + directional lighting for AR objects
    scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(0, 5, 5);
    scene.add(dirLight);

    const camera = new THREE.PerspectiveCamera(
      70,
      window.innerWidth / window.innerHeight,
      0.01,
      20
    );
    cameraRef.current = camera;

    // Resize handler
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [canvasRef]);

  // ----------------------------------------------------------
  // Start WebXR AR session
  // ----------------------------------------------------------
  const startARSession = useCallback(async () => {
    if (!navigator.xr) {
      dispatch(setError('WebXR is not supported in this browser.'));
      return;
    }

    try {
      const supported = await navigator.xr.isSessionSupported('immersive-ar');
      if (!supported) {
        dispatch(setError('Immersive AR is not supported on this device.'));
        return;
      }

      // Request the AR session with hit-test and DOM overlay features
      const session = await navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: ['local-floor', 'hit-test'],
        optionalFeatures: ['dom-overlay', 'anchors'],
        domOverlay: { root: document.getElementById('root')! },
      });
      sessionRef.current = session;

      // Bind Three.js renderer to the XR session
      const renderer = rendererRef.current!;
      await renderer.xr.setSession(session);

      // Obtain a 'local-floor' reference space for ground plane detection
      const refSpace = await session.requestReferenceSpace('local-floor');
      referenceSpaceRef.current = refSpace;

      // Set up hit-test source using the viewer's ray
      const viewerSpace = await session.requestReferenceSpace('viewer');
      const hitTestSource = await session.requestHitTestSource!({
        space: viewerSpace,
      });
      hitTestSourceRef.current = hitTestSource ?? null;

      dispatch(setHitTestSupported(!!hitTestSource));
      dispatch(setARSessionActive(true));

      // Handle session end (user presses browser back / exit button)
      session.addEventListener('end', () => {
        dispatch(setARSessionActive(false));
        hitTestSourceRef.current = null;
        sessionRef.current = null;
      });

      // Start render loop
      renderer.setAnimationLoop((timestamp, frame) => {
        if (!frame) return;
        xrRenderLoop(timestamp, frame as XRFrame);
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      dispatch(setError(`Failed to start AR session: ${msg}`));
    }
  }, [dispatch]);

  // ----------------------------------------------------------
  // XR render loop — called every frame by Three.js
  // ----------------------------------------------------------
  const xrRenderLoop = useCallback(
    (_timestamp: number, frame: XRFrame) => {
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      const refSpace = referenceSpaceRef.current;
      const hitTestSource = hitTestSourceRef.current;

      if (!renderer || !scene || !camera || !refSpace) return;

      // Hit-test: cast a ray from the centre of the screen
      if (hitTestSource && onHitTest) {
        const hitTestResults = frame.getHitTestResults(hitTestSource);
        if (hitTestResults.length > 0) {
          const hit = hitTestResults[0];
          const pose = hit.getPose(refSpace);
          if (pose) {
            const pos = pose.transform.position;
            const orient = pose.transform.orientation;
            // Derive approximate normal from orientation quaternion
            const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(
              new THREE.Quaternion(orient.x, orient.y, orient.z, orient.w)
            );
            onHitTest({
              position: { x: pos.x, y: pos.y, z: pos.z },
              normal: { x: normal.x, y: normal.y, z: normal.z },
              confidence: 1 - (hitTestResults.length > 3 ? 0.1 : 0),
            });
          }
        } else {
          onHitTest(null);
        }
      }

      // Expose viewer pose to parent for custom rendering
      const viewerPose = frame.getViewerPose(refSpace);
      onFrame?.(frame, viewerPose ?? undefined);

      renderer.render(scene, camera);
    },
    [onHitTest, onFrame]
  );

  // ----------------------------------------------------------
  // Stop AR session
  // ----------------------------------------------------------
  const stopARSession = useCallback(async () => {
    if (animationFrameIdRef.current !== null) {
      cancelAnimationFrame(animationFrameIdRef.current);
    }
    rendererRef.current?.setAnimationLoop(null);
    await sessionRef.current?.end();
    dispatch(setARSessionActive(false));
  }, [dispatch]);

  // ----------------------------------------------------------
  // Cleanup on unmount
  // ----------------------------------------------------------
  useEffect(() => {
    const cleanup = initThreeJS();
    return () => {
      cleanup?.();
      rendererRef.current?.setAnimationLoop(null);
      sessionRef.current?.end().catch(() => {});
    };
  }, [initThreeJS]);

  return {
    scene: sceneRef.current,
    camera: cameraRef.current,
    renderer: rendererRef.current,
    startARSession,
    stopARSession,
  };
}
