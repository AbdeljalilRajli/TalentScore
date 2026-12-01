import { LegalLayout, ContactLine } from '../components/LegalLayout';

const Privacy = () => (
  <LegalLayout
    title="Privacy"
    intro="What TalentScore keeps, where it goes and how to delete it. Written to be read, not to be skipped."
    summary={[
      'Scoring a resume happens in your browser. The file is not uploaded anywhere.',
      'AI features are optional. When you use one, your resume text and the job post are sent to Google Gemini.',
      'If you create an account, what you save is stored with Google Firebase so you can open it on any device.',
      'No ads, no analytics, no tracking cookies, and nothing is sold.',
      'You can delete your account and everything in it yourself, at any time, from the account menu.',
    ]}
    sections={[
      {
        id: 'who',
        title: 'Who runs TalentScore',
        body: (
          <p>
            TalentScore is a free personal project built and run by Abdeljalil Rajli as part of a portfolio. It is not a company and has no
            paid plans. The source code is public on GitHub.
          </p>
        ),
      },
      {
        id: 'scoring',
        title: 'Scoring a resume',
        body: (
          <>
            <p>
              When you add a resume and a job post on the Analyze page, the text is read from your file and scored by code running in your
              browser. Neither the file nor its text is sent to a TalentScore server for scoring.
            </p>
            <p>
              The last analysis is kept in your browser&apos;s session storage so it survives a page refresh. It is removed when you close the
              tab.
            </p>
          </>
        ),
      },
      {
        id: 'ai',
        title: 'AI features',
        body: (
          <>
            <p>
              The AI review, cover letter drafts, interview questions, LinkedIn rewrite and resume import only run when you click them. When
              you do, the text they need (usually your resume and the job post) is sent through the TalentScore server to the{' '}
              <strong>Google Gemini API</strong>, and the answer is sent back to you.
            </p>
            <ul>
              <li>The TalentScore server does not store that text. It passes it on and returns the answer.</li>
              <li>
                TalentScore uses Gemini&apos;s free tier. On the free tier Google may use what is sent to improve its products, and people at
                Google may review it. Do not use the AI features with anything you would not want shared that way.
              </li>
              <li>
                To keep the free tier usable, the server counts AI requests per IP address for the current day. The count is kept in memory
                only and is cleared daily.
              </li>
              <li>Answers are cached in your browser so the same request does not need to be sent twice.</li>
            </ul>
          </>
        ),
      },
      {
        id: 'account',
        title: 'Your account and saved work',
        body: (
          <>
            <p>
              Accounts use <strong>Firebase Authentication</strong>, run by Google. If you sign up with email, Firebase stores your email,
              name and a secured version of your password. TalentScore never sees the password itself. If you sign in with Google, Firebase
              receives your name, email and profile picture from Google.
            </p>
            <p>When you are signed in, what you choose to save is stored in Google Cloud Firestore under your account:</p>
            <ul>
              <li>Resumes you save in the builder</li>
              <li>Applications in the tracker, including the match score, notes, the job post and the resume text used to score it</li>
              <li>Cover letters you write</li>
            </ul>
            <p>Access rules let only your signed-in account read or change this data.</p>
          </>
        ),
      },
      {
        id: 'browser',
        title: 'What stays in your browser',
        body: (
          <p>
            Some things are kept in your browser&apos;s local storage instead of an account: resume drafts, cover letters written while signed
            out and cached AI answers. They never leave your device unless you save them to an account. Clearing this site&apos;s data in your
            browser removes them.
          </p>
        ),
      },
      {
        id: 'providers',
        title: 'Services that handle data',
        body: (
          <>
            <p>TalentScore relies on a few services to work. Each one processes data under its own privacy terms:</p>
            <ul>
              <li>
                <strong>Google</strong>: Firebase Authentication, Cloud Firestore, the Gemini API and Google Fonts. Loading the fonts means
                your browser requests them from Google&apos;s servers.
              </li>
              <li>
                <strong>Vercel</strong>: hosts the site and the AI endpoint, and keeps standard request logs such as IP address and time.
              </li>
            </ul>
            <p>There are no advertising or analytics services, and no data is sold or shared for marketing.</p>
          </>
        ),
      },
      {
        id: 'delete',
        title: 'Keeping and deleting your data',
        body: (
          <>
            <p>Saved data is kept until you delete it or delete your account.</p>
            <ul>
              <li>Delete single resumes, applications or cover letters from their pages at any time.</li>
              <li>
                Delete your whole account from the account menu, under <strong>Delete account</strong>. It removes your saved resumes,
                applications, cover letters and sign-in right away, and clears what this browser kept.
              </li>
            </ul>
            <p>
              You can also ask what is stored about you, or ask for a correction. Depending on where you live, laws such as Morocco&apos;s law
              09-08 or the EU&apos;s GDPR give you these rights.
            </p>
          </>
        ),
      },
      {
        id: 'age',
        title: 'Age',
        body: <p>TalentScore is meant for people aged 16 and over who are looking for work.</p>,
      },
      {
        id: 'changes',
        title: 'Changes to this page',
        body: <p>If this page changes, the date at the top changes with it.</p>,
      },
      {
        id: 'contact',
        title: 'Contact',
        body: <ContactLine />,
      },
    ]}
  />
);

export default Privacy;
