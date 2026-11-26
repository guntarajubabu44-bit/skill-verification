# Frontend scaffold

The app is a Vite + React + TypeScript workspace. It is intentionally limited to the design system and shared infrastructure; product feature screens are not included.

## Run it

```powershell
Copy-Item .env.example .env.local
npm ci
npm run dev
```

Open `http://localhost:5173/dev/ui` for the component catalogue. The frontend expects the backend at `VITE_API_URL` and its Socket.IO server at `VITE_SOCKET_URL`.

## Development mocks

The MSW worker is generated at `public/mockServiceWorker.js`. Set `VITE_ENABLE_MOCKS=true` in `.env.local` to enable the demo `GET /demo/status` handler in development. Tests use the same handlers through MSW’s Node server.

## Checks

```powershell
npm run build
npm test
npm run lint
npm run format:check
```

Husky and lint-staged are configured for the pre-commit hook. Run `npm install` after the workspace has a Git repository so Husky can install the hook.
