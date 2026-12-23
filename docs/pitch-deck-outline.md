# BhashaSathi pitch deck outline

## 1. Cover

**BhashaSathi – Voice-First Citizen Service Navigator**

English · हिंदी · తెలుగు

## 2. The citizen's problem

People often need to describe a situation before they know the name of a government service. Dense language, missing details, and unclear document requirements can block the next step.

## 3. One complete service journey

Speak or type a need → match a catalogue record → answer only configured follow-up questions → prepare a personal document checklist → generate a mock application summary and readiness report → open an official source.

## 4. Voice is part of the workflow

Users can speak the initial need and each follow-up answer in English, Hindi, or Telugu. The transcript stays visible for review before the user chooses an answer. The app also reads screening questions and responses aloud where browser speech output is available.

## 5. Evidence and uncertainty

Each answer is grounded in a scheme record and links to official sources. Unknown answers and unchecked documents remain visible in the report. Unsupported requests get a clear referral to myScheme discovery and support. The assistant does not invent missing rules or claim official eligibility.

## 6. The mock service-readiness file

Show the selected path, recorded question answers, unresolved information, personal checklist state, recommended next action, and official references. The file is a local preparation aid; BhashaSathi does not upload documents or submit a government application.

## 7. Architecture and safeguards

React and Vite frontend, Express API, structured scheme records, Groq chat and Whisper, browser speech output, and local browser storage. API rate limits, number checks, backend-only secrets, and source review status support safer use.

## 8. Evaluation plan

The [EY Techathon 7.0 evaluation page](https://www.ey.com/en_in/techathon-7) lists these common criteria:

| Criterion | Weight | Evidence to show |
| --- | ---: | --- |
| Outcome quality | 25% | Complete a source-supported journey and produce a useful readiness report. |
| Indian speech performance | 20% | Measure English, Hindi, Telugu, code-mixed speech, and transcript corrections. |
| Reliability and safe failure | 15% | Show missing answers, unreviewed records, source links, and an unresolved case. |
| Technical execution | 15% | Explain retrieval, workflow state, browser storage, and service boundaries. |
| Evidence and evaluation | 10% | Disclose baseline, test conditions, limitations, and failed cases. |
| Latency and cost | 10% | Record response time and Groq usage for the demonstrated journey. |
| Billion voices reality test | 5% | Complete an unseen scenario with a language switch or ambiguous answer. |

Demonstrate one full voice journey and report measured results using a reproducible device and audio protocol.

## 9. Scope and next milestone

The current guided prototype uses the reviewed PM-KISAN record. The next content step is to confirm the organiser-approved service journey and information pack, then update the record and follow-up rules to match it.

## 10. Closing

**BhashaSathi helps citizens move from what they need to a source-backed next step.**
