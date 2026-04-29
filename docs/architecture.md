# AgroVision Architecture

## Backend

- `controllers/`: route handlers for auth, dashboard, weather, farms, inventory, market, chatbot, and supply chain
- `services/`: business logic and external API adapters
- `middleware/`: JWT auth, role authorization, error handling
- `models/store.js`: in-memory state for demo and prototype use
- `server.js`: Express HTTP server plus WebSocket server for live alerts

## Frontend

- `core/`: auth, layout, guards, interceptors, shared services
- `features/`: page-level modules for each domain area
- `shared/`: common models and future reusable UI primitives
- lazy-loaded routes keep the initial bundle lean

## Real-time strategy

- `/ws` pushes advisory alerts for dashboard freshness
- dashboard pages use API polling only for load and use sockets for signal updates

## Scalability path

- move the current in-memory store to a database layer
- place weather, market, and alert evaluation into background jobs
- use Redis for session and cache coordination
