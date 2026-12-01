# TalentScore

Score a resume against one specific job post, fix what is missing, and keep track of every application.

## Features

- **Resume analysis**: upload PDF, DOCX or TXT and paste a job post. The requirements are pulled out of the post, matched against the resume and shown as highlights on the resume itself, with ATS and structure checks. Runs in the browser, no AI needed
- **AI review** (optional): bullet rewrites and where to add missing keywords, through Google Gemini
- **Resume builder**: four ATS-safe templates, drag and drop sections, PDF export, and import from an existing resume file
- **Cover letters**: drafts from your resume and the job post, saved to your account
- **Application tracker**: board by status, match score kept with each application, follow-up dates, re-scoring from the saved job post
- **LinkedIn profile**: headline, About and experience text built from a saved resume

## Tech stack

React, TypeScript, Vite, Tailwind CSS, Firebase (Auth and Firestore), Vercel serverless functions for AI

## Quick start

```bash
npm install
npm run dev
```

`npm run dev` starts the site on http://localhost:5173 and the local API on port 5174 together.

## Environment variables

Create a `.env` file in the project root:

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

# Server only. Never prefix with VITE_, or the key ships to every visitor
GEMINI_API_KEY=
# Optional
GEMINI_MODEL=gemini-flash-latest
GEMINI_FALLBACK_MODEL=gemini-flash-lite-latest
AI_DAILY_LIMIT=25
```

On Vercel, add the same variables in Project settings → Environment variables. `GEMINI_API_KEY` is read by `api/ai.js` only.

## Firestore data

Everything lives under `users/{uid}`: `resumes`, `applications` and `coverLetters`. The security rules must let a signed-in user read and write their own `users/{uid}/**` documents. The rules are in [`firestore.rules`](firestore.rules): paste them into Firebase console → Firestore Database → Rules and publish.

## Deployment

```bash
npm run build
```

Deploy to Vercel so the `api/` functions run alongside the static site.

---

Built by [Abdeljalil](https://www.3bdeljalil.com/)
