// ============================================================
// WebXRNotSupported Component
// Shown when the device / browser can't run immersive-ar.
// ============================================================

import React, { useEffect, useState } from 'react';

const WebXRNotSupported: React.FC = () => {
  const [supported, setSupported] = useState<boolean | null>(null);

  useEffect(() => {
    if (!navigator.xr) {
      setSupported(false);
      return;
    }
    navigator.xr
      .isSessionSupported('immersive-ar')
      .then(setSupported)
      .catch(() => setSupported(false));
  }, []);

  // Still checking
  if (supported === null) return null;
  // Supported — render nothing (ARScene handles everything)
  if (supported) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: '#0a0a0a',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
        color: '#fff',
        textAlign: 'center',
        gap: 16,
        zIndex: 100,
      }}
    >
      <div style={{ fontSize: 56 }}>📐</div>
      <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>AR Not Supported</h1>
      <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.65)', maxWidth: 340, margin: 0, lineHeight: 1.6 }}>
        This app requires WebXR with <strong>immersive-ar</strong> support.
      </p>

      <div
        style={{
          background: 'rgba(255,255,255,0.05)',
          borderRadius: 16,
          padding: '20px 24px',
          width: '100%',
          maxWidth: 360,
          textAlign: 'left',
        }}
      >
        <p style={{ margin: '0 0 12px', fontWeight: 600, fontSize: 14 }}>Requirements:</p>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, color: 'rgba(255,255,255,0.65)', lineHeight: 2 }}>
          <li>Android 8.0+ with Google Play Services for AR</li>
          <li>iOS 14.0+ with Safari (limited AR support)</li>
          <li>Chrome 90+ or Edge 90+</li>
          <li><strong>HTTPS</strong> is required for WebXR on mobile</li>
          <li>Camera & motion sensor permissions</li>
        </ul>
      </div>

      <a
        href="https://immersiveweb.dev/"
        target="_blank"
        rel="noopener noreferrer"
        style={{ color: '#818cf8', fontSize: 14 }}
      >
        Check WebXR device compatibility →
      </a>
    </div>
  );
};

export default WebXRNotSupported;
