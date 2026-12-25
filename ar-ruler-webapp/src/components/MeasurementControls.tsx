// ============================================================
// MeasurementControls Component
// Mode selector, action buttons, and unit picker overlay.
// ============================================================

import React from 'react';
import { useMeasurement } from '../hooks/useMeasurement';
import { useAppDispatch, useAppSelector } from '../hooks/useTypedRedux';
import {
  setUnit,
  setSnapToEdge,
  setShowGrid,
  selectPreferences,
  selectIsARActive,
} from '../store/measurementSlice';
import { ALL_UNITS } from '../utils/unitConverter';
import type { MeasurementMode, MeasurementUnit } from '../types';

// ----------------------------------------------------------
// Mode button labels and emoji icons
// ----------------------------------------------------------
const MODES: { mode: MeasurementMode; label: string; icon: string }[] = [
  { mode: 'distance',  label: 'Distance',  icon: '📏' },
  { mode: 'height',    label: 'Height',    icon: '📐' },
  { mode: 'angle',     label: 'Angle',     icon: '∠' },
  { mode: 'area',      label: 'Area',      icon: '▭' },
  { mode: 'volume',    label: 'Volume',    icon: '📦' },
  { mode: 'perimeter', label: 'Perimeter', icon: '🔲' },
];

const MeasurementControls: React.FC = () => {
  const dispatch = useAppDispatch();
  const prefs = useAppSelector(selectPreferences);
  const isARActive = useAppSelector(selectIsARActive);
  const { active, begin, cancel, finishPolygon } = useMeasurement();

  if (!isARActive) return null;

  const isPolygonMode =
    active?.mode === 'area' ||
    active?.mode === 'volume' ||
    active?.mode === 'perimeter';

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: '12px 16px 24px',
        background: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent)',
        backdropFilter: 'blur(4px)',
      }}
    >
      {/* ── Mode selector ── */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
        {MODES.map(({ mode, label, icon }) => (
          <button
            key={mode}
            onClick={() => begin(mode)}
            style={{
              flex: '0 0 auto',
              padding: '8px 14px',
              borderRadius: 10,
              border: '2px solid',
              borderColor: active?.mode === mode ? '#4f46e5' : 'rgba(255,255,255,0.2)',
              background: active?.mode === mode ? '#4f46e5' : 'rgba(255,255,255,0.08)',
              color: '#fff',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s',
            }}
          >
            <span>{icon}</span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* ── Action row ── */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {/* Unit picker */}
        <select
          value={prefs.unit}
          onChange={(e) => dispatch(setUnit(e.target.value as MeasurementUnit))}
          style={{
            padding: '8px 12px',
            borderRadius: 10,
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(255,255,255,0.1)',
            color: '#fff',
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          {ALL_UNITS.map((u) => (
            <option key={u} value={u} style={{ color: '#000' }}>
              {u}
            </option>
          ))}
        </select>

        {/* Toggle snap */}
        <button
          onClick={() => dispatch(setSnapToEdge(!prefs.snapToEdge))}
          title="Snap to edge"
          style={toggleStyle(prefs.snapToEdge)}
        >
          🧲 Snap
        </button>

        {/* Toggle grid */}
        <button
          onClick={() => dispatch(setShowGrid(!prefs.showGrid))}
          title="Show grid"
          style={toggleStyle(prefs.showGrid)}
        >
          #️⃣ Grid
        </button>

        {/* Finish polygon (area / perimeter / volume only) */}
        {isPolygonMode && active!.points.length >= 3 && (
          <button
            onClick={finishPolygon}
            style={{
              marginLeft: 'auto',
              padding: '8px 16px',
              borderRadius: 10,
              border: 'none',
              background: '#22c55e',
              color: '#fff',
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ✓ Done
          </button>
        )}

        {/* Cancel active measurement */}
        {active && (
          <button
            onClick={cancel}
            style={{
              marginLeft: isPolygonMode ? 4 : 'auto',
              padding: '8px 16px',
              borderRadius: 10,
              border: 'none',
              background: 'rgba(239,68,68,0.7)',
              color: '#fff',
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ✕ Cancel
          </button>
        )}
      </div>

      {/* ── Instruction hint ── */}
      {active && (
        <p
          style={{
            textAlign: 'center',
            color: 'rgba(255,255,255,0.7)',
            fontSize: 13,
            margin: 0,
          }}
        >
          {getHint(active.mode, active.points.length)}
        </p>
      )}
    </div>
  );
};

// Helper: toggle button style
function toggleStyle(active: boolean): React.CSSProperties {
  return {
    padding: '8px 12px',
    borderRadius: 10,
    border: '1px solid',
    borderColor: active ? '#4f46e5' : 'rgba(255,255,255,0.2)',
    background: active ? 'rgba(79,70,229,0.3)' : 'rgba(255,255,255,0.08)',
    color: '#fff',
    fontSize: 13,
    cursor: 'pointer',
  };
}

// Helper: instruction text
function getHint(mode: MeasurementMode, pointCount: number): string {
  if (mode === 'distance' || mode === 'height') {
    return pointCount === 0
      ? 'Tap to place the first point'
      : 'Tap to place the second point';
  }
  if (mode === 'angle') {
    const hints = [
      'Tap to place the start point',
      'Tap to place the vertex (middle point)',
      'Tap to place the end point',
    ];
    return hints[pointCount] ?? 'Measuring…';
  }
  if (mode === 'area' || mode === 'perimeter' || mode === 'volume') {
    if (pointCount < 3) return `Tap to place point ${pointCount + 1} (need 3 minimum)`;
    return `${pointCount} points — tap ✓ Done to finish`;
  }
  return 'Tap to place a point';
}

export default MeasurementControls;
