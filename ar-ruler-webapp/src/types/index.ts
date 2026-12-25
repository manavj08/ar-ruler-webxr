// ============================================================
// AR Ruler Web App — Core TypeScript Types
// ============================================================

// ----------------------------------------------------------
// 3D Vector (matches Three.js Vector3 shape)
// ----------------------------------------------------------
export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

// ----------------------------------------------------------
// Measurement Modes
// ----------------------------------------------------------
export type MeasurementMode =
  | 'distance'    // Two-point straight-line distance
  | 'angle'       // Three-point angle measurement
  | 'height'      // Vertical height between two points
  | 'area'        // Multi-point polygon area
  | 'volume'      // Bounding-box volume estimate
  | 'perimeter';  // Closed polygon perimeter

// ----------------------------------------------------------
// Unit System
// ----------------------------------------------------------
export type MeasurementUnit = 'mm' | 'cm' | 'm' | 'in' | 'ft';

// ----------------------------------------------------------
// Accuracy Tier (colour-coded in the UI)
// ----------------------------------------------------------
export type AccuracyTier = 'excellent' | 'good' | 'fair' | 'poor';
// excellent = <5 mm error  → green
// good      = 5–15 mm     → yellow
// fair      = 15–30 mm    → orange
// poor      = >30 mm      → red

// ----------------------------------------------------------
// Individual Anchor Point placed in the real world
// ----------------------------------------------------------
export interface AnchorPoint {
  id: string;
  position: Vector3;
  /** Estimated positional error in metres returned by the hit-test */
  accuracyMeters: number;
  accuracyTier: AccuracyTier;
  timestamp: number;
}

// ----------------------------------------------------------
// A completed measurement result
// ----------------------------------------------------------
export interface MeasurementResult {
  id: string;
  mode: MeasurementMode;
  points: AnchorPoint[];
  /** Primary numeric value in metres (distance, perimeter, etc.) */
  valueMeters: number;
  /** Secondary value used by area/volume modes (m², m³) */
  secondaryValueMeters?: number;
  /** Angle in degrees (angle mode) */
  angleDegrees?: number;
  unit: MeasurementUnit;
  /** Formatted display string (e.g. "1.23 m") */
  displayValue: string;
  timestamp: number;
  label?: string;
}

// ----------------------------------------------------------
// Current in-progress measurement state
// ----------------------------------------------------------
export interface ActiveMeasurement {
  mode: MeasurementMode;
  points: AnchorPoint[];
  /** Live distance/value while placing the second point */
  liveValueMeters: number | null;
}

// ----------------------------------------------------------
// User preferences persisted in Redux
// ----------------------------------------------------------
export interface UserPreferences {
  unit: MeasurementUnit;
  snapToEdge: boolean;
  showGrid: boolean;
  showAccuracyColors: boolean;
  /** Snap threshold in metres */
  snapThresholdMeters: number;
}

// ----------------------------------------------------------
// Redux store shape for the measurement slice
// ----------------------------------------------------------
export interface MeasurementState {
  active: ActiveMeasurement | null;
  history: MeasurementResult[];
  preferences: UserPreferences;
  isARSessionActive: boolean;
  isHitTestSupported: boolean;
  error: string | null;
}

// ----------------------------------------------------------
// WebXR hit-test result (simplified, mirrors XRHitTestResult)
// ----------------------------------------------------------
export interface HitTestResult {
  position: Vector3;
  normal: Vector3;
  /** Confidence 0–1 */
  confidence: number;
}

// ----------------------------------------------------------
// Three.js scene object references passed via context
// ----------------------------------------------------------
export interface SceneRefs {
  scene: import('three').Scene | null;
  camera: import('three').PerspectiveCamera | null;
  renderer: import('three').WebGLRenderer | null;
  xrSession: XRSession | null;
  referenceSpace: XRReferenceSpace | null;
}
