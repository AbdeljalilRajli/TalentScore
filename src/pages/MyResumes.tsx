import React, { useEffect, useState } from 'react';
import { Plus, Trash2, FileText, AlertCircle, PenLine, FileSearch, Linkedin } from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { getResumes, deleteResume, type ResumeData } from '../firebase/resumeService';
import { resumeToText } from '../utils/resumeText';
import { PageHeader, Spinner, EmptyState } from '../components/ui';
import { useToast } from '../components/Toast';
import { firestoreMessage } from '../firebase/errors';

const go = (path: string) => {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
};

const formatDate = (ts: unknown) => {
  try {
    const t = ts as { toDate?: () => Date };
    const d = t?.toDate ? t.toDate() : new Date(ts as string);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
};

const templateName: Record<string, string> = { modern: 'Modern', classic: 'Classic', minimal: 'Minimal', technical: 'Technical' };

/** A small paper preview of the resume's first lines */
const Thumb = ({ r }: { r: ResumeData }) => (
  <div className="sheet h-44 overflow-hidden px-5 pt-5 text-[8px] leading-[1.5] text-neutral-500 select-none" aria-hidden="true">
    <p className="text-[11px] font-semibold text-neutral-900 leading-tight truncate">{r.fullName || 'Untitled resume'}</p>
    <p className="truncate">{r.professionalTitle}</p>
    <div className="mt-2 h-px bg-neutral-900/10" />
    {r.experience?.slice(0, 2).map((e) => (
      <div key={e.id} className="mt-2">
        <p className="text-neutral-800 font-medium truncate">{e.role}{e.company && `, ${e.company}`}</p>
        {e.bullets?.slice(0, 2).map((b, i) => <p key={i} className="truncate">• {b}</p>)}
      </div>
    ))}
    {!!r.skills?.length && <p className="mt-2 truncate">{r.skills.map((s) => s.name).join(', ')}</p>}
  </div>
);

const MyResumes: React.FC = () => {
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !user) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        setResumes(await getResumes(user.uid));
      } catch (e) {
        setError(firestoreMessage(e, 'load your resumes'));
      } finally {
        setLoading(false);
      }
    })();
  }, [isAuthenticated, user, authLoading]);

  const edit = (r: ResumeData) => {
    localStorage.setItem('editResumeData', JSON.stringify(r));
    localStorage.setItem('editResumeId', r.id || '');
    go('/templates');
  };

  const score = (r: ResumeData) => {
    sessionStorage.setItem('ts_prefill_resume', resumeToText(r));
    go('/analyze');
  };

  const remove = async (r: ResumeData) => {
    if (!user || !r.id) return;
    if (!window.confirm(`Delete "${r.fullName || 'Untitled resume'}"? This cannot be undone.`)) return;
    setDeleting(r.id);
    try {
      await deleteResume(user.uid, r.id);
      setResumes((list) => list.filter((x) => x.id !== r.id));
    } catch {
      showToast('Could not delete the resume', 'error');
    } finally {
      setDeleting(null);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex-1 flex items-center justify-center py-32 text-neutral-500">
        <Spinner className="w-5 h-5" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="container-premium pb-24">
        <PageHeader title="My resumes" />
        <div className="card">
          <EmptyState icon={FileText} title="Sign in to see your resumes" text="Resumes you save from the builder are kept in your account." action={<a href="/login" className="btn-primary">Sign in</a>} />
        </div>
      </div>
    );
  }

  return (
    <div className="container-premium pb-24">
      <PageHeader
        title="My resumes"
        description={resumes.length ? `${resumes.length} saved resume${resumes.length === 1 ? '' : 's'}` : undefined}
        actions={
          <a href="/templates" className="btn-primary h-10">
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            New resume
          </a>
        }
      />

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.5} />
          {error}
        </div>
      )}

      {resumes.length === 0 && !error ? (
        <div className="card">
          <EmptyState
            icon={FileText}
            title="No saved resumes yet"
            text="Build one from a template, or import the resume you already have, and save it to your account."
            action={<a href="/templates" className="btn-primary">Open the builder</a>}
          />
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {resumes.map((r) => (
            <li key={r.id} className="card p-4 flex flex-col">
              <button onClick={() => edit(r)} className="block text-left rounded-md focus-visible:ring-2" aria-label={`Edit ${r.fullName}`}>
                <Thumb r={r} />
              </button>
              <div className="mt-4 flex items-start justify-between gap-3 px-1">
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-neutral-900 truncate">{r.fullName || 'Untitled resume'}</p>
                  <p className="text-sm text-neutral-500 truncate">
                    {templateName[r.template || ''] || 'Modern'} template · {formatDate(r.updatedAt)}
                  </p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-neutral-900/10 flex items-center gap-1 -mx-1">
                <button onClick={() => edit(r)} className="btn-ghost h-8 px-2.5 text-sm">
                  <PenLine className="w-4 h-4" strokeWidth={1.5} />
                  Edit
                </button>
                <button onClick={() => score(r)} className="btn-ghost h-8 px-2.5 text-sm">
                  <FileSearch className="w-4 h-4" strokeWidth={1.5} />
                  Score
                </button>
                <button onClick={() => go('/linkedin')} className="btn-ghost h-8 px-2.5 text-sm" aria-label="LinkedIn profile">
                  <Linkedin className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  onClick={() => remove(r)}
                  disabled={deleting === r.id}
                  className="ml-auto h-8 w-8 inline-flex items-center justify-center rounded-md text-neutral-400 hover:text-error-500 hover:bg-neutral-900/5"
                  aria-label="Delete resume"
                >
                  {deleting === r.id ? <Spinner /> : <Trash2 className="w-4 h-4" strokeWidth={1.5} />}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MyResumes;
