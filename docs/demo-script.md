# BhashaSathi demo script

## Before recording

- Start the backend and frontend, or confirm that the hosted API responds at `/api/health`.
- Set a valid backend `GROQ_API_KEY` to demonstrate AI chat, scheme translation, and Whisper transcription. Browser speech recognition may work without that key in supported browsers.
- Grant microphone access. Test one short English, Hindi, and Telugu clip. Keep the recognized transcript visible and edit it before sending.
- Use synthetic profile details. Saved schemes and checklist progress are stored only in the current browser.
- Confirm the specific scheme pages and official links you will open. Ten of the twelve current catalogue records still need source review.

## Three-minute walkthrough

**0:00–0:20 | Problem and product**
“BhashaSathi helps people find government scheme information in English, Hindi, and Telugu. It connects each record to an official source and shows when that record still needs review.”

**0:20–0:45 | Search**
Search for a farmer support need, select the Agriculture category, and open PM-KISAN. Point out the benefit, target group, screening rule, checklist, application steps, review date, and official link. State that the catalogue is a working sample, not a complete national list.

**0:45–1:10 | Language and voice**
Switch to Hindi, then Telugu. Open a scheme detail and show the translated fields and translation notice. Record a short question, show the editable transcript, then submit it. Play the answer aloud and stop speech output.

**1:10–1:35 | Recommendations and screening**
Enter a synthetic farmer profile in Telangana. Explain the recommendation reasons and the disclaimer that a department decides final eligibility. Run the PM-KISAN questions and point out the source link.

**1:35–1:55 | Compare and prepare**
Compare PM-KISAN with PM Fasal Bima. Mark a document item complete and show the checklist progress.

**1:55–2:20 | Grounded assistant**
Ask what documents a farmer may need. Show the cited source and explain that the assistant retrieves catalogue records first. If AI is offline, show the grounded catalogue fallback rather than an unsupported answer.

**2:20–2:40 | Save without an account**
Save a scheme and open Saved schemes. Show the document checklist progress, then explain that this data stays in the current browser and no login is required. Mention that the app does not ask for Aadhaar or bank details.

**2:40–3:00 | Sources and close**
Return to a scheme record and show its source status and official link. Close by stating that the next content milestone is source review for the remaining records and deployment validation.

## Recording outline

1. Record one browser capture with the sequence above. Keep API logs and credentials off screen.
2. Add captions for the Hindi and Telugu voice segments. Keep the source notice readable in the final frames.
3. Use the following closing card: “BhashaSathi · English · हिंदी · తెలుగు · Confirm current rules with the official department.”

## Demo limits to say aloud

- Twelve catalogue records are present. Two have reviewed source dates, and ten are marked for review.
- The checker covers only configured rules. Other schemes require official source confirmation.
- Live chat, scheme translation, and voice transcription depend on a valid Groq key.
- Production deployment and live Vercel-to-Render validation remain separate from local verification.
