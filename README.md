# AgroVision

AgroVision is a production-style full stack web platform for smart agriculture and precision farming. It combines JWT authentication, refresh-token sessions, persisted app data, operational dashboards, weather intelligence, market forecasting, supply chain visibility, AI-style recommendations, and multilingual support in a modern SaaS-style interface.

## Stack

- Frontend: Angular 19 standalone components, lazy-loaded routes, RxJS, responsive dashboard UI
- Backend: Node.js, Express, JWT auth, bcrypt password hashing, WebSocket live updates, MVC-style structure
- Persistence: file-backed JSON storage for local development and demos
- Data integrations:
  - Weather: OpenWeather when `OPENWEATHER_API_KEY` is provided, otherwise simulated fallback
  - Map view: OpenStreetMap embed
  - Market trends: trend-engine fallback that can be swapped with a live commodity API

## Folder structure

```text
AgroVision/
├── apps/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── config/
│   │   │   ├── controllers/
│   │   │   ├── data/
│   │   │   ├── middleware/
│   │   │   ├── models/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   ├── utils/
│   │   │   ├── app.js
│   │   │   └── server.js
│   │   └── package.json
│   └── frontend/
│       ├── src/
│       │   ├── app/
│       │   │   ├── core/
│       │   │   ├── features/
│       │   │   └── shared/
│       │   ├── assets/i18n/
│       │   ├── index.html
│       │   ├── main.ts
│       │   └── styles.css
│       └── package.json
├── docs/
├── .env.example
├── docker-compose.yml
└── package.json
```

## Features included

- JWT-based registration and login
- refresh token rotation
- Role support for `farmer`, `admin`, and `supplier`
- Password hashing with `bcryptjs`
- Session tracking with persistence
- Request validation and lightweight rate limiting
- Weather-based crop health detection
- Supply chain and shipment monitoring
- Market trend forecasting and sell-window recommendations
- Farm profile and historical performance
- Smart map page
- Soil health scoring and fertilizer guidance
- AI chatbot endpoint and UI
- Inventory module
- Analytics widgets
- Live advisory updates via WebSocket
- English, Hindi, and Marathi translation scaffolding

## How to run AgroVision locally

### 1. Recommended environment

- Node.js `22 LTS` is recommended
- npm `10+`
- keep the project in a normal local folder if possible

Important:
If you run this project directly inside OneDrive on Windows, Angular dependency installation can fail with `esbuild` errors. If that happens, move the project to a plain path such as:

```text
C:\Projects\AgroVision
```

### 2. Create environment file

Copy `.env.example` to `.env`

```bash
copy .env.example .env
```

### 3. Install dependencies

From the project root:

```bash
npm install
```

### 4. Start both apps

From the project root:

```bash
npm run dev
```

### 5. Open the app

- Frontend: `http://localhost:4200`
- Backend API: `http://localhost:4000`
- Health check: `http://localhost:4000/health`

### 6. Demo login

- Email: `farmer@agrovision.app`
- Password: `password123`

You can also use:

- `admin@agrovision.app`
- `supplier@agrovision.app`

## Environment variables

See [.env.example](/c:/Users/DELL/OneDrive/Desktop/Agro-Vision/.env.example).

## Useful commands

Run both frontend and backend:

```bash
npm run dev
```

Run only the backend:

```bash
npm run dev --workspace @agrovision/backend
```

Run only the frontend:

```bash
npm run dev --workspace @agrovision/frontend
```

## Notes for real production rollout

- Replace local JSON persistence with PostgreSQL or MongoDB
- Swap the market fallback service with a live agricultural commodity API
- Add request validation with `zod` or `joi`
- Add email verification, password reset, audit logs, and stricter IP/device session controls
- Replace the embedded map with a full Leaflet or Google Maps integration plus geospatial overlays

## Troubleshooting

### `npm install` fails with `esbuild` on Windows

Try these in order:

1. Move the project out of OneDrive
2. Use Node `22 LTS` instead of Node `24`
3. Delete `node_modules` and reinstall

### Frontend cannot reach backend

Check that:

1. backend is running on `http://localhost:4000`
2. frontend is running on `http://localhost:4200`
3. `FRONTEND_URL` in `.env` matches the frontend URL
