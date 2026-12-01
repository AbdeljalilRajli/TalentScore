import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, FileText, LayoutDashboard, LogOut, Menu, Trash2, X } from 'lucide-react';
import { useAuth } from '../../firebase/AuthContext';
import DeleteAccountModal from '../DeleteAccountModal';
import Logo from '../Logo';

interface LayoutProps {
  children: ReactNode;
  currentPath?: string;
}

const NAV = [
  { href: '/analyze', label: 'Analyze' },
  { href: '/templates', label: 'Resume builder' },
  { href: '/cover-letter', label: 'Cover letters' },
  { href: '/tracker', label: 'Tracker' },
  { href: '/linkedin', label: 'LinkedIn' },
];

const Layout: React.FC<LayoutProps> = ({ children, currentPath = '/' }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  // The top nav is for the tools. Account pages (dashboard, saved resumes) live in the account menu.
  const links = NAV;
  const accountLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/my-resumes', label: 'My resumes', icon: FileText },
  ];
  const name = user?.displayName || user?.email || '';
  const initial = name.trim().charAt(0).toUpperCase() || 'U';

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!accountOpen) return;
    const close = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [accountOpen]);

  const linkClass = (href: string) =>
    `relative px-3 h-9 inline-flex items-center rounded-md text-sm transition-colors duration-150 ${
      currentPath === href
        ? 'text-neutral-900 bg-neutral-900/[0.06]'
        : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-900/[0.04]'
    }`;

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col">
      <header className="fixed top-0 z-50 w-full border-b border-neutral-900/10 bg-neutral-50/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-8">
            <a href="/" aria-label="TalentScore home">
              <Logo />
            </a>
            <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
              {links.map((l) => (
                <a key={l.href} href={l.href} className={linkClass(l.href)}>
                  {l.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <div className="relative hidden sm:block" ref={accountRef}>
                <button
                  onClick={() => setAccountOpen((o) => !o)}
                  className="h-9 w-9 rounded-full bg-mist text-neutral-900 text-sm font-medium inline-flex items-center justify-center transition-colors hover:bg-mist-dark/60"
                  aria-label="Account"
                  aria-expanded={accountOpen}
                >
                  {initial}
                </button>
                {accountOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl border border-neutral-900/10 bg-paper p-1.5 shadow-strong animate-fade-in">
                    <p className="px-3 pt-2 pb-2.5 text-sm text-neutral-600 truncate border-b border-neutral-900/10 mb-1">{name}</p>
                    {accountLinks.map((l) => (
                      <a
                        key={l.href}
                        href={l.href}
                        className={`flex h-9 items-center gap-2 rounded-md px-3 text-sm hover:bg-neutral-900/5 ${currentPath === l.href ? 'text-neutral-900 font-medium bg-neutral-900/[0.04]' : 'text-neutral-800'}`}
                      >
                        <l.icon className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
                        {l.label}
                      </a>
                    ))}
                    <button
                      onClick={() => logout()}
                      className="flex w-full h-9 items-center gap-2 rounded-md px-3 text-sm text-neutral-800 hover:bg-neutral-900/5"
                    >
                      <LogOut className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
                      Sign out
                    </button>
                    <div className="mt-1 pt-1 border-t border-neutral-900/10">
                      <button
                        onClick={() => {
                          setAccountOpen(false);
                          setDeleteOpen(true);
                        }}
                        className="flex w-full h-9 items-center gap-2 rounded-md px-3 text-sm text-error-600 hover:bg-error-50"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        Delete account
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <a href="/login" className="hidden sm:inline-flex h-9 items-center px-3 text-sm text-neutral-700 hover:text-neutral-900 transition-colors">
                Sign in
              </a>
            )}
            <a
              href="/analyze"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 px-4 rounded-lg bg-neutral-900 text-neutral-50 text-sm font-medium transition-colors hover:bg-neutral-800"
            >
              Score my resume
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </a>
            <button
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-md text-neutral-800 hover:bg-neutral-900/5"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-neutral-900/10 bg-neutral-50 animate-fade-in">
            <nav className="max-w-6xl mx-auto px-5 sm:px-8 py-3 flex flex-col" aria-label="Mobile">
              {links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  className={`h-11 flex items-center text-[15px] border-b border-neutral-900/5 ${
                    currentPath === l.href ? 'text-neutral-900 font-medium' : 'text-neutral-700'
                  }`}
                >
                  {l.label}
                </a>
              ))}
              {isAuthenticated && (
                <>
                  <p className="pt-5 pb-1 text-xs text-neutral-500">Account</p>
                  {accountLinks.map((l) => (
                    <a
                      key={l.href}
                      href={l.href}
                      className={`h-11 flex items-center gap-2.5 text-[15px] border-b border-neutral-900/5 ${
                        currentPath === l.href ? 'text-neutral-900 font-medium' : 'text-neutral-700'
                      }`}
                    >
                      <l.icon className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
                      {l.label}
                    </a>
                  ))}
                </>
              )}
              <div className="flex gap-2 pt-4 pb-1">
                {isAuthenticated ? (
                  <>
                    <button onClick={() => logout()} className="btn-secondary flex-1 h-10">
                      Sign out
                    </button>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        setDeleteOpen(true);
                      }}
                      className="btn-ghost h-10 text-error-600 hover:text-error-700 hover:bg-error-50"
                    >
                      Delete account
                    </button>
                  </>
                ) : (
                  <a href="/login" className="btn-secondary flex-1 h-10">
                    Sign in
                  </a>
                )}
                <a href="/analyze" className="btn-primary flex-1 h-10">
                  Score my resume
                </a>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col pt-16">{children}</main>

      <footer className="bg-neutral-900 text-neutral-200 mt-auto">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 gap-10 sm:grid-cols-3 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo inverted />
            <p className="mt-4 max-w-xs text-sm text-neutral-300">
              Score your resume against the job you want, fix what is missing and keep track of every application.
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-50 mb-3">Tools</p>
            <ul className="space-y-2 text-sm">
              <li><a href="/analyze" className="text-neutral-300 hover:text-neutral-50 transition-colors">Resume analysis</a></li>
              <li><a href="/templates" className="text-neutral-300 hover:text-neutral-50 transition-colors">Resume builder</a></li>
              <li><a href="/cover-letter" className="text-neutral-300 hover:text-neutral-50 transition-colors">Cover letters</a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-50 mb-3">Job search</p>
            <ul className="space-y-2 text-sm">
              <li><a href="/tracker" className="text-neutral-300 hover:text-neutral-50 transition-colors">Application tracker</a></li>
              <li><a href="/linkedin" className="text-neutral-300 hover:text-neutral-50 transition-colors">LinkedIn profile</a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-50 mb-3">About</p>
            <ul className="space-y-2 text-sm">
              <li><a href="/privacy" className="text-neutral-300 hover:text-neutral-50 transition-colors">Privacy</a></li>
              <li><a href="/terms" className="text-neutral-300 hover:text-neutral-50 transition-colors">Terms</a></li>
              <li><a href="https://github.com/AbdeljalilRajli/TalentScore" className="text-neutral-300 hover:text-neutral-50 transition-colors">Source on GitHub</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-neutral-50/10">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between text-xs text-neutral-400">
            <span>© {new Date().getFullYear()} TalentScore</span>
            <a href="https://www.3bdeljalil.com/" className="hover:text-neutral-200 transition-colors">Built by Abdeljalil</a>
          </div>
        </div>
      </footer>
      <DeleteAccountModal open={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </div>
  );
};

export default Layout;
