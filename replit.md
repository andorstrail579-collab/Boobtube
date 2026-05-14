# Twin Peaks — 18+ Photo Community

A dark-premium adult photo community where members submit, vote on, and discover weekly winning photos. Includes age-gating, a live leaderboard, and a moderation dashboard.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `ADMIN_SECRET` — Admin dashboard password (set in Replit secrets)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: Single-file HTML with Tailwind CSS (CDN) + Alpine.js + Lucide icons

## Where things live

- `index.html` — Main community page (age gate, hero, masonry grid, upload modal)
- `admin.html` — Moderation dashboard (requires ADMIN_SECRET)
- `lib/db/src/schema/posts.ts` — Posts table schema
- `lib/db/src/schema/votes.ts` — Votes table (deduplication by IP)
- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `artifacts/api-server/src/routes/posts.ts` — Post/vote/report endpoints
- `artifacts/api-server/src/routes/leaderboard.ts` — Weekly leaderboard
- `artifacts/api-server/src/routes/admin.ts` — Admin moderation endpoints

## Architecture decisions

- **IP-based vote deduplication**: The server extracts the real client IP from `X-Forwarded-For` and uses it as the dedup key stored in the `votes` table. Client-provided tokens are ignored entirely.
- **Admin auth via header**: Admin endpoints check `x-admin-key` header against `ADMIN_SECRET` env var. No session system needed for a simple dashboard.
- **Single-file frontend**: `index.html` and `admin.html` are self-contained files using CDN-hosted Tailwind, Alpine.js, and Lucide. No build step required — drag-and-drop to Netlify.
- **Contract-first API**: All endpoints are defined in `openapi.yaml` first; Zod schemas and React Query hooks are generated from it.
- **Weekly winner**: The leaderboard endpoint filters by the current ISO week string (e.g. `2026-W20`) and returns rank-ordered results.

## Product

- **Age gate**: Full-screen modal on every page load; verified state stored in `sessionStorage`.
- **Community grid**: Masonry layout of all submissions, sortable by Top Rated / Newest.
- **Weekly Winner hero**: The top-voted post of the current week shown in a gold-framed showcase.
- **Voting**: One vote per IP address per post, enforced server-side.
- **Reporting**: Any visitor can flag a post; flagged posts appear in the admin queue.
- **Upload**: Modal with author handle, caption, file picker, and consent checkbox. Ready for Cloudinary or S3 integration.
- **Moderation dashboard** (`/admin.html`): Password-gated, shows flagged posts with Approve and Delete actions.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after editing `openapi.yaml`.
- Always run `pnpm --filter @workspace/db run push` after editing schema files.
- `ADMIN_SECRET` must be set in Replit secrets for the admin dashboard to work.
- Do not add leaf workspace packages to the root `tsconfig.json` references.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
