import React, { useEffect, useMemo, useState } from 'react';
import { Plus, ExternalLink, Trash2, KanbanSquare, BellRing, RotateCcw } from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { getApplications, addApplication, updateApplication, deleteApplication, type JobApplication } from '../firebase/trackerService';
import { PageHeader, Modal, Field, Spinner, EmptyState } from '../components/ui';
import { useToast } from '../components/Toast';
import { firestoreMessage } from '../firebase/errors';
import { ActionButton } from '../components/motion-ui';

type Status = JobApplication['status'];

const STATUS: Record<Status, { label: string; dot: string }> = {
  applied: { label: 'Applied', dot: 'bg-neutral-400' },
  interview: { label: 'Interviewing', dot: 'bg-primary-500' },
  offer: { label: 'Offer', dot: 'bg-success-500' },
  rejected: { label: 'Rejected', dot: 'bg-error-400' },
  ghosted: { label: 'No reply', dot: 'bg-neutral-300' },
};

const COLUMNS: Array<{ id: string; title: string; statuses: Status[]; dropAs: Status }> = [
  { id: 'applied', title: 'Applied', statuses: ['applied'], dropAs: 'applied' },
  { id: 'interview', title: 'Interviewing', statuses: ['interview'], dropAs: 'interview' },
  { id: 'offer', title: 'Offer', statuses: ['offer'], dropAs: 'offer' },
  { id: 'closed', title: 'Closed', statuses: ['rejected', 'ghosted'], dropAs: 'rejected' },
];

const today = () => new Date().toISOString().split('T')[0];

