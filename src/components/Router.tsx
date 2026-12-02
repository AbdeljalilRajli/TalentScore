import React, { Suspense, lazy, useEffect } from 'react';
import Layout from './Layout/Layout';

// Each page loads on demand, so the PDF and editor libraries only download where they are used.
const Home = lazy(() => import('../pages/Home'));
const Analyze = lazy(() => import('../pages/Analyze'));
const CoverLetter = lazy(() => import('../pages/CoverLetter'));
const Tracker = lazy(() => import('../pages/Tracker'));
const Templates = lazy(() => import('../pages/Templates'));
const LinkedIn = lazy(() => import('../pages/LinkedIn'));
const MyResumes = lazy(() => import('../pages/MyResumes'));
const Auth = lazy(() => import('../pages/Auth'));
const Dashboard = lazy(() => import('../pages/Dashboard'));
const NotFound = lazy(() => import('../pages/NotFound'));
const Privacy = lazy(() => import('../pages/Privacy'));
const Terms = lazy(() => import('../pages/Terms'));

const routes: Record<string, React.LazyExoticComponent<React.ComponentType>> = {
  '/': Home,
  '/login': Auth,
  '/analyze': Analyze,
  '/cover-letter': CoverLetter,
  '/tracker': Tracker,
  '/templates': Templates,
  '/linkedin': LinkedIn,
  '/my-resumes': MyResumes,
  '/dashboard': Dashboard,
  '/privacy': Privacy,
  '/terms': Terms,
};

// Browser tab titles, so tabs and history entries say which page they are
const TITLES: Record<string, string> = {
  '/analyze': 'Score a resume',
  '/cover-letter': 'Cover letters',
  '/tracker': 'Application tracker',
  '/templates': 'Resume builder',
  '/linkedin': 'LinkedIn profile',
  '/my-resumes': 'My resumes',
  '/dashboard': 'Dashboard',
  '/login': 'Sign in',
  '/privacy': 'Privacy',
  '/terms': 'Terms',
};
const HOME_TITLE = 'TalentScore — Score your resume against the exact job you want';

const PageFallback = () => (
  <div className="flex-1 flex items-center justify-center py-32" aria-busy="true">
    <span className="h-1 w-24 overflow-hidden rounded-full bg-neutral-900/10">
      <span className="block h-full w-1/3 rounded-full bg-neutral-900/40 animate-[loadbar_900ms_ease-in-out_infinite]" />
    </span>
  </div>
);

interface RouterProps {
  currentPath: string;
}

const Router: React.FC<RouterProps> = ({ currentPath: rawPath }) => {
  // /analyze/ and /analyze are the same page
  const currentPath = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
  const Page = routes[currentPath] ?? NotFound;

  useEffect(() => {
    const t = currentPath === '/' ? HOME_TITLE : routes[currentPath] ? `${TITLES[currentPath]} · TalentScore` : 'Page not found · TalentScore';
    document.title = t;
  }, [currentPath]);
  return (
    <Layout currentPath={currentPath}>
      <Suspense fallback={<PageFallback />}>
        <Page />
      </Suspense>
    </Layout>
  );
};

export default Router;
