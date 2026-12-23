# BhashaSathi pitch deck outline

This outline is ready to transfer into the final PowerPoint after a presentation authoring runtime is available.

## 1. Cover

**BhashaSathi**
An accessible guide to Indian government schemes
English · हिंदी · తెలుగు

Visual: a citizen using a phone, with a simple interface motif and ample open space for the title. Treat generated artwork as an illustration.

## 2. The access problem

People need to find schemes, understand requirements, and reach the correct official portal. Language barriers and disconnected information make that path harder. BhashaSathi puts discovery and next steps in one mobile-friendly interface.

## 3. One guided citizen journey

Search by need, view scheme details, check screening questions, prepare a checklist, compare options, then open the official source. A short diagram can show this sequence.

## 4. Designed for three languages and voice

English, Hindi, and Telugu interface copy; browser recording; Whisper transcription; editable transcript; and browser speech output. Scheme translation is marked as AI translation and points users back to the official source.

## 5. Trust comes from traceable sources

The assistant retrieves catalogue content before responding and falls back to that content when AI is unavailable. Scheme records show a source status and review date. Current sample: 12 catalogue records, 2 source-reviewed, 10 needing review.

## 6. Recommendations explain their match

Basic profile details drive relevance ranking. Eligibility checks use configured scheme questions. Results explain the match and state that the government department makes the final decision.

## 7. The working product

Show the citizen flows: search, scheme detail, comparison, checklist, saved schemes, and no-login usage.

## 8. Architecture and safeguards

React and Vite frontend, Express REST API, structured scheme catalogue, JSON store on a persistent disk, optional Groq chat and Whisper, official government sources. Backend-only secrets, request limits, authentication, and sensitive-number rejection protect the service.

## 9. What is ready and what comes next

Ready locally: citizen flows, device-local saved progress, grounded fallback, and backend smoke checks. Next: valid Groq credentials, review remaining catalogue records, configure persistent production storage and hosting variables, then validate the deployed site with real browser voice checks.

## 10. Closing

**BhashaSathi helps citizens move from a question to an official next step.**
Demo: search → language switch → voice question → official source.