const ago = (date: string) => {
  const d = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 30 ? `${d} days ago` : new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const shortDate = (date: string) => new Date(date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

const blank: Partial<JobApplication> = { status: 'applied', appliedDate: today() };

const JobTracker: React.FC = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [apps, setApps] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<Partial<JobApplication> | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    try {
      setApps(await getApplications(user.uid));
    } catch (e) {
      showToast(firestoreMessage(e, 'load your applications'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && user) load();
    else if (!authLoading) setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, authLoading]);

  const stats = useMemo(() => {
    const total = apps.length;
    const responded = apps.filter((a) => ['interview', 'offer', 'rejected'].includes(a.status)).length;
    const scored = apps.filter((a) => typeof a.matchScore === 'number');
    return {
      total,
      responseRate: total ? Math.round((responded / total) * 100) : 0,
      interviews: apps.filter((a) => a.status === 'interview' || a.status === 'offer').length,
      offers: apps.filter((a) => a.status === 'offer').length,
      avgScore: scored.length ? Math.round(scored.reduce((s, a) => s + (a.matchScore ?? 0), 0) / scored.length) : null,
    };
  }, [apps]);

  const dueFollowUps = apps.filter((a) => a.followUpDate && a.followUpDate <= today() && (a.status === 'applied' || a.status === 'interview'));

  const setStatus = async (id: string, status: Status) => {
    if (!user) return;
    setApps((list) => list.map((a) => (a.id === id ? { ...a, status } : a)));
    try {
      await updateApplication(user.uid, id, { status });
    } catch {
      showToast('Could not update the status', 'error');
      load();
    }
  };

  const save = async () => {
    if (!user || !form?.company?.trim() || !form?.role?.trim()) return;
    setSaving(true);
    const data = {
      company: form.company.trim(),
      role: form.role.trim(),
      location: form.location?.trim() || '',
      salary: form.salary?.trim() || '',
      url: form.url?.trim() || '',
      notes: form.notes?.trim() || '',
      status: form.status || 'applied',
      appliedDate: form.appliedDate || today(),
      followUpDate: form.followUpDate || '',
    };
    try {
      if (form.id) await updateApplication(user.uid, form.id, data);
      else await addApplication(user.uid, data);
      await load();
      setSaving(false);
      setSaved(true);
      await new Promise((r) => setTimeout(r, 700));
      setSaved(false);
      setForm(null);
    } catch {
      showToast('Could not save the application', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id?: string) => {
    if (!user || !id) return;
    if (!window.confirm('Delete this application? This cannot be undone.')) return;
    try {
      await deleteApplication(user.uid, id);
      setApps((list) => list.filter((a) => a.id !== id));
      setForm(null);
    } catch {
      showToast('Could not delete the application', 'error');
    }
  };

  const rescore = (a: Partial<JobApplication>) => {
    if (!a.jobDescription || !a.resumeText) return;
    sessionStorage.setItem('ts_last_analysis', JSON.stringify({ resume: a.resumeText, job: a.jobDescription, source: `${a.company} application` }));
    window.history.pushState({}, '', '/analyze');
    window.dispatchEvent(new PopStateEvent('popstate'));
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
        <PageHeader title="Application tracker" description="Every application on one board, from applied to offer." />
        <div className="card">
          <EmptyState
            icon={KanbanSquare}
            title="Sign in to use the tracker"
            text="Applications are saved to your account so you can update them from any device."
            action={<a href="/login" className="btn-primary">Sign in</a>}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="container-premium pb-24">
      <PageHeader
        title="Application tracker"
        description="Drag a card to update its status. Applications saved from an analysis keep their match score."
        actions={
          <button onClick={() => setForm({ ...blank })} className="btn-primary h-10">
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            Add application
          </button>
        }
      />

      {/* Summary */}
      <dl className="grid grid-cols-2 md:grid-cols-4 gap-px bg-neutral-900/10 border-y border-neutral-900/10 mb-8">
        {[
          { label: 'Applications', value: String(stats.total) },
          { label: 'Response rate', value: stats.total ? `${stats.responseRate}%` : '—' },
          { label: 'Interviews', value: String(stats.interviews) },
          { label: 'Average match', value: stats.avgScore !== null ? String(stats.avgScore) : '—' },
        ].map((s) => (
          <div key={s.label} className="bg-neutral-50 py-5 pr-4 [&:nth-child(even)]:pl-5 md:[&:not(:first-child)]:pl-5">
            <dt className="text-sm text-neutral-500">{s.label}</dt>
            <dd className="mt-1 font-mono text-[28px] leading-none text-neutral-900 tabular">{s.value}</dd>
          </div>
        ))}
      </dl>

      {dueFollowUps.length > 0 && (
        <div className="mb-8 rounded-xl border border-neutral-900/10 bg-paper px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="flex items-center gap-2 text-neutral-900 font-medium">
            <BellRing className="w-4 h-4 text-primary-500" strokeWidth={1.5} />
            Follow up
          </span>
          {dueFollowUps.map((a) => (
            <button key={a.id} onClick={() => setForm(a)} className="text-neutral-700 underline underline-offset-4 decoration-neutral-900/20 hover:decoration-neutral-900">
              {a.company}
            </button>
          ))}
        </div>
      )}

      {apps.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={KanbanSquare}
            title="No applications yet"
            text="Add one by hand, or score your resume against a job post and save it from the results."
            action={
              <div className="flex gap-2">
                <a href="/analyze" className="btn-secondary h-10">Score a resume</a>
                <button onClick={() => setForm({ ...blank })} className="btn-primary h-10">Add application</button>
              </div>
            }
          />
        </div>
      ) : (
        <div className="-mx-5 sm:mx-0 px-5 sm:px-0 overflow-x-auto">
          <div className="grid grid-cols-[repeat(4,minmax(240px,1fr))] gap-4 min-w-[1000px] lg:min-w-0">
            {COLUMNS.map((col) => {
              const items = apps.filter((a) => col.statuses.includes(a.status));
              return (
                <section
                  key={col.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverCol(col.id);
                  }}
                  onDragLeave={() => setOverCol((c) => (c === col.id ? null : c))}
                  onDrop={() => {
                    const app = apps.find((a) => a.id === dragId);
                    if (app?.id && !col.statuses.includes(app.status)) setStatus(app.id, col.dropAs);
                    setDragId(null);
                    setOverCol(null);
                  }}
                  className={`rounded-2xl p-2 min-h-[320px] transition-colors duration-150 ${overCol === col.id ? 'bg-primary-50' : 'bg-neutral-900/[0.03]'}`}
                >
                  <header className="flex items-center justify-between px-2 pt-1.5 pb-3">
                    <h2 className="text-sm font-medium tracking-normal text-neutral-800">{col.title}</h2>
                    <span className="font-mono text-xs text-neutral-500 tabular">{items.length}</span>
                  </header>
                  <ul className="space-y-2">
                    {items.map((a) => (
                      <li
                        key={a.id}
                        draggable
                        onDragStart={() => setDragId(a.id || null)}
                        onDragEnd={() => setDragId(null)}
                        onClick={() => setForm(a)}
                        className={`group cursor-pointer rounded-xl border border-neutral-900/10 bg-paper p-3.5 transition-[border-color,opacity] duration-150 hover:border-neutral-900/25 ${dragId === a.id ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[15px] font-medium text-neutral-900 truncate">{a.company}</p>
                            <p className="text-sm text-neutral-600 truncate">{a.role}</p>
                          </div>
                          {typeof a.matchScore === 'number' && (
                            <span className="font-mono text-sm text-neutral-700 tabular shrink-0" title="Match score when saved">
                              {a.matchScore}
                            </span>
                          )}
                        </div>
                        <div className="mt-3 flex items-center gap-2 text-xs text-neutral-500">
                          {col.id === 'closed' && <span className={`w-1.5 h-1.5 rounded-full ${STATUS[a.status].dot}`} />}
                          {col.id === 'closed' && <span>{STATUS[a.status].label}</span>}
                          {col.id !== 'closed' && <span>{ago(a.appliedDate)}</span>}
                          {a.followUpDate && col.id !== 'closed' && (
                            <span className={`ml-auto ${a.followUpDate <= today() ? 'text-primary-600 font-medium' : ''}`}>
                              Follow up {shortDate(a.followUpDate)}
                            </span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      )}

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.id ? form.company || 'Application' : 'Add application'}
        description={form?.id && typeof form.matchScore === 'number' ? `Match score ${form.matchScore} when saved` : undefined}
        footer={
          <>
            {form?.id && (
              <button onClick={() => remove(form.id)} className="btn-ghost mr-auto text-error-600 hover:text-error-700 hover:bg-error-50">
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                Delete
              </button>
            )}
            <button onClick={() => setForm(null)} className="btn-ghost">Cancel</button>
            <ActionButton
              onClick={save}
              disabled={!form?.company?.trim() || !form?.role?.trim()}
              busy={saving}
              done={saved}
              label="Save"
              busyLabel="Saving"
              doneLabel="Saved"
              className="btn-primary h-10 min-w-[96px]"
            />
          </>
        }
      >
        {form && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Company">
                <input className="field" value={form.company || ''} onChange={(e) => setForm({ ...form, company: e.target.value })} />
              </Field>
              <Field label="Role">
                <input className="field" value={form.role || ''} onChange={(e) => setForm({ ...form, role: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Status">
                <select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Status })}>
                  {(Object.keys(STATUS) as Status[]).map((s) => (
                    <option key={s} value={s}>{STATUS[s].label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Applied on">
                <input type="date" className="field" value={form.appliedDate || ''} onChange={(e) => setForm({ ...form, appliedDate: e.target.value })} />
              </Field>
              <Field label="Follow up on">
                <input type="date" className="field" value={form.followUpDate || ''} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Location" hint="optional">
                <input className="field" value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </Field>
              <Field label="Salary" hint="optional">
                <input className="field" value={form.salary || ''} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
              </Field>
            </div>
            <Field label="Job link" hint="optional">
              <div className="flex gap-2">
                <input className="field" type="url" value={form.url || ''} onChange={(e) => setForm({ ...form, url: e.target.value })} />
                {form.url && (
                  <a href={form.url} target="_blank" rel="noopener noreferrer" className="btn-secondary h-[42px] px-3 shrink-0" aria-label="Open job link">
                    <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
                  </a>
                )}
              </div>
            </Field>
            <Field label="Notes" hint="optional">
              <textarea className="field h-24 resize-none" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
            {form.jobDescription && form.resumeText && (
              <button onClick={() => rescore(form)} className="btn-ghost -ml-3 text-sm">
                <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
                Score again with the saved job post
              </button>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default JobTracker;
