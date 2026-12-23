# BhashaSathi architecture

## Request flow

```mermaid
flowchart LR
  C[Citizen browser<br/>React + Vite] -->|HTTPS / REST| API[Express API]
  C -->|Browser speech output| TTS[SpeechSynthesis]
  API --> CAT[Scheme catalogue<br/>reviewed JS records]
  API --> STORE[JSON data store<br/>atomic writes + backup]
  API -->|When configured| GROQ[Groq chat and Whisper]
  C -->|Need, follow-up answers, checklist| JOURNEY[Guided service journey]
  JOURNEY -->|Configured screening answers| API
  CAT --> SRC[Official scheme sources]
  GROQ -->|Grounded answer and source links| API
  API --> C
```

## Components

- **Frontend:** React 19 and Vite provide discovery, search, Hindi and Telugu interface copy, voice recording, speech output, comparison, eligibility screening, document checklists, and saved schemes. No account or sign-in is needed. A matching assistant response can open a guided service-preparation panel with spoken questions, local checklist state, and a copyable mock case summary.
- **API:** Express validates requests, applies rate limits, selects relevant scheme records for chat, and serves catalogue, recommendation, screening, feedback, and AI routes.
- **Catalogue:** `backend/data/schemes.js` is the source of the built-in records. Each record includes official links, a review status, and a review date where the source has been checked. The current catalogue has 12 records. Ten need a source review.
- **Store:** Citizen saved schemes, checklist progress, recommendation preferences, and chat history stay in browser storage and do not sync between devices. Feedback and catalogue maintenance data live in a JSON file selected by `DATA_FILE`. Writes use a lock, atomic replacement, restrictive permissions, and a rolling backup. Production needs one backend instance and a persistent disk. Use a managed database before adding replicas.
- **AI and voice:** Chat retrieves catalogue records before sending context to Groq and reuses prior user turns when a follow-up omits the scheme name. The API falls back to catalogue text if Groq is unavailable. Audio is uploaded to Express and sent to Groq Whisper when configured. Browser `SpeechSynthesis` reads answers and guided questions aloud.
- **Readiness report:** The report uses the scheme's recorded screening questions and mandatory document list. It identifies unanswered or uncertain questions and unchecked document items. Checkboxes and answers are stored only in browser storage; no document is uploaded and no application is submitted.
- **Unsupported requests:** If retrieval finds no catalogue record, the API marks the request unsupported instead of suggesting that Groq is down. The chat offers myScheme search, myScheme's published platform support contact, and a Government of India portal referral. It explains that myScheme support does not decide scheme eligibility.
- **Official links:** Scheme information stays linked to government sources. Final eligibility and current application requirements remain with the relevant department.

## Trust and privacy boundaries

1. The recommendation and screening logic uses stored attributes and scheme rules. It does not issue an official eligibility decision.
2. The chat prompt limits answers to retrieved scheme records. Responses should link to official pages and say when a record needs review.
3. The API rejects long identity or account number patterns in chat and feedback. The app does not request Aadhaar or bank account numbers.
4. The Groq API key stays on the backend.
5. The pilot journey currently uses the BhashaSathi PM-KISAN record. For an EY Techathon demo, confirm that the organiser has approved this service journey and information pack before presenting it as the competition task.

## Deployment shape

```mermaid
flowchart TB
  Browser[Citizen browser] -->|HTTPS| Vercel[Vercel static frontend]
  Vercel -->|VITE_API_URL| Render[Render Express service]
  Render --> Disk[Persistent disk<br/>DATA_FILE]
  Render -->|GROQ_API_KEY| Groq[Groq API]
```

The live frontend is `https://bhashasathi.vercel.app` and its configured API is `https://bhashasathi-backend.onrender.com`. GitHub reports a successful Vercel deployment for the latest commit. Render health for that commit has not been verified from this workspace. Confirm Render health, its `GROQ_API_KEY`, and persistent disk before relying on live transcription, feedback, or catalogue data.
