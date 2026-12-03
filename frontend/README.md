# İmece frontend

React (Vite) interface for the İmece volunteering platform. It talks to the Spring Boot API in
`../backend` and has no data of its own.

## Requirements

- Node.js 20 or newer (developed with Node 24)
- The backend running, by default on `http://localhost:8080`

## Run locally

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The backend must allow this origin in `CORS_ALLOWED_ORIGINS`
(the local default already does).

## Configuration

| Variable       | Default                 | Meaning                                  |
|----------------|-------------------------|------------------------------------------|
| `VITE_API_URL` | `http://localhost:8080` | Base address of the backend API          |

Vite reads the variable at build time, so set it before `npm run build`, for example in a
`.env.production` file:

```
VITE_API_URL=https://api.example.com
```

## Build for production

```bash
npm run build
```

The static files are written to `dist/`. Serve them from any static host; every unknown path must
fall back to `index.html`, because routing happens in the browser.

## Other commands

- `npm run preview` serves the built `dist/` folder locally.
- `npm run lint` runs oxlint.

## Layout

```
src/
  api/         one module per backend area; client.js adds the token and turns errors into ApiError
  auth/        session state (AuthContext), role guard (ProtectedRoute)
  components/  shared pieces: dialogs, status badge, forms, lists
  hooks/       useAsync (load data), usePending (run an action once at a time)
  layouts/     public layout and panel layout
  pages/       public, volunteer, org and admin screens
  styles/      plain CSS, design tokens in tokens.css
```
