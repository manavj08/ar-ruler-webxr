// ============================================================
// StatusBar Component
// Top bar showing AR session status and error messages.
// ============================================================

import React from 'react';
import { useAppSelector } from '../hooks/useTypedRedux';
import {
  selectIsARActive,
  selectHitTestSupported,
  selectError,
} from '../store/measurementSlice';

const StatusBar: React.FC = () => {
  const isARActive = useAppSelector(selectIsARActive);
  const hitTestSupported = useAppSelector(selectHitTestSupported);
  const error = useAppSelector(selectError);

  if (error) {
    return (
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 30,
          padding: '12px 20px',
          background: 'rgba(239,68,68,0.9)',
          color: '#fff',
          fontSize: 14,
          fontWeight: 500,
          textAlign: 'center',
          backdropFilter: 'blur(8px)',
        }}
      >
        ⚠ {error}
      </div>
    );
  }

  if (!isARActive) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 30,
        padding: '10px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)',
      }}
    >
      {/* AR active indicator */}
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: '#22c55e',
          boxShadow: '0 0 6px #22c55e',
          display: 'inline-block',
        }}
      />
      <span style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>AR Active</span>

      {hitTestSupported && (
        <span
          style={{
            marginLeft: 4,
            padding: '2px 8px',
            borderRadius: 20,
            background: 'rgba(79,70,229,0.4)',
            color: '#c4c0ff',
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          Hit-Test ✓
        </span>
      )}

      {/* Tap instruction */}
      <span style={{ marginLeft: 'auto', color: 'rgba(255,255,255,0.55)', fontSize: 12 }}>
        Tap surface to measure
      </span>
    </div>
  );
};

export default StatusBar;
