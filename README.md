# BhashaSathi

BhashaSathi helps people discover Indian government schemes, check screening questions, prepare document checklists, compare options, and find official application sources in English, Hindi, and Telugu.

The catalogue is intentionally limited. It does not claim to contain every central or state scheme. Ten of the current twelve records are marked `needs-review`; only records with a reviewed government source and date are labelled verified.

## Features

- Search and category filters over a structured scheme catalogue.
- Official source links, department, beneficiaries, benefits, application notes, review status, and document checklist for each record.
- Rule-based recommendations with reasons and a clear disclaimer that departments decide eligibility.
- Screening questions for PM-KISAN and PM Ujjwala. Other schemes show a source-check notice until reviewed rules are added.
- Scheme comparison, document checklist, feedback reporting, and source-link reporting.
- English, Hindi, and Telugu interface. Chat and voice use the selected language.
- Voice-first service journey: a citizen speaks or types a need, gets source-backed guidance, answers recorded follow-up questions by voice or choice, prepares a personal document checklist, and creates a mock application summary and readiness report.
- Unsupported requests now receive an explicit official referral: myScheme discovery, myScheme platform support email/phone, and the Government of India portal. The support contact is labelled as platform help, not scheme eligibility support.
- Chat retrieval from the local catalogue. Follow-up questions reuse recent user context. When Groq is unavailable, the API returns a database-grounded fallback with official links.
- Guided preparation uses the configured screening rules and document records. Readiness is a preparation aid, not an official eligibility decision; no application is sent to a government portal.
- No sign-in or account is needed. Saved schemes, basic recommendation preferences, checklist progress, and chat history stay in this browser.
- Architecture notes, citizen demo sequence, and a pitch-deck outline are in [`docs/`](docs/).
- Browser speech recognition when available, with Groq Whisper as the backend fallback, plus browser speech output and stop controls.
- The PM-KISAN path is the current guided-journey pilot. Confirm the exact organiser-approved journey and information pack before presenting it as an EY Techathon mission submission.

The app does not request Aadhaar or bank account numbers. A document checklist only records whether the user marked an item complete.

## Run locally

Use Node.js 20 or newer.

```sh
npm install
npm --prefix backend install
npm run dev
```

The root `npm run dev` starts both the API and the frontend. Open the Vite URL printed in the terminal. The API normally uses port 5001 and automatically picks the next free port if that port is already in use.

## Environment variables

See [`backend/.env.example`](backend/.env.example). The required deployment settings are:

| Variable | Purpose |
| --- | --- |
| `GROQ_API_KEY` | Full current backend-only Groq API key for AI chat, scheme translation, and Whisper fallback. Grounded chat and supported browser speech recognition can still work without it. |
| `GROQ_MODEL` | Chat model. Defaults to `openai/gpt-oss-120b`. |
| `GROQ_WHISPER_MODEL` | Speech-to-text model. Defaults to `whisper-large-v3`. |
| `CORS_ORIGINS` | Comma-separated frontend origins. Include the deployed Vercel origin and local Vite origin during development. |
| `DATA_FILE` | JSON store path. Defaults to `backend/data/runtime.json`. In production, point it at a persistent disk. |
| `VITE_API_URL` | Backend origin used by the Vite frontend. Set it in Vercel to the Render service URL. |

The JSON store uses atomic file replacement and restrictive file permissions. It is suitable for a single backend instance with a persistent disk. It is not a shared database for multiple replicas; use MongoDB or another managed database before scaling beyond one instance.

The backend reads `backend/.env` when started from the backend directory. Run `cd backend && npm run check:groq` to check whether Groq accepts the exact key loaded by that backend without printing the key. `GET /api/health` reports whether a key is present; it does not validate the key.

## API overview

| Route | Purpose |
| --- | --- |
| `GET /api/health` | Health and AI configuration status |
| `GET /api/schemes`, `GET /api/schemes/:id` | Search and scheme detail |
| `POST /api/schemes/:id/translation` | Translate scheme details with number and item-count checks |
| `GET /api/categories` | Available categories |
| `POST /api/recommend` | Rule-based potentially relevant schemes |
| `POST /api/eligibility/check` | Screening result with official-source link |
| `POST /api/schemes/compare` | Compare two or three schemes |
| `POST /api/chat` | Retrieval-grounded multilingual chat |
| `POST /api/transcribe` | Whisper audio transcription |
| `/api/feedback` | Citizen feedback and broken-link reports |

Chat and audio endpoints have per-IP rate limits; uploads are limited to 25 MB and known audio formats. Citizen saved state stays in browser storage and is not synced between devices.

## Scheme data and review

Each record is in [`backend/data/schemes.js`](backend/data/schemes.js). A scheme can be marked verified only after a maintainer checks the source and records a date. The current verified records use the official [PM-KISAN FAQ](https://pmkisan.gov.in/Documents/RevisedFAQ.pdf) and [PMUY FAQ](https://www.pmuy.gov.in/faq.html). Other records remain explicitly marked as needing review. Keep official scheme URLs and source URLs in the record; do not rely on AI to invent missing requirements.

## Deployment

The current live deployment uses [Vercel](https://bhashasathi.vercel.app) for the frontend and `https://bhashasathi-backend.onrender.com` for the API. The production bundle points to that Render origin. The API uses a single JSON store; confirm the Render persistent disk and backup configuration before depending on saved server-side feedback or catalogue updates.

### Render backend

Create a Node web service from the repository root with:

- Build command: `cd backend && npm install`
- Start command: `cd backend && npm start`
- `NODE_ENV=production`
- `GROQ_API_KEY`, `GROQ_MODEL`, and `GROQ_WHISPER_MODEL` set as private environment variables when AI and voice are enabled.
- `DATA_FILE` set to a writable persistent-disk path, for example `/var/data/bhashasathi/runtime.json`.
- `CORS_ORIGINS` set to the exact Vercel site origin.

### Vercel frontend

Deploy the repository root with the default Vite build (`npm run build`) and output directory `dist`. Set `VITE_API_URL` to the Render backend origin, redeploy, then check `/api/health` and exercise chat, transcription, and citizen flows on the deployed site. Never put `GROQ_API_KEY` in Vercel frontend variables.

## Verification

```sh
npm run build
npm run lint
cd backend && npm test && npm run check:groq
```

The backend smoke suite uses an isolated temporary store and does not call Groq. Real audio transcription and AI response quality still require a valid Groq key and spoken-language checks in a browser with microphone permission.

## Release readiness

The latest commit is pushed to `main`; GitHub reports a successful Vercel deployment. The remaining release checks are:

| Check | Status |
| --- | --- |
| Render backend health for the latest commit | Unverified from this workspace |
| Real-device voice accuracy with noise and language switching | Pending |
| PM-KISAN journey approval by the organiser | Pending |

The [demo script](docs/demo-script.md) and [pitch outline](docs/pitch-deck-outline.md) are prepared; the final PPTX and recorded demo still need presentation and recording tools.
