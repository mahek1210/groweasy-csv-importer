# GrowEasy CSV Importer

An AI-powered CSV importer that ingests **any** CSV export (Facebook Lead Ads, Google
Ads, Excel sheets, other CRMs, manually-typed spreadsheets, etc.) and intelligently
maps its columns into the GrowEasy CRM lead schema — no matter what the source
columns are named or how they're laid out.

Built for the GrowEasy Software Developer assignment.

---

## How it works

1. **Upload** — user drags/drops or picks a `.csv` file in the browser.
2. **Preview** — the file is parsed client-side (Papa Parse) and shown in a
   scrollable table exactly as-is. No AI call happens yet, so previewing costs
   nothing.
3. **Confirm** — only when the user clicks "Confirm import" does the frontend
   upload the file to the backend.
4. **AI extraction** — the backend parses the CSV, splits rows into batches, and
   asks an LLM (Groq's `llama-3.1-8b-instant` by default) to map each row into the
   fixed GrowEasy CRM schema, following a strict rule set (allowed enum values,
   date format, note-field consolidation, skip conditions, etc.) baked into the
   prompt.
5. **Results** — the backend returns structured JSON (`records`, `skipped`,
   totals); the frontend renders it as a results table with stat cards.

## Project structure

```
groweasy-csv-importer/
├── backend/           Node.js + Express API (AI extraction pipeline)
│   └── src/
│       ├── app.js               Express app assembly
│       ├── server.js            entrypoint
│       ├── config/              env-driven config, single source of truth for enums/schema
│       ├── controllers/         request handlers
│       ├── routes/              route definitions
│       ├── services/            CSV parsing, prompt building, AI batching + retry, validation
│       ├── providers/           Groq AI provider client
│       ├── middleware/          multer upload config, central error handler
│       └── __tests__/           Jest + Supertest unit & integration tests
├── frontend/          Next.js (App Router) + TypeScript + Tailwind UI
│   └── src/
│       ├── app/                  page + layout (theme init, fonts)
│       ├── components/           dropzone, preview/results tables, stat cards, theme toggle
│       └── lib/                  API client, shared types
└── docker-compose.yml
```

## Tech stack

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Papa Parse
- **Backend:** Node.js, Express, Multer (file upload), Papa Parse (server-side re-parse)
- **AI:** [Groq](https://console.groq.com) (`llama-3.1-8b-instant`), OpenAI-compatible API
- **Testing:** Jest + Supertest (18 tests covering parsing, validation, retry logic, and the HTTP API)

## Running locally

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env — set GROQ_API_KEY (free at https://console.groq.com, no card needed)
npm install
npm run dev        # http://localhost:8080
```

Run tests:

```bash
npm test
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env.local
# NEXT_PUBLIC_API_BASE_URL should point at your backend, e.g. http://localhost:8080
npm install
npm run dev         # http://localhost:3000
```

### 3. Or run both with Docker Compose

```bash
cp backend/.env.example backend/.env   # fill in GROQ_API_KEY first
docker compose up --build
```

## AI configuration

Set `GROQ_API_KEY` in `backend/.env` (get one free at
[console.groq.com](https://console.groq.com), no card required). `GROQ_MODEL`
defaults to `llama-3.1-8b-instant`.

The `AI_BATCH_SIZE` / `AI_CONCURRENCY` / `AI_BATCH_DELAY_MS` defaults are
tuned conservatively for Groq's free tier (~30 requests/min **and** only
~6,000 tokens/min combined, whichever hits first — the token budget is the
real constraint, not request count). Loosen them via env vars if you move to
a paid tier with more headroom.

## CRM field rules enforced

These are encoded directly into the AI prompt (`backend/src/services/promptBuilder.js`)
**and** double-checked deterministically after the AI responds
(`backend/src/services/recordValidator.js`), so the API contract holds even if a
model call drifts:

- `crm_status` — one of `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE`, else blank
- `data_source` — one of `leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, `sarjapur_plots`, else blank
- `created_at` — must parse with `new Date(created_at)`, else blank
- extra emails/phone numbers and any unmatched info are folded into `crm_note`
- a row is **skipped** if it has neither an email nor a mobile number anywhere in it
- no raw newlines in any field (escaped as `\n`) so records stay valid single CSV rows

## Deployment

- **Frontend → Vercel:** import the `frontend/` directory as the project root, set
  `NEXT_PUBLIC_API_BASE_URL` to your deployed backend URL in Vercel's env settings.
- **Backend → Railway / Render:** deploy the `backend/` directory (or its
  `Dockerfile`), set `FRONTEND_ORIGIN` to your Vercel URL and `GROQ_API_KEY`
  in the platform's env settings.

## Bonus features implemented

- Drag & drop upload
- Loading state during AI processing ("Mapping with AI…")
- Retry mechanism with exponential backoff for failed AI batches, with partial-failure
  isolation (one bad batch doesn't fail the whole import)
- Dark mode
- Unit + integration tests (18 passing)
- Docker setup for both services + docker-compose
- This README
