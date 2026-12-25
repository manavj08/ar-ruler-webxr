# AR Ruler (WebXR)

Browser-based Augmented Reality measurement application built with **React 18**, **TypeScript**, **Three.js**, **Redux Toolkit**, and the **WebXR Device API**.

See `ar-ruler-webapp/README.md` and `ar-ruler-webapp/SETUP_GUIDE.md` for full setup instructions. Local self-signed HTTPS certificates (required by WebXR on mobile/LAN testing) are intentionally excluded via `.gitignore` — generate your own under `certs/` using `mkcert` or `openssl` before starting the Vite dev server.