# AR Ruler — WebXR Measurement Tool

> A browser-based augmented reality measurement app built with React 18, Three.js, and the WebXR Device API.

![AR Ruler Banner](public/ruler-icon.svg)

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Prerequisites](#prerequisites)
4. [Installation](#installation)
5. [Running the Application](#running-the-application)
6. [Project Structure](#project-structure)
7. [Usage Guide](#usage-guide)
8. [Measurement Modes](#measurement-modes)
9. [Accuracy Indicators](#accuracy-indicators)
10. [Troubleshooting](#troubleshooting)
11. [Browser Compatibility](#browser-compatibility)

---

## Overview

AR Ruler uses your device's camera and motion sensors to overlay measurement tools onto the real world. Point your camera at any surface — floors, walls, furniture, or objects — and tap to place measurement anchors. The app calculates distances, heights, angles, areas, volumes, and perimeters in real time using WebXR hit-testing.

---

## Features

| Feature | Description |
|---|---|
| Distance | Straight-line distance between two points |
| Height | Vertical distance between two points |
| Angle | Interior angle defined by three points |
| Area | Multi-point polygon surface area |
| Volume | Bounding-box volume estimate |
| Perimeter | Closed polygon perimeter |
| Snap-to-edge | Magnetic snapping to existing anchor points |
| Unit conversion | mm, cm, m, inches, feet |
| Grid overlay | Reference grid aligned to detected surfaces |
| Accuracy indicators | Colour-coded confidence (green → red) |
| Measurement history | Saved measurements with editable labels |

---

## Prerequisites

### Node.js & Package Manager

- **Node.js** version **16.0 or higher** (18 LTS recommended)
- **npm** 8+ (ships with Node 16+) **or** Yarn 1.22+

Check your versions:

```bash
node --version   # should print v16.x.x or higher
npm --version    # should print 8.x.x or higher
```

Download Node.js from [nodejs.org](https://nodejs.org/).

### Browser Requirements

| Browser | Minimum Version | Notes |
|---|---|---|
| Chrome (Android) | 90+ | Best WebXR support |
| Edge (Android) | 90+ | Full support |
| Samsung Internet | 16+ | Full support |
| Safari (iOS) | 15.4+ | Limited AR; requires iOS 15.4+ |
| Firefox | 90+ | Desktop only; AR limited |
| Chrome (Desktop) | 90+ | Simulation mode only |

### Device Requirements

- **Android**: Android 8.0 (Oreo) or higher with **Google Play Services for AR** (ARCore) installed
- **iOS**: iPhone 6s / iPad (5th gen) or newer running iOS 14.0+
- **Camera**: Rear-facing camera with autofocus
- **Sensors**: Accelerometer, gyroscope, and magnetometer
- **Connection**: HTTPS is mandatory for WebXR on real devices (see [SETUP_GUIDE.md](SETUP_GUIDE.md))

### Google Play Services for AR (Android only)

Most modern Android phones have ARCore pre-installed. To check or install:

1. Open [Play Services for AR](https://play.google.com/store/apps/details?id=com.google.ar.core) on Google Play
2. Tap **Update** or **Install**

Verify your device is compatible: [https://developers.google.com/ar/devices](https://developers.google.com/ar/devices)

### WebXR Support Check

Open your device browser and visit:

```
https://immersiveweb.dev/
```

Look for a green ✓ next to **immersive-ar** in the WebXR samples table.

---

## Installation

### 1. Clone or Extract the Project

If you received this as a zip file:

```bash
# Extract the zip
unzip ar-ruler-webapp.zip
cd ar-ruler-webapp
```

Or clone from a repository:

```bash
git clone <repository-url>
cd ar-ruler-webapp
```

### 2. Install Dependencies

```bash
npm install
```

This installs all dependencies listed in `package.json`, including React 18, Three.js, Redux Toolkit, and Vite.

Using Yarn:

```bash
yarn install
```

The install typically takes 30–90 seconds depending on your connection speed.

---

## Running the Application

### Development Mode

```bash
npm run dev
```

Or with Yarn:

```bash
yarn dev
```

Vite starts a local dev server. Expected output:

```
  VITE v5.x.x  ready in 400 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
  ➜  press h + enter to show help
```

Open `http://localhost:5173` in your desktop browser to verify the UI loads.

### Testing on a Mobile Device (Required for AR)

WebXR requires a real mobile device. Since HTTPS is required, you have two options:

#### Option A: Local network with mkcert (Recommended)

```bash
# Install mkcert
brew install mkcert          # macOS
choco install mkcert         # Windows
sudo apt install mkcert      # Ubuntu

# Create and trust a local certificate
mkcert -install
mkcert localhost 192.168.x.x  # replace with your machine's LAN IP

# Start Vite with HTTPS
npx vite --https --host
```

Then open `https://192.168.x.x:5173` on your phone (connected to the same Wi-Fi).

#### Option B: ngrok tunnel

```bash
# Install ngrok: https://ngrok.com/download
# In terminal 1 — start dev server
npm run dev

# In terminal 2 — expose via HTTPS tunnel
ngrok http 5173
```

ngrok prints a public HTTPS URL (e.g. `https://abc123.ngrok.io`). Open that URL on your mobile device.

### Production Build

```bash
npm run build
```

Output is placed in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

Starts a local server serving the `dist/` directory at `http://localhost:4173`.

---

## Project Structure

```
ar-ruler-webapp/
├── README.md               # This file
├── SETUP_GUIDE.md          # Deployment and advanced setup
├── package.json            # Dependencies and npm scripts
├── vite.config.ts          # Vite bundler configuration
├── tsconfig.json           # TypeScript compiler options
├── tsconfig.node.json      # TypeScript config for Vite config file
├── index.html              # HTML entry point
├── public/
│   └── ruler-icon.svg      # App favicon / icon
└── src/
    ├── main.tsx            # React app bootstrap + Redux Provider
    ├── App.tsx             # Root layout component
    ├── types/
    │   └── index.ts        # All shared TypeScript interfaces and enums
    ├── store/
    │   ├── index.ts        # Redux store configuration
    │   └── measurementSlice.ts  # All measurement state, actions, selectors
    ├── hooks/
    │   ├── useTypedRedux.ts     # Typed useDispatch / useSelector wrappers
    │   ├── useWebXR.ts          # WebXR session lifecycle & hit-test loop
    │   └── useMeasurement.ts    # Measurement placement & completion logic
    ├── utils/
    │   ├── measurementEngine.ts # Pure math: distance, angle, area, volume
    │   └── unitConverter.ts     # Unit conversion and formatting helpers
    └── components/
        ├── ARScene.tsx           # Three.js canvas + reticle + scene objects
        ├── MeasurementControls.tsx  # Mode selector, unit picker, action buttons
        ├── MeasurementDisplay.tsx   # Live preview + measurement history list
        ├── StatusBar.tsx         # AR session status + error messages
        └── WebXRNotSupported.tsx # Graceful fallback for unsupported devices
```

---

## Usage Guide

### Starting an AR Session

1. Open the app on your mobile device over HTTPS
2. Tap **Start AR Session**
3. Grant **camera** permission when prompted
4. Point your camera at a flat surface (floor, table, wall) and slowly move it to allow surface detection
5. A purple reticle ring appears on the detected surface — you're ready to measure!

### Placing Measurement Points

- **Tap** anywhere on the screen to place a measurement anchor at the reticle position
- The reticle follows your camera in real time
- Anchor points appear as coloured spheres; measurement lines connect them

### Switching Measurement Modes

Use the mode buttons at the bottom of the screen:

| Button | Mode | Points needed |
|---|---|---|
| 📏 Distance | Straight-line distance | 2 |
| 📐 Height | Vertical height | 2 |
| ∠ Angle | Interior angle | 3 |
| ▭ Area | Polygon area | 3+ then tap ✓ Done |
| 📦 Volume | Bounding-box volume | 3+ then tap ✓ Done |
| 🔲 Perimeter | Closed perimeter | 3+ then tap ✓ Done |

### Unit Selection

Tap the unit dropdown (shows current unit, e.g. `cm`) and select from:
`mm`, `cm`, `m`, `in`, `ft`

### Snap-to-Edge

When enabled (🧲 Snap is highlighted), tapping near an existing anchor point will snap the new point to that exact position. Useful for measuring along edges or remeasuring the same reference points.

### Grid Overlay

Toggle the **#️⃣ Grid** button to show/hide a 10×10 reference grid aligned to the detected surface.

### Measurement History

Completed measurements appear in the top-right panel. Tap a measurement name to rename it. Tap **×** to delete an individual measurement. Tap **Clear all** to reset the list.

---

## Measurement Modes

### Distance
Place two anchor points anywhere in 3D space. The Euclidean distance is calculated:
```
d = √((x₂−x₁)² + (y₂−y₁)² + (z₂−z₁)²)
```

### Height
Place two anchor points. Only the vertical (Y-axis) component is reported:
```
h = |y₂ − y₁|
```

### Angle
Place three anchor points. The middle point is the vertex:
```
θ = arccos( (BA · BC) / (|BA| × |BC|) )
```

### Area
Place 3 or more anchor points, then tap **✓ Done**. Uses the 3D cross-product shoelace formula to calculate the polygon area projected onto its best-fit plane.

### Volume
Place 3 or more anchor points defining a box region, then tap **✓ Done**. Reports the axis-aligned bounding-box volume:
```
V = width × height × depth
```

### Perimeter
Place 3 or more anchor points outlining a shape, then tap **✓ Done**. Reports the total length of all edges (the polygon is automatically closed).

---

## Accuracy Indicators

Each anchor point is colour-coded based on the estimated positional error reported by WebXR:

| Colour | Tier | Error |
|---|---|---|
| 🟢 Green | Excellent | < 5 mm |
| 🟡 Yellow | Good | 5 – 15 mm |
| 🟠 Orange | Fair | 15 – 30 mm |
| 🔴 Red | Poor | > 30 mm |

**Tips for better accuracy:**
- Move your camera slowly to give ARCore/ARKit time to map the environment
- Measure on well-lit, textured surfaces (avoid mirrors, glass, or featureless white walls)
- Keep the device steady for a moment before tapping

---

## Troubleshooting

### "AR Not Supported" screen appears

- Confirm you are on HTTPS (not HTTP)
- Update Chrome or your browser to the latest version
- Install/update Google Play Services for AR (Android)
- Check device compatibility: [developers.google.com/ar/devices](https://developers.google.com/ar/devices)

### Camera permission denied

- Open your browser's site settings and enable **Camera** permission
- On iOS, go to **Settings → Safari → Camera → Allow**
- On Android, go to **Settings → Apps → Chrome → Permissions → Camera**

### Reticle doesn't appear on surfaces

- Move the camera slowly in a scanning motion over the surface
- Improve lighting (AR works poorly in very dark or bright environments)
- Avoid reflective, transparent, or featureless surfaces

### WebXR "Failed to start AR session" error

- The page must be served over HTTPS (see [SETUP_GUIDE.md](SETUP_GUIDE.md))
- Ensure no other app is using the camera
- Try closing and reopening the browser tab

### Measurements are inaccurate

- Calibrate your device by slowly moving the camera in a figure-8 pattern
- Measure closer distances for higher accuracy (< 2 m is best)
- Check that surfaces are flat and non-reflective

### App builds but shows blank screen

```bash
# Clear Vite cache and reinstall
rm -rf node_modules .vite dist
npm install
npm run dev
```

---

## Browser Compatibility

| Feature | Chrome Android | Safari iOS | Edge Android | Samsung Internet |
|---|---|---|---|---|
| WebXR Session | ✅ 90+ | ⚠ 15.4+ | ✅ 90+ | ✅ 16+ |
| Hit-Test API | ✅ | ⚠ Limited | ✅ | ✅ |
| Anchors API | ✅ | ❌ | ✅ | ✅ |
| DOM Overlay | ✅ | ❌ | ✅ | ✅ |

⚠ = Partial support; ❌ = Not supported

---

## License

MIT — see [LICENSE](LICENSE) for details.
