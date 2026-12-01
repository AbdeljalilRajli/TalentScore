import type { ReactNode } from 'react';
import { CONTACT_EMAIL, LEGAL_UPDATED, REPO_ISSUES_URL } from '../data/site';

/** A long-form page: title, a short summary box and numbered sections with a sticky contents list. */
export const LegalLayout = ({
  title,
  intro,
  summary,
  sections,
}: {
  title: string;
  intro: string;
  summary: string[];
  sections: Array<{ id: string; title: string; body: ReactNode }>;
}) => (
  <div className="container-premium pb-24">
    <div className="pt-12 md:pt-16 pb-10 max-w-2xl">
      <p className="font-mono text-xs text-neutral-500">Last updated {LEGAL_UPDATED}</p>
      <h1 className="mt-3 text-[34px] md:text-[42px] tracking-[-0.02em] leading-[1.08]">{title}</h1>
      <p className="mt-3 text-[17px] text-neutral-600">{intro}</p>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-[200px_minmax(0,1fr)] gap-10 lg:gap-16 items-start">
      <nav className="hidden lg:block sticky top-24" aria-label="On this page">
        <ol className="space-y-2 text-sm">
          {sections.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="grid grid-cols-[24px_1fr] text-neutral-600 hover:text-neutral-900 transition-colors">
                <span className="font-mono text-xs text-neutral-400 tabular pt-0.5">{String(i + 1).padStart(2, '0')}</span>
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="max-w-2xl">
        <div className="card p-5 sm:p-6">
          <p className="text-[15px] font-medium text-neutral-900">The short version</p>
          <ul className="mt-3 space-y-2 text-[15px] text-neutral-700">
            {summary.map((s) => (
              <li key={s} className="flex gap-3">
                <span className="mt-[9px] h-1 w-1 rounded-full bg-primary-500 shrink-0" />
                {s}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12 space-y-12">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="text-[22px] leading-tight tracking-[-0.01em] flex gap-3">
                <span className="font-mono text-sm text-neutral-400 tabular pt-1.5">{String(i + 1).padStart(2, '0')}</span>
                {s.title}
              </h2>
              <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-neutral-700 [&_a]:text-neutral-900 [&_a]:underline [&_a]:underline-offset-4 [&_a]:decoration-neutral-900/30 hover:[&_a]:decoration-neutral-900 [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_ul]:list-disc [&_li]:marker:text-neutral-300 [&_strong]:font-medium [&_strong]:text-neutral-900">
                {s.body}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  </div>
);

/** How to reach the project: an email once there is one, the GitHub issues page until then */
export const ContactLine = () =>
  CONTACT_EMAIL ? (
    <p>
      Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> and you will get a reply within a few days.
    </p>
  ) : (
    <p>
      Open an issue on the <a href={REPO_ISSUES_URL}>GitHub repository</a>. Please do not paste personal details or resume text in a public issue.
    </p>
  );
