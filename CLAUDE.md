# CLAUDE.md

Mimimi: type what they said, get a permanent link to it with every vowel sound turned into a Spanish i, written and
spoken, in Spanish and English.

- Overview, voices and what is stored: `README.md` · Deployment and gitops: `docs/delivery.md`

## Non-negotiables

- **Links are permanent.** `/m/<id>` must keep working, and keep sounding as it did. A change in how things sound
  raises `RECIPE` (`apps/server/src/creations.ts`); a voice's `id` is never reused.
- **Audio is files, never in the database.** PostgreSQL has the text and which recording it uses.
- **Swap sounds, not letters**, in the speech (`src/speech/vowels.ts`); the written mimimi swaps letters.
- **Database roles:** migrations run as `mimimi_owner` (the Job only); the server runs as `mimimi_app`, which can only
  read and add creations. Never give the server the owner's connection.
- **Speech stays in its worker thread**: ONNX Runtime blocks the thread it runs on.
- **No telemetry**: ONNX Runtime's is on by default; `src/speech/synthesizer.ts` turns it off before it loads.
- **Strict CSP**: no inline script or style, and nothing from another origin but gifcept's GIFs.
- **Logs**: method, route pattern and status only. No texts, ids or addresses.
- **Git:** no commit, push or branch operations without explicit permission.

## Layout

- `packages/domain`: pure, shared by the server and the page: languages, limits, the written mimimi
- `apps/server`: Fastify + Kysely. `voices.json` (the catalogue), `src/speech` (phonemes → vowels → Piper → MP3, the
  worker), `src/creations.ts`, `src/pages.ts` (link previews); `src/db/generated.ts` is kysely-codegen's
- `apps/web`: Vite + Preact, in the browser's first language that there is, or the one picked (`src/strings.ts`):
  `/` and `/m/<id>`
- `db/migrations/*.sql` (dbmate, forward-only) and `db/schema.sql` (generated: review it in every change)
- `e2e`: Playwright against the production build · `helm-charts/mimimi`: the umbrella chart (migrations, server)

## Conventions

- TypeScript 7 strict via `@slango.configs/*`, ESM, no `any`. Unit tests next to code as `*.spec.ts`; those that need
  the database or the voices in `apps/server/tests`.
- Migrations: SQL only, forward-only once shared, one concern each; then `pnpm db:migrate && pnpm db:types`.
- Dependencies: latest stable only, checked on npm when added; pnpm's 3-day minimum release age applies.
- Markdown lines under 120 characters.
- Every pull request needs a changeset; a change to the web app or the domain bumps `@mimimi/server` too, and a new
  migration bumps `@mimimi/migrations`.
