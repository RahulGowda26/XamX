# XamX Frontend

The XamX browser application is built with React, TypeScript, Vite, and Tailwind CSS. The root [README](../README.md) contains the product overview, screenshots, setup instructions, runtime-mode notes, and security limitations.

## Development

```bash
npm ci
cp .env.example .env.local   # optional; mock mode is the default
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Use **Demo Account Directory** on the sign-in screen to see the synthetic demo accounts.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Playwright uses installed system Chrome when available; otherwise install Chromium with `npx playwright install chromium`.

## Runtime configuration

Development defaults are documented in `.env.example`. The application defaults to synthetic mock data. Live deployments require the API services and host-provided runtime configuration described in [`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md); a frontend environment flag by itself does not make a deployment production-ready.
