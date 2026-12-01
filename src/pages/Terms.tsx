import { LegalLayout, ContactLine } from '../components/LegalLayout';

const Terms = () => (
  <LegalLayout
    title="Terms"
    intro="The few rules for using TalentScore. By using the site or creating an account you agree to them."
    summary={[
      'TalentScore is free and provided as it is, with no guarantees.',
      'A match score is guidance, not a prediction of whether you will be hired.',
      'AI output can be wrong. Read it before you use it.',
      'Your resume stays yours. Only upload your own, or one you have permission to use.',
    ]}
    sections={[
      {
        id: 'service',
        title: 'The service',
        body: (
          <p>
            TalentScore is a free personal project by Abdeljalil Rajli. It scores resumes against job posts and offers a resume builder,
            cover letters, an application tracker and LinkedIn text. Features may change, have limits, or be taken offline at any time,
            including the daily limit on AI features.
          </p>
        ),
      },
      {
        id: 'content',
        title: 'Your content',
        body: (
          <>
            <p>
              You keep all rights to the resumes, job posts, letters and notes you add. You allow TalentScore to store and process them only
              to provide the features you use, as described on the <a href="/privacy">Privacy</a> page.
            </p>
            <p>Only add a resume that is yours, or one you have the person&apos;s permission to use.</p>
          </>
        ),
      },
      {
        id: 'scores',
        title: 'Scores and AI output',
        body: (
          <>
            <p>
              The match score compares the words and structure of your resume with one job post. Employers and applicant tracking systems
              each work differently, so the score is a guide to improving your resume, not a promise about any application.
            </p>
            <p>
              AI suggestions, letters and questions come from Google Gemini and can be inaccurate or invent details. Check everything before
              you send it, and never add experience or numbers you do not have.
            </p>
          </>
        ),
      },
      {
        id: 'use',
        title: 'Fair use',
        body: (
          <>
            <p>Please do not:</p>
            <ul>
              <li>Use automated tools to send requests to the AI features or to get around the daily limit</li>
              <li>Try to access other people&apos;s accounts or data, or disrupt the service</li>
              <li>Use TalentScore to create misleading resumes or to impersonate someone</li>
            </ul>
            <p>Accounts that do this may be removed.</p>
          </>
        ),
      },
      {
        id: 'account',
        title: 'Your account',
        body: (
          <p>
            Keep your sign-in details to yourself. You can delete your account at any time from the account menu, which also deletes what
            you saved.
          </p>
        ),
      },
      {
        id: 'warranty',
        title: 'No warranty',
        body: (
          <p>
            TalentScore is provided as it is and as available. As far as the law allows, there is no warranty of any kind, and Abdeljalil
            Rajli is not liable for losses that come from using it, from a lost draft or from decisions made based on a score or AI output.
            Keep your own copy of anything important.
          </p>
        ),
      },
      {
        id: 'others',
        title: 'Other services',
        body: (
          <p>
            Sign-in, storage and AI features are provided by Google, and the site is hosted by Vercel. Their own terms also apply to how they
            handle your data.
          </p>
        ),
      },
      {
        id: 'changes',
        title: 'Changes',
        body: <p>These terms may be updated. The date at the top shows the latest version, and using the site after a change means you accept it.</p>,
      },
      {
        id: 'contact',
        title: 'Contact',
        body: <ContactLine />,
      },
    ]}
  />
);

export default Terms;
