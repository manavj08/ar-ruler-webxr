# AR Ruler — Developer Setup & Deployment Guide

This guide covers advanced topics: local HTTPS setup, environment configuration, and deploying to production hosting providers.

---

## Table of Contents

1. [Local HTTPS Setup (Required for WebXR)](#local-https-setup)
2. [Environment Variables](#environment-variables)
3. [TypeScript Configuration Notes](#typescript-configuration-notes)
4. [Deploying to Vercel](#deploying-to-vercel)
5. [Deploying to Netlify](#deploying-to-netlify)
6. [Deploying to GitHub Pages](#deploying-to-github-pages)
7. [Self-Hosted with NGINX](#self-hosted-with-nginx)
8. [SSL Certificate Setup](#ssl-certificate-setup)
9. [PWA / Add to Home Screen](#pwa--add-to-home-screen)
10. [Performance Tuning](#performance-tuning)

---

## Local HTTPS Setup

WebXR's immersive-ar mode **requires HTTPS** on real devices. `localhost` is the only exception (treated as a secure origin by browsers).

### Method 1: mkcert (Recommended for Local Dev)

`mkcert` creates locally-trusted certificates without browser warnings.

```bash
# ── macOS ──
brew install mkcert nss
mkcert -install

# ── Ubuntu / Debian ──
sudo apt install libnss3-tools
curl -JLO "https://dl.filippo.io/mkcert/latest?for=linux/amd64"
chmod +x mkcert-v*-linux-amd64
sudo mv mkcert-v*-linux-amd64 /usr/local/bin/mkcert
mkcert -install

# ── Windows (PowerShell as Admin) ──
choco install mkcert
mkcert -install
```

Generate a certificate for your local IP:

```bash
# Find your LAN IP first
ipconfig    # Windows
ifconfig    # macOS / Linux

# Generate cert (replace 192.168.1.x with your IP)
mkdir certs
mkcert -key-file certs/key.pem -cert-file certs/cert.pem localhost 127.0.0.1 192.168.1.x
```

Update `vite.config.ts` to use the certificate:

```typescript
import fs from 'fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    https: {
      key: fs.readFileSync('./certs/key.pem'),
      cert: fs.readFileSync('./certs/cert.pem'),
    },
    host: true,
    port: 5173,
  },
})
```

Start the dev server:

```bash
npm run dev
# Open https://192.168.1.x:5173 on your phone
```

### Method 2: ngrok Tunnel

ngrok creates a public HTTPS URL that proxies to your local server. No certificate management needed.

```bash
# Install: https://ngrok.com/download

# Terminal 1 — start dev server (HTTP is fine locally)
npm run dev

# Terminal 2 — create HTTPS tunnel
ngrok http 5173
```

ngrok prints something like:

```
Forwarding  https://a1b2c3d4.ngrok.io -> http://localhost:5173
```

Open the `https://` URL on your phone.

**Free tier limitations:** Sessions expire after 8 hours, and the URL changes each restart. For persistent testing, consider a paid ngrok plan or Cloudflare Tunnel (free).

### Method 3: Cloudflare Tunnel (Free & Persistent)

```bash
# Install cloudflared
brew install cloudflare/cloudflare/cloudflared   # macOS
# See https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/

# Start tunnel
cloudflared tunnel --url http://localhost:5173
```

---

## Environment Variables

Create a `.env` file in the project root for environment-specific configuration:

```env
# .env.local  (not committed to git)
VITE_APP_TITLE=AR Ruler
VITE_ENABLE_DEBUG=false
```

Access in code:

```typescript
const title = import.meta.env.VITE_APP_TITLE
```

All Vite env variables must be prefixed with `VITE_` to be exposed to the client bundle.

---

## TypeScript Configuration Notes

The project uses two tsconfig files:

| File | Purpose |
|---|---|
| `tsconfig.json` | Compiles `src/` — strict mode, React JSX |
| `tsconfig.node.json` | Compiles `vite.config.ts` — CommonJS, no DOM |

### Adding Path Aliases

To use `@/components/...` instead of `../../components/...`:

`tsconfig.json` (already configured):
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  }
}
```

`vite.config.ts`:
```typescript
import path from 'path'

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') }
  }
})
```

---

## Deploying to Vercel

Vercel is the easiest option — automatic HTTPS, zero config.

### Via Vercel CLI

```bash
npm install -g vercel
vercel login
vercel --prod
```

Vercel auto-detects Vite and sets build command to `vite build` with output directory `dist`.

### Via GitHub Integration

1. Push your project to a GitHub repository
2. Go to [vercel.com](https://vercel.com) → **New Project**
3. Import your GitHub repo
4. Vercel auto-detects Vite settings — click **Deploy**
5. Your app is live at `https://your-project.vercel.app`

### Custom Domain

In Vercel dashboard → your project → **Settings → Domains** → add your domain.

---

## Deploying to Netlify

### Via Netlify CLI

```bash
npm install -g netlify-cli
netlify login

# Build first
npm run build

# Deploy
netlify deploy --prod --dir=dist
```

### Via Netlify UI (Drag & Drop)

```bash
npm run build
```

Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Deploy manually** → drag the `dist/` folder.

### netlify.toml (Recommended)

Create `netlify.toml` in the project root:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    Permissions-Policy = "camera=(), xr-spatial-tracking=()"
    Cross-Origin-Embedder-Policy = "require-corp"
    Cross-Origin-Opener-Policy = "same-origin"
```

Push to GitHub and connect to Netlify for automatic deployments on every push.

---

## Deploying to GitHub Pages

```bash
npm install --save-dev gh-pages
```

Add to `package.json` scripts:

```json
{
  "scripts": {
    "deploy": "npm run build && gh-pages -d dist"
  }
}
```

Update `vite.config.ts` with the repo base path:

```typescript
export default defineConfig({
  base: '/your-repo-name/',   // replace with your repo name
  // ...
})
```

Deploy:

```bash
npm run deploy
```

Your app will be live at `https://yourusername.github.io/your-repo-name/`.

**Note:** GitHub Pages provides HTTPS automatically, which is required for WebXR.

---

## Self-Hosted with NGINX

### Build the App

```bash
npm run build
# Files are in dist/
```

### NGINX Configuration

```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate     /etc/ssl/certs/your-domain.crt;
    ssl_certificate_key /etc/ssl/private/your-domain.key;

    root /var/www/ar-ruler/dist;
    index index.html;

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Security headers for WebXR
    add_header Permissions-Policy "camera=(), xr-spatial-tracking=()";
    add_header Cross-Origin-Embedder-Policy "require-corp";
    add_header Cross-Origin-Opener-Policy "same-origin";

    # Cache static assets
    location ~* \.(js|css|png|svg|ico|woff2?)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}

# Redirect HTTP → HTTPS
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$host$request_uri;
}
```

---

## SSL Certificate Setup

### Let's Encrypt (Free, Production)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx   # Ubuntu
brew install certbot                               # macOS

# Obtain certificate
sudo certbot --nginx -d your-domain.com

# Auto-renew (added automatically by certbot)
sudo systemctl enable certbot.timer
```

### Self-Signed (Development Only)

```bash
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout certs/key.pem \
  -out certs/cert.pem \
  -subj "/CN=localhost"
```

Self-signed certs cause browser warnings. For mobile testing, use mkcert (see above) instead.

---

## PWA / Add to Home Screen

To make the app installable as a Progressive Web App:

### 1. Add a Web App Manifest

Create `public/manifest.json`:

```json
{
  "name": "AR Ruler",
  "short_name": "AR Ruler",
  "description": "WebXR measurement tool",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0a0a0a",
  "theme_color": "#4f46e5",
  "icons": [
    { "src": "/ruler-icon.svg", "sizes": "any", "type": "image/svg+xml" }
  ]
}
```

### 2. Link the Manifest in index.html

```html
<link rel="manifest" href="/manifest.json" />
```

### 3. Add a Service Worker (Optional)

For offline support, use the `vite-plugin-pwa` package:

```bash
npm install --save-dev vite-plugin-pwa
```

`vite.config.ts`:

```typescript
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({ registerType: 'autoUpdate' })
  ],
})
```

---

## Performance Tuning

### Bundle Size

Check bundle size after build:

```bash
npm run build
# Look for large chunks in the terminal output
```

Three.js is the largest dependency (~600 KB minified). Tree-shake unused modules:

```typescript
// Instead of:
import * as THREE from 'three'

// Import only what you need:
import { WebGLRenderer, Scene, PerspectiveCamera, Mesh } from 'three'
```

### Frame Rate

WebXR targets 60 fps. To avoid jank:

- Keep `onFrame` callbacks fast (< 5 ms)
- Use `BufferGeometry` instead of legacy `Geometry`
- Reuse `THREE.Vector3` objects instead of creating new ones per frame
- Dispose of unused geometries and materials: `geometry.dispose(); material.dispose()`

### Memory

Dispose Three.js objects when measurements are deleted:

```typescript
scene.remove(mesh)
mesh.geometry.dispose()
if (mesh.material instanceof THREE.Material) {
  mesh.material.dispose()
}
```

---

*For general usage instructions, see [README.md](README.md).*
