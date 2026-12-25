// ============================================================
// App Root Component
// ============================================================

import React from 'react';
import ARScene from './components/ARScene';
import MeasurementControls from './components/MeasurementControls';
import MeasurementDisplay from './components/MeasurementDisplay';
import StatusBar from './components/StatusBar';
import WebXRNotSupported from './components/WebXRNotSupported';

const App: React.FC = () => {
  return (
    <div
      style={{
        width: '100dvw',
        height: '100dvh',
        overflow: 'hidden',
        background: '#0a0a0a',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Graceful fallback for unsupported devices */}
      <WebXRNotSupported />

      {/* Three.js / WebXR canvas */}
      <ARScene />

      {/* Overlay UI (hidden until AR session starts) */}
      <StatusBar />
      <MeasurementDisplay />
      <MeasurementControls />
    </div>
  );
};

export default App;
