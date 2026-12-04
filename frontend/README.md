# Dishr frontend

React and Vite interface for the Dishr FastAPI project.

## Run locally

From this directory, use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173). If the catalog API is unavailable, Dishr opens a sample Halifax deck. Demo swipes and bookmarks stay in your browser and are separate from your Dishr account. Use **Connect to API** in the footer to retry after starting the backend.

## Connect the backend

1. Start the existing FastAPI app from the project root with `python -m uvicorn main:app --port 8003`. It needs the project's MySQL database and backend environment settings.
2. The dev server forwards `/api/*` to `http://127.0.0.1:8003`. For another local address, copy `.env.example` to `.env` in this directory and edit `DISHR_API_TARGET`.
3. Register a customer in the app or sign in with an existing account. Owners use **Restaurant owners** in the footer with a backend-provisioned owner account. The test promotion requires `ENABLE_TEST_PROMOTIONS=true` in the backend.

## Production build

```sh
npm run build
```

Deploy `dist/` and route same-origin `/api/*` traffic to FastAPI, stripping the `/api` prefix. For a separate API origin, set `VITE_API_BASE_URL` before building and configure FastAPI CORS for the frontend origin.

Sample photographs are from Unsplash and illustrate the demo menu.
