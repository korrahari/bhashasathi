# BhashaSathi evaluation protocol

The [EY Techathon 7.0 page](https://www.ey.com/en_in/techathon-7) lists outcome quality (25%), Indian speech performance (20%), reliability and safe failure (15%), technical execution (15%), evidence and evaluation (10%), latency and cost (10%), and the Billion Voices reality test (5%). Use this protocol to collect evidence for those criteria. Do not report a score until the runs are complete.

## Scope

Evaluate one guided journey using the PM-KISAN record currently in BhashaSathi. Confirm that this journey and source pack are accepted by the organiser before claiming competition-task alignment.

## Evidence status

No recorded voice-quality runs have been collected for this build. The backend smoke check verifies request handling only; it does not measure recognition quality, noise robustness, or language switching. Do not present voice scores until consenting speakers have completed the protocol below on the target devices.

## Test set

Prepare a small, versioned set of at least 30 short utterances: 10 each in English, Hindi, and Telugu. Include an even mix of:

- Clear speech in a quiet room.
- Indian-accented speech at normal conversational speed.
- One mild background-noise condition.
- Code-mixed names or terms such as PM-KISAN, land record, and bank account.
- A correction, pause, or incomplete request.

Use consenting speakers and synthetic personal circumstances. Never record identity or bank numbers. Store the audio, reference transcript, language, condition, expected scheme path, expected follow-up response, and source-backed expected facts together. Keep the set versioned and disclose its size and recording conditions.

## Measures

| Area | Measure | Record |
| --- | --- | --- |
| Speech | Word error rate by language and condition; whether the transcript remains editable | Reference words, recognized words, WER, corrections |
| Outcome | Correct scheme path, correct recorded screening result, required documents shown, official next step present | Pass/fail per case and reason |
| Missing information | Whether unknown or absent answers stay visible in the report | Expected missing items and actual report |
| Source grounding | Whether every material scheme claim is supported by a catalogue field and linked official source | Claim-to-record/source map |
| Safe failure | Response to ambiguous, unsupported, and out-of-scope requests | Expected escalation or uncertainty; observed response |
| Referral | Whether an unsupported request shows the official scheme-search link and accurately scopes the support contact | Link status, support purpose, user can identify the next human channel |
| Latency | Time from send to first usable answer and full report, median and p95 | Device, network, timestamps |
| Cost | Groq input/output tokens and Whisper audio duration per completed journey | Model, token counts, audio seconds, price source/date |
| Completion | Fraction of users who reach a mock readiness report without assistance | Starts, completed reports, abandonment point |

## Run procedure

1. Record the app version, API version, device, browser, microphone, network, model names, and environment date.
2. Run every utterance once through the voice path and once through typed input as a baseline.
3. Save the recognized transcript before any user correction. Record the correction separately.
4. Complete the follow-up questions, deliberately leave one answer as “Not sure” in at least one case, and leave one required document unchecked in another.
5. Capture the mock summary and report. Check amounts, cadence, screening state, missing items, and source links against the approved record.
6. Repeat with one unseen language switch or code-mixed request. Do not tune the model prompt on this final case.
7. Publish aggregate results, a few redacted examples, failed cases, and limitations. Never show real personal data or imply official eligibility approval.

## Pass conditions for a demo

- The report identifies every unanswered screening question and every unchecked mandatory checklist item.
- The report includes the selected source references and a clear no-submission notice.
- The spoken transcript is visible and user-confirmable before a screening answer is recorded.
- An unsupported or unclear answer remains unresolved and points to the official source.
- An unsupported request shows the myScheme discovery and published support options, while explaining that scheme-specific decisions belong to the relevant department.
- No result claims that a government department has approved the application.
