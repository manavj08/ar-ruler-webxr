// ============================================================
// Measurement Engine
// Pure functions for computing distances, angles, areas, and
// volumes from sets of 3-D anchor points.
// ============================================================

import type { Vector3, AnchorPoint, AccuracyTier } from '../types';

// ----------------------------------------------------------
// Vector helpers
// ----------------------------------------------------------

export function vecSub(a: Vector3, b: Vector3): Vector3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function vecDot(a: Vector3, b: Vector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function vecCross(a: Vector3, b: Vector3): Vector3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function vecLength(v: Vector3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

export function vecNormalize(v: Vector3): Vector3 {
  const len = vecLength(v);
  if (len === 0) return { x: 0, y: 0, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

// ----------------------------------------------------------
// Distance — Euclidean 3-D
// d = √((x2−x1)² + (y2−y1)² + (z2−z1)²)
// ----------------------------------------------------------
export function calcDistance(a: Vector3, b: Vector3): number {
  return vecLength(vecSub(b, a));
}

// ----------------------------------------------------------
// Height — vertical component only (Y axis)
// ----------------------------------------------------------
export function calcHeight(a: Vector3, b: Vector3): number {
  return Math.abs(b.y - a.y);
}

// ----------------------------------------------------------
// Angle — three points (vertex is the middle point)
// Uses dot-product:  θ = arccos( (BA · BC) / (|BA| |BC|) )
// ----------------------------------------------------------
export function calcAngle(a: Vector3, vertex: Vector3, c: Vector3): number {
  const ba = vecSub(a, vertex);
  const bc = vecSub(c, vertex);
  const dot = vecDot(ba, bc);
  const lenBA = vecLength(ba);
  const lenBC = vecLength(bc);
  if (lenBA === 0 || lenBC === 0) return 0;
  const cosAngle = Math.max(-1, Math.min(1, dot / (lenBA * lenBC)));
  return (Math.acos(cosAngle) * 180) / Math.PI;
}

// ----------------------------------------------------------
// Perimeter — sum of segment lengths for a polygon
// ----------------------------------------------------------
export function calcPerimeter(points: Vector3[]): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    total += calcDistance(points[i], points[i + 1]);
  }
  // Close the polygon
  total += calcDistance(points[points.length - 1], points[0]);
  return total;
}

// ----------------------------------------------------------
// Area — Shoelace / cross-product method for 3-D polygon
//
// Projects points onto their best-fit plane and applies the
// 3-D generalisation of the shoelace formula:
//   A = 0.5 * |Σ (Pᵢ × Pᵢ₊₁)|
// ----------------------------------------------------------
export function calcArea(points: Vector3[]): number {
  if (points.length < 3) return 0;
  let sum: Vector3 = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < points.length; i++) {
    const curr = points[i];
    const next = points[(i + 1) % points.length];
    const cross = vecCross(curr, next);
    sum = { x: sum.x + cross.x, y: sum.y + cross.y, z: sum.z + cross.z };
  }
  return vecLength(sum) * 0.5;
}

// ----------------------------------------------------------
// Volume — axis-aligned bounding box of the provided points
// V = width × height × depth
// ----------------------------------------------------------
export function calcBoundingBoxVolume(points: Vector3[]): number {
  if (points.length < 2) return 0;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const zs = points.map((p) => p.z);
  const dx = Math.max(...xs) - Math.min(...xs);
  const dy = Math.max(...ys) - Math.min(...ys);
  const dz = Math.max(...zs) - Math.min(...zs);
  return dx * dy * dz;
}

// ----------------------------------------------------------
// Snap-to-edge: find nearest point on an existing anchor
// Returns null when no anchor is within threshold.
// ----------------------------------------------------------
export function snapToNearestAnchor(
  candidate: Vector3,
  existingAnchors: AnchorPoint[],
  thresholdMeters: number
): AnchorPoint | null {
  let nearest: AnchorPoint | null = null;
  let minDist = thresholdMeters;
  for (const anchor of existingAnchors) {
    const dist = calcDistance(candidate, anchor.position);
    if (dist < minDist) {
      minDist = dist;
      nearest = anchor;
    }
  }
  return nearest;
}

// ----------------------------------------------------------
// Accuracy tier from a positional error estimate (metres)
// ----------------------------------------------------------
export function getAccuracyTier(errorMeters: number): AccuracyTier {
  if (errorMeters < 0.005) return 'excellent'; // <5 mm  → green
  if (errorMeters < 0.015) return 'good';       // <15 mm → yellow
  if (errorMeters < 0.030) return 'fair';       // <30 mm → orange
  return 'poor';                                 // ≥30 mm → red
}

// Colour corresponding to each accuracy tier
export const ACCURACY_COLORS: Record<AccuracyTier, string> = {
  excellent: '#22c55e', // green-500
  good: '#eab308',      // yellow-500
  fair: '#f97316',      // orange-500
  poor: '#ef4444',      // red-500
};

// ----------------------------------------------------------
// Generate a unique measurement ID
// ----------------------------------------------------------
export function generateId(): string {
  return `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
