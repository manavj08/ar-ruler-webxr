// ============================================================
// ARScene Component
// Owns the <canvas> element that Three.js renders into and
// bridges the WebXR hit-test stream to the measurement hooks.
// ============================================================

import React, { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { useWebXR } from '../hooks/useWebXR';
import { useMeasurement } from '../hooks/useMeasurement';
import { useAppSelector } from '../hooks/useTypedRedux';
import { selectPreferences, selectHistory } from '../store/measurementSlice';
import { ACCURACY_COLORS } from '../utils/measurementEngine';
import type { HitTestResult, MeasurementResult } from '../types';

// ----------------------------------------------------------
// Reticle — the circle shown at the current hit-test position
// ----------------------------------------------------------
function createReticle(): THREE.Mesh {
  const ring = new THREE.RingGeometry(0.03, 0.04, 32);
  // Rotate flat onto the XZ plane
  ring.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: 0x4f46e5, side: THREE.DoubleSide });
  return new THREE.Mesh(ring, mat);
}

// ----------------------------------------------------------
// Anchor sphere — placed at each measurement point
// ----------------------------------------------------------
function createAnchorSphere(color: string): THREE.Mesh {
  const geo = new THREE.SphereGeometry(0.01, 16, 16);
  const mat = new THREE.MeshStandardMaterial({ color });
  return new THREE.Mesh(geo, mat);
}

// ----------------------------------------------------------
// Measurement line between two points
// ----------------------------------------------------------
function createMeasurementLine(
  from: THREE.Vector3,
  to: THREE.Vector3,
  color: string
): THREE.Line {
  const points = [from, to];
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color, linewidth: 2 });
  return new THREE.Line(geo, mat);
}

// ----------------------------------------------------------
// Grid helper (10 × 10, 0.1 m cells)
// ----------------------------------------------------------
function createGridHelper(): THREE.GridHelper {
  const grid = new THREE.GridHelper(1, 10, 0x888888, 0x444444);
  grid.visible = false;
  return grid;
}

// ----------------------------------------------------------
// Main component
// ----------------------------------------------------------
const ARScene: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reticleRef = useRef<THREE.Mesh | null>(null);
  const sceneObjectsRef = useRef<THREE.Object3D[]>([]);
  const gridRef = useRef<THREE.GridHelper | null>(null);

  const prefs = useAppSelector(selectPreferences);
  const history = useAppSelector(selectHistory);
  const { placePoint, updatePreview } = useMeasurement();

  // ----------------------------------------------------------
  // Hit-test callback — runs every AR frame
  // ----------------------------------------------------------
  const handleHitTest = useCallback(
    (result: HitTestResult | null) => {
      updatePreview(result);
      if (!reticleRef.current) return;

      if (result) {
        reticleRef.current.visible = true;
        reticleRef.current.position.set(
          result.position.x,
          result.position.y,
          result.position.z
        );

        // Align grid with hit surface
        if (gridRef.current && prefs.showGrid) {
          gridRef.current.visible = true;
          gridRef.current.position.copy(reticleRef.current.position);
        }
      } else {
        reticleRef.current.visible = false;
        if (gridRef.current) gridRef.current.visible = false;
      }
    },
    [updatePreview, prefs.showGrid]
  );

  // ----------------------------------------------------------
  // Start WebXR (provides scene + renderer refs)
  // ----------------------------------------------------------
  const { scene, startARSession } = useWebXR({
    canvasRef,
    onHitTest: handleHitTest,
  });

  // ----------------------------------------------------------
  // Populate Three.js scene once it is available
  // ----------------------------------------------------------
  useEffect(() => {
    if (!scene) return;

    // Reticle
    const reticle = createReticle();
    reticle.visible = false;
    scene.add(reticle);
    reticleRef.current = reticle;

    // Grid
    const grid = createGridHelper();
    scene.add(grid);
    gridRef.current = grid;
  }, [scene]);

  // ----------------------------------------------------------
  // Sync measurement history to 3-D scene objects
  // ----------------------------------------------------------
  useEffect(() => {
    if (!scene) return;

    // Remove previously drawn measurement objects
    sceneObjectsRef.current.forEach((obj) => scene.remove(obj));
    sceneObjectsRef.current = [];

    // Re-draw all measurements from history
    history.forEach((m: MeasurementResult) => {
      const color =
        prefs.showAccuracyColors && m.points.length > 0
          ? ACCURACY_COLORS[m.points[0].accuracyTier]
          : '#4f46e5';

      // Draw anchor spheres
      m.points.forEach((pt) => {
        const sphere = createAnchorSphere(color);
        sphere.position.set(pt.position.x, pt.position.y, pt.position.z);
        scene.add(sphere);
        sceneObjectsRef.current.push(sphere);
      });

      // Draw lines between consecutive points
      for (let i = 0; i < m.points.length - 1; i++) {
        const from = new THREE.Vector3(
          m.points[i].position.x,
          m.points[i].position.y,
          m.points[i].position.z
        );
        const to = new THREE.Vector3(
          m.points[i + 1].position.x,
          m.points[i + 1].position.y,
          m.points[i + 1].position.z
        );
        const line = createMeasurementLine(from, to, color);
        scene.add(line);
        sceneObjectsRef.current.push(line);
      }

      // Close polygon for area / perimeter / volume
      if (
        (m.mode === 'area' || m.mode === 'perimeter' || m.mode === 'volume') &&
        m.points.length >= 3
      ) {
        const first = new THREE.Vector3(
          m.points[0].position.x,
          m.points[0].position.y,
          m.points[0].position.z
        );
        const last = new THREE.Vector3(
          m.points[m.points.length - 1].position.x,
          m.points[m.points.length - 1].position.y,
          m.points[m.points.length - 1].position.z
        );
        const closingLine = createMeasurementLine(last, first, color);
        scene.add(closingLine);
        sceneObjectsRef.current.push(closingLine);
      }
    });
  }, [history, scene, prefs.showAccuracyColors]);

  // ----------------------------------------------------------
  // Handle tap to place a measurement point
  // ----------------------------------------------------------
  const handleTap = useCallback(() => {
    if (!reticleRef.current?.visible) return;
    const pos = reticleRef.current.position;
    placePoint({
      position: { x: pos.x, y: pos.y, z: pos.z },
      normal: { x: 0, y: 1, z: 0 },
      confidence: 0.9,
    });
  }, [placePoint]);

  return (
    <div className="ar-scene-container" style={{ width: '100%', height: '100%' }}>
      {/* WebGL canvas — Three.js renders into this */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          touchAction: 'none',
        }}
        onClick={handleTap}
        onTouchEnd={(e) => {
          e.preventDefault();
          handleTap();
        }}
      />

      {/* Start AR button — only shown when not in session */}
      <div
        style={{
          position: 'fixed',
          bottom: '30%',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
        }}
      >
        <button
          onClick={startARSession}
          style={{
            padding: '14px 32px',
            background: '#4f46e5',
            color: '#fff',
            border: 'none',
            borderRadius: '12px',
            fontSize: '16px',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(79,70,229,0.5)',
          }}
        >
          Start AR Session
        </button>
      </div>
    </div>
  );
};

export default ARScene;
