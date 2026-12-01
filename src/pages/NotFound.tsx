import { ArrowRight } from 'lucide-react';

/** Unknown addresses land here instead of silently showing the homepage */
const NotFound = () => (
  <div className="container-premium flex-1 flex items-center py-24">
    <div className="max-w-lg">
      <p className="font-mono text-sm text-neutral-500">404</p>
      <h1 className="mt-3 text-[34px] md:text-[42px] tracking-[-0.02em] leading-[1.08]">
        This page is not in the pile
      </h1>
      <p className="mt-4 text-[17px] text-neutral-600">
        The link may be old or mistyped. Everything TalentScore does starts from one of these.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="/analyze" className="btn-primary">
          Score a resume
          <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
        </a>
        <a href="/" className="btn-secondary">
          Go to the homepage
        </a>
      </div>
    </div>
  </div>
);

export default NotFound;
