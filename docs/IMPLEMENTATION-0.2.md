# LIFE OS 0.2 — implementation status

This release expands the local MVP with working REST foundations. It is not yet a production service and the desktop/mobile folders are integration specifications, not compiled native applications.

## Implemented API modules

| System | Routes |
|---|---|
| Character profile | `GET /api/state`, `PUT /api/character` |
| World context & fact checks | `POST /api/context`, `PATCH /api/context/:id` |
| Time & offline catch-up | `POST /api/simulate`; server startup/minute catch-up |
| AI provider adapter | `POST /api/ai/decide`, `POST /api/ai/execute` |
| Memory | `GET/POST /api/memory` |
| Chirp-like feed | `GET/POST /api/posts`, `POST /api/posts/:id/interact` |
| Stories & video metadata | `GET/POST /api/stories`, `GET/POST /api/videos` |
| Chat | `GET/POST /api/conversations`, `GET/POST /api/messages` |
| Email | `GET/POST /api/emails` |
| Notifications | `GET /api/notifications`, read endpoints |
| Relationships | `GET/POST /api/relationships`, interaction endpoint |
| Organizations & sponsorships | `GET/POST /api/organizations`, `GET/POST/PATCH /api/contracts` |
| Wallet | `GET/POST /api/wallet/transactions` |
| Shared worlds | `GET/PATCH /api/world`, invite and member endpoints |
| Authentication | local register/login endpoints |
| Calendar | `GET/POST /api/calendar` |

## Run locally

```bash
npm install
npm run dev
```

If PowerShell blocks `npm.ps1`, run `npm.cmd install` and `npm.cmd run dev`, or use Command Prompt.

API health: `http://localhost:4000/api/health`.

## Optional AI

Copy `.env.example` to `.env` and set `AI_BASE_URL`, `AI_API_KEY`, and `AI_MODEL` to an OpenAI-compatible provider. The key is read by the server only. Never place it in the web client. With no provider configured, `/api/ai/decide` returns a deterministic safe fallback; this is not an AI character brain.

## Persistence and offline time

The local prototype stores state in `apps/api/data/world.json` (created at runtime). On server startup and every minute, elapsed wall-clock time is converted to simulated days using `world.speed`. The API process must be running for minute-by-minute background work, but catch-up is applied when it restarts. This is a development simulation, not a reliable hosted scheduler.

## Important production gaps

- Local JSON storage is single-process and not safe for concurrent production writes. Migrate to PostgreSQL using `infrastructure/database/schema.sql`.
- The local auth flow is a development scaffold, not hardened identity infrastructure. Replace it with OIDC/passkeys, secure cookie sessions, CSRF protections, email verification, password reset, rate limiting and audit logging.
- World membership routes need strict per-world authorization and role checks before internet deployment. The prototype uses a demo identity if no token is supplied.
- Media URLs are metadata only; production needs signed object-storage uploads, content scanning, quotas and CDN delivery.
- AI output is untrusted. Add schema validation, policy checks, budget limits, prompt-injection defenses and transaction boundaries before allowing autonomous actions.
- Multiplayer needs authoritative world-scoped event streaming (WebSocket), conflict resolution, idempotent event processing and transactional persistence.
- Native mobile and desktop shells are documented in `apps/mobile` and `apps/desktop`; they are not represented as finished binaries.

## Smoke test checklist

1. `GET /api/health` returns `ok: true`.
2. `GET /api/state` returns a world and character.
3. `POST /api/context` with a rumor creates an `unverified` item and a feed post.
4. `PATCH /api/context/:id` with `confirmed` changes the status and creates a fact-check post.
5. `POST /api/simulate` with `{ "days": 2 }` advances the world and creates sector-specific posts.
6. Create a relationship, interact with it, and confirm affinity/trust change.
7. Create an organization and contract; accept or reject the offer.
8. Send a message and email; confirm notifications are created.
9. Stop the API for more than a simulated day, restart, and check `/api/state` for catch-up (set `world.speed` higher to test sooner).
10. Register/login and verify the returned token is accepted by protected routes.
