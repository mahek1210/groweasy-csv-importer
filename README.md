# GrowEasy CSV Importer

An AI-powered CSV importer that ingests **any** lead export (Facebook Lead Ads, Google
Ads, Excel sheets, other CRMs, hand-typed spreadsheets) and maps its columns into the
GrowEasy CRM lead schema — regardless of what the source columns are named, what order
they're in, or whether they're missing entirely.

Built for the GrowEasy Software Developer assignment.

## Live demo

| | |
|---|---|
| **App** | **https://frontend-production-8f22.up.railway.app** |
| **API** | https://backend-production-ee29e.up.railway.app |
| **Repo** | https://github.com/mahek1210/groweasy-csv-importer |

No login required — open the app and drop a CSV in. Three ready-made samples with
different column names and edge cases live in [`sample-data/`](./sample-data).

---

## How it works

1. **Upload** — drag & drop a `.csv` onto the dropzone, or click to pick one.
2. **Preview** — parsed client-side (Papa Parse) and shown exactly as-is in a scrollable
   table. No AI call happens yet, so previewing is free.
3. **Confirm** — only on "Confirm import" is the file sent to the backend.
4. **AI extraction** — the backend re-parses the CSV, splits rows into batches, and asks
   the LLM to map each row into the fixed 15-field CRM schema, following a strict rule set
   (allowed enums, date format, note consolidation, skip conditions) baked into the prompt.
5. **Results** — structured JSON comes back (`records`, `skipped`, totals, timing) and is
   rendered as a results table with stat cards and a per-row skip breakdown.

## Correctness: trusting the model is not enough

An LLM will happily contradict itself. Real failures caught while testing against Groq:

- It returned the **same row in both `records` and `skipped`** — a 5-row file reporting
  "5 imported, 2 skipped" (= 7).
- It **imported a lead with no email and no phone**, which the skip rule forbids.
- It **skipped a lead who had two phone numbers but no email**, claiming "no email or
  phone number" — the rule only applies when *both* are missing.

So the pipeline never takes the model's word for the shape of the answer:

- Every record is tagged with its **original row index**, and each input row is resolved
  into **exactly one** bucket (imported *or* skipped) against the rows actually sent.
  Totals therefore always reconcile to the row count.
- **A record with neither an email nor a mobile is skipped in code**, whatever the model
  claims — the assignment's skip rule is enforced deterministically, not left to the prompt.
