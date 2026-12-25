// ============================================================
// MeasurementDisplay Component
// Live measurement preview + history list overlay.
// ============================================================

import React, { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks/useTypedRedux';
import {
  deleteMeasurement,
  updateMeasurementLabel,
  clearHistory,
  selectHistory,
  selectIsARActive,
  selectActiveMeasurement,
  selectPreferences,
} from '../store/measurementSlice';
import { ACCURACY_COLORS } from '../utils/measurementEngine';
import { formatDistance } from '../utils/unitConverter';
import type { MeasurementResult } from '../types';

// ----------------------------------------------------------
// Live preview banner
// ----------------------------------------------------------
const LivePreview: React.FC = () => {
  const active = useAppSelector(selectActiveMeasurement);
  const prefs = useAppSelector(selectPreferences);

  if (!active || active.liveValueMeters === null) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 80,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 20,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(8px)',
        borderRadius: 16,
        padding: '10px 24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        border: '1px solid rgba(255,255,255,0.15)',
      }}
    >
      <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>
        {active.mode}
      </span>
      <span style={{ color: '#fff', fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>
        {formatDistance(active.liveValueMeters, prefs.unit)}
      </span>
    </div>
  );
};

// ----------------------------------------------------------
// Single history row
// ----------------------------------------------------------
const HistoryRow: React.FC<{ measurement: MeasurementResult }> = ({ measurement: m }) => {
  const dispatch = useAppDispatch();
  const prefs = useAppSelector(selectPreferences);
  const [editing, setEditing] = useState(false);
  const [labelValue, setLabelValue] = useState(m.label ?? '');

  const accuracyColor =
    prefs.showAccuracyColors && m.points.length > 0
      ? ACCURACY_COLORS[m.points[0].accuracyTier]
      : '#4f46e5';

  const saveLabel = () => {
    dispatch(updateMeasurementLabel({ id: m.id, label: labelValue }));
    setEditing(false);
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 12px',
        borderRadius: 12,
        background: 'rgba(255,255,255,0.05)',
        border: `1px solid ${accuracyColor}33`,
      }}
    >
      {/* Accuracy indicator dot */}
      <div
        style={{
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: accuracyColor,
          flexShrink: 0,
        }}
      />

      {/* Main info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {editing ? (
          <input
            autoFocus
            value={labelValue}
            onChange={(e) => setLabelValue(e.target.value)}
            onBlur={saveLabel}
            onKeyDown={(e) => e.key === 'Enter' && saveLabel()}
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: 6,
              color: '#fff',
              padding: '2px 6px',
              fontSize: 13,
            }}
          />
        ) : (
          <div
            onClick={() => setEditing(true)}
            style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, cursor: 'text' }}
          >
            {m.label || m.mode.charAt(0).toUpperCase() + m.mode.slice(1)}
          </div>
        )}
        <div style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>
          {m.displayValue}
        </div>
        {m.secondaryValueMeters !== undefined && (
          <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>
            {m.mode === 'area'
              ? `Perimeter: ${formatDistance(m.secondaryValueMeters, m.unit)}`
              : `Area: ${formatDistance(m.secondaryValueMeters, m.unit)}`}
          </div>
        )}
        {m.angleDegrees !== undefined && (
          <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>
            Angle: {m.angleDegrees.toFixed(1)}°
          </div>
        )}
      </div>

      {/* Delete button */}
      <button
        onClick={() => dispatch(deleteMeasurement(m.id))}
        style={{
          background: 'none',
          border: 'none',
          color: 'rgba(255,255,255,0.4)',
          cursor: 'pointer',
          fontSize: 18,
          lineHeight: 1,
          padding: '4px 8px',
        }}
        title="Delete measurement"
      >
        ×
      </button>
    </div>
  );
};

// ----------------------------------------------------------
// Main component
// ----------------------------------------------------------
const MeasurementDisplay: React.FC = () => {
  const dispatch = useAppDispatch();
  const history = useAppSelector(selectHistory);
  const isARActive = useAppSelector(selectIsARActive);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <LivePreview />

      {isARActive && history.length > 0 && (
        <div
          style={{
            position: 'fixed',
            top: 16,
            right: 16,
            zIndex: 20,
            width: 260,
            maxHeight: collapsed ? 48 : 320,
            overflow: 'hidden',
            transition: 'max-height 0.3s ease',
            background: 'rgba(0,0,0,0.75)',
            backdropFilter: 'blur(8px)',
            borderRadius: 16,
            border: '1px solid rgba(255,255,255,0.12)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 14px',
              borderBottom: collapsed ? 'none' : '1px solid rgba(255,255,255,0.08)',
              cursor: 'pointer',
              userSelect: 'none',
            }}
            onClick={() => setCollapsed((c) => !c)}
          >
            <span style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>
              Measurements ({history.length})
            </span>
            <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>
              {collapsed ? '▼' : '▲'}
            </span>
          </div>

          {/* Scrollable list */}
          {!collapsed && (
            <div style={{ overflowY: 'auto', flex: 1, padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {history.map((m) => (
                <HistoryRow key={m.id} measurement={m} />
              ))}
            </div>
          )}

          {/* Clear all */}
          {!collapsed && (
            <button
              onClick={() => dispatch(clearHistory())}
              style={{
                margin: '6px 10px 10px',
                padding: '6px',
                borderRadius: 8,
                border: '1px solid rgba(239,68,68,0.4)',
                background: 'rgba(239,68,68,0.1)',
                color: 'rgba(239,68,68,0.8)',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              Clear all
            </button>
          )}
        </div>
      )}
    </>
  );
};

export default MeasurementDisplay;
