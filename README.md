<div align="center">

<img src="public/favicon.svg" width="56" alt="TalentScore logo" />

# TalentScore

**Score your resume against the exact job you want.**
See what a job post asks for, what your resume covers and what to fix before you apply.

[Live demo](https://talentscore-ai.vercel.app) · [Report an issue](https://github.com/AbdeljalilRajli/TalentScore/issues)

<br />

<img src="docs/hero.png" alt="TalentScore homepage: a resume marked up against a job post with a match score" width="100%" />

</div>

<br />

## Features

| | |
|---|---|
| **Resume scoring** | Requirements are pulled from the job post and highlighted on your resume, with ATS checks. Runs in the browser, no AI needed |
| **Tailor to a job** | Accept or reject AI rewrites and keywords and watch the score update live |
| **AI review** | Bullet rewrites, where to add missing keywords, cover letters and interview questions, through Google Gemini |
| **Resume builder** | Four ATS-safe templates, resume import, and a PDF with real, selectable text |
| **Tracker and dashboard** | Applications by status with their scores, follow-up reminders and skill gaps across every job |
| **LinkedIn profile** | Headline and About text built from a saved resume |

## Built with

| Frontend | Backend | Data and AI |
|---|---|---|
| React 19, TypeScript, Vite | Vercel serverless functions | Firebase Auth and Firestore |
| Tailwind CSS | Express for local development | Google Gemini API |

## Run it locally

```bash
npm install
cp .env.example .env   # add your Firebase and Gemini keys
npm run dev            # site on :5173, API on :5174
```

The Gemini key stays on the server: never prefix it with `VITE_`. Firestore security rules are in [`firestore.rules`](firestore.rules). Deploy on Vercel with the same environment variables.

<br />

<div align="center">
<sub>Built by <a href="https://www.3bdeljalil.com/">Abdeljalil Rajli</a></sub>
</div>