- Rows the model **drops entirely** are detected (they'd otherwise vanish silently) and
  the batch is retried.
- Enum values, date parseability, and newline escaping are re-checked after the fact in
  [`recordValidator.js`](./backend/src/services/recordValidator.js).

Both bugs above are covered by regression tests.

## CRM field rules enforced

Encoded in the AI prompt ([`promptBuilder.js`](./backend/src/services/promptBuilder.js))
**and** re-checked deterministically afterwards, so the API contract holds even when a
model call drifts:

- `crm_status` — one of `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE`, else blank
- `data_source` — one of `leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, `sarjapur_plots`, else blank
- `created_at` — must parse with `new Date(...)`, else blank
- first email → `email`, first phone → `mobile_without_country_code`; **any extra emails or
  phone numbers are folded into `crm_note`** (e.g. `alt phone: 9123456780`)
- `country_code` inferred (e.g. `+91`) where the country is unambiguous
- a row is **skipped only if it has neither an email nor a phone number** anywhere in it
- no raw newlines in any field (escaped as `\n`) so records stay valid single CSV rows

## Tech stack

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Papa Parse
- **Backend:** Node.js, Express, Multer, Papa Parse
- **AI:** [Groq](https://console.groq.com) — `llama-3.1-8b-instant`, OpenAI-compatible API
- **Testing:** Jest + Supertest — **34 tests** covering parsing, validation, row
  reconciliation, rate-limit/retry behaviour, the provider client, and the HTTP API
- **Deployment:** Railway (both services, each from its own Dockerfile)

## Project structure

```
groweasy-csv-importer/
├── backend/                    Node.js + Express API (AI extraction pipeline)
│   └── src/
│       ├── app.js              Express app assembly (CORS, routes, error handler)
│       ├── server.js           entrypoint
│       ├── config/             env-driven config; single source of truth for enums + schema
│       ├── controllers/        request handlers
│       ├── routes/             route definitions
│       ├── services/           CSV parsing, prompt building, AI batching/retry/reconciliation,
│       │                       deterministic record validation
│       ├── providers/          Groq client (+ shared HTTP error helper)
│       ├── middleware/         multer upload config, central error handler
│       └── __tests__/          Jest + Supertest unit & integration tests
├── frontend/                   Next.js (App Router) + TypeScript + Tailwind
│   └── src/
│       ├── app/                page + layout
│       ├── components/         dropzone, preview/results tables, stat cards, theme toggle
│       └── lib/                API client, shared types
├── sample-data/                three CSVs with deliberately different column names
└── docker-compose.yml
```

## API

### `POST /api/csv/process`

Multipart form upload, field name `file`, `.csv` only, max 10 MB.

```bash
curl -X POST https://backend-production-ee29e.up.railway.app/api/csv/process \
  -F "file=@sample-data/facebook_leads_export.csv"
```

```jsonc
{
  "sourceHeaders": ["full_name", "email_address", "phone_number", "..."],
  "totalRowsInFile": 5,
  "totalImported": 4,
  "totalSkipped": 1,
  "records": [ { "created_at": "...", "name": "...", /* all 15 CRM fields */ } ],
  "skipped": [ { "row_index": 4, "reason": "No usable email or mobile number" } ],
  "parseWarnings": [],
  "processingTimeMs": 1023
}
```

`totalImported + totalSkipped` always equals `totalRowsInFile`.

### `GET /api/health`

```json
{ "status": "ok", "aiProvider": "groq" }
```

## Running locally

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env — set GROQ_API_KEY (free at https://console.groq.com, no card needed)
npm install
npm run dev          # http://localhost:8080
npm test             # 34 tests
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env.local
# NEXT_PUBLIC_API_BASE_URL should point at your backend, e.g. http://localhost:8080
npm install
npm run dev          # http://localhost:3001
```

`FRONTEND_ORIGIN` in `backend/.env` must exactly match the frontend's origin — CORS is a
strict single-origin allowlist, so a port mismatch will fail the import (preview still
works, since it's client-side only).

### 3. Or run both with Docker Compose

```bash
cp backend/.env.example backend/.env   # fill in GROQ_API_KEY first
docker compose up --build
```

## AI configuration

Set `GROQ_API_KEY` in `backend/.env` (free at [console.groq.com](https://console.groq.com),
no card required). `GROQ_MODEL` defaults to `llama-3.1-8b-instant`.

Batching defaults are tuned for Groq's free tier, where the binding constraint is the
**combined token-per-minute budget** (~6,000 TPM), not the request count (~30 RPM):

| Variable | Default | Why |
|---|---|---|
| `AI_BATCH_SIZE` | `10` | keeps one request (system prompt + rows + completion) under ~4–5k tokens |
| `AI_CONCURRENCY` | `1` | parallel requests share one token budget, so they just hit the ceiling faster |
| `AI_BATCH_DELAY_MS` | `50000` | ~1.2 batches/min — sustainable against a 6k TPM budget |
| `AI_MAX_RETRIES` | `2` | with 429-aware backoff that honours `Retry-After` |

Raise these on a paid tier with more headroom.

## Resilience

- **Batched** — large files are split rather than sent as one giant prompt.
- **Retry with backoff** — HTTP 429s get a longer, `Retry-After`-aware backoff than
  ordinary errors; transient failures get a short exponential one.
- **Rate-limit pacing** — requests are spaced to stay under the provider's token budget.
- **Partial-failure isolation** — a batch that fails every retry only skips *its own* rows,
  with the reason surfaced in the UI. One bad batch never fails the whole import.

## Deployment

Both services run on Railway, each built from its own Dockerfile:

```bash
railway up backend  --path-as-root --service backend
railway up frontend --path-as-root --service frontend
```

`--path-as-root` matters — without it Railway's builder scans the monorepo root, fails to
detect the app, and the build errors out.

Backend env: `GROQ_API_KEY`, `FRONTEND_ORIGIN` (the deployed frontend URL, for CORS).
Frontend env: `NEXT_PUBLIC_API_BASE_URL` (the deployed backend URL — baked in at build time).

## Bonus features implemented

- Drag & drop upload (with a live "Drop it here" hover state) **and** click-to-browse
- Loading state during AI processing ("Mapping with AI…")
- **Processing time** surfaced in the results
- Retry with exponential backoff + partial-failure isolation
- Rate-limit–aware pacing with `Retry-After` support
- Dark mode toggle (the app always opens light; dark is opt-in per session)
- Responsive layout, sticky table headers, horizontal scroll for the 15-column results grid
- Skipped rows listed individually with per-row reasons
- 34 unit + integration tests
- Dockerfiles for both services + docker-compose
- Deployed and publicly reachable

## Known limitations

- **Large files are slow by design on the free tier.** Pacing is deliberately conservative
  to stay inside Groq's ~6k tokens/min budget, so a 1,000-row import takes roughly 85–90
  minutes. The frontend aborts a request after 180s, so very large files need either a paid
  tier (raise `AI_BATCH_SIZE`, drop `AI_BATCH_DELAY_MS`) or a job-queue + polling design.
- **No streaming/incremental parsing** and **no virtualised results table** — both listed as
  optional bonuses; the current table renders all rows directly.
