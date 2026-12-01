import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import {
  LayoutTemplate, FileText, Briefcase, GraduationCap, Wrench, Download, X, Plus, Save,
  ChevronRight, Check, ArrowLeft, Upload, FileSearch, GripVertical,
} from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { saveResume, updateResume, type ResumeData as SavedResume } from '../firebase/resumeService';
import { PageHeader, Segmented, Spinner, Modal } from '../components/ui';
import { ActionButton } from '../components/motion-ui';
import { canUse } from '../data/features';
import { useToast } from '../components/Toast';
import { extractResumeText } from '../utils/extract';
import { aiParseResume } from '../utils/ai';
import { parsedToResume, resumeToText } from '../utils/resumeText';

interface ResumeData {
  fullName: string;
  professionalTitle: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  summary: string;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  skills: SkillEntry[];
  projects: ProjectEntry[];
  certifications: CertificationEntry[];
}

interface ExperienceEntry {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

interface EducationEntry {
  id: string;
  school: string;
  degree: string;
  graduationDate: string;
  description: string;
}

interface SkillEntry {
  id: string;
  name: string;
}

interface ProjectEntry {
  id: string;
  name: string;
  link: string;
  startDate: string;
  endDate: string;
  associatedExperience: string;
  description: string;
}

interface CertificationEntry {
  id: string;
  name: string;
  dateAcquired: string;
  description: string;
}

type SectionType = 'summary' | 'experience' | 'education' | 'skills' | 'projects' | 'certifications';

interface SectionOrderItem {
  id: SectionType;
  label: string;
  icon: React.ElementType;
}

const initialResumeData: ResumeData = {
  fullName: '',
  professionalTitle: '',
  email: '',
  phone: '',
  location: '',
  website: '',
  linkedin: '',
  summary: '',
  experience: [{ id: '1', company: '', role: '', startDate: '', endDate: '', bullets: [''] }],
  education: [{ id: '1', school: '', degree: '', graduationDate: '', description: '' }],
  skills: [],
  projects: [],
  certifications: []
};

const templates = [
  {
    id: 'modern',
    name: 'Modern Professional',
    description: 'Bold name, teal section titles and a rule under the header. Confident without leaving the page to chance.',
    traits: ['Sans serif', 'Teal accents', 'Links on the right'],
    bestFor: 'Product, design, marketing',
  },
  {
    id: 'classic',
    name: 'Classic Executive',
    description: 'Centered header, Georgia serif and ruled section titles. Reads like a printed CV.',
    traits: ['Serif', 'Centered header', 'Ruled sections'],
    bestFor: 'Finance, law, senior roles',
  },
  {
    id: 'minimal',
    name: 'Minimal Clean',
    description: 'A light name, no color and generous space. Lets strong content carry the page.',
    traits: ['Light weight', 'No color', 'Open spacing'],
    bestFor: 'Creative roles, short resumes',
  },
  {
    id: 'technical',
    name: 'Technical Skills',
    description: 'Monospace type and an accent bar on the header. Feels at home next to a GitHub profile.',
    traits: ['Monospace', 'Accent bar', 'Dense'],
    bestFor: 'Engineering, data, IT',
  },
];

const DEFAULT_ORDER: SectionOrderItem[] = [
  { id: 'summary', label: 'Summary', icon: FileText },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'projects', label: 'Projects', icon: LayoutTemplate },
  { id: 'certifications', label: 'Certifications', icon: Check },
];

/** A saved section order (ids) mapped back to the builder sections, falling back to the default */
const orderFrom = (ids?: string[]) => {
  if (!ids?.length) return DEFAULT_ORDER;
  const out = ids.map((id) => DEFAULT_ORDER.find((s) => s.id === id)).filter(Boolean) as SectionOrderItem[];
  return out.length === DEFAULT_ORDER.length ? out : DEFAULT_ORDER;
};

/** A fictional resume used to show what each layout looks like when it is filled in */
const SAMPLE_RESUME: ResumeData = {
  fullName: 'John Doe',
  professionalTitle: 'Senior Product Manager',
  email: 'john.doe@example.com',
  phone: '+212 612 345 678',
  location: 'Casablanca',
  website: 'johndoe.com',
  linkedin: 'linkedin.com/in/johndoe',
  summary:
    'Product manager with 7 years in fintech and marketplaces. I turn research and data into roadmaps engineers trust, and I like shipping small and often.',
  experience: [
    {
      id: 's1',
      company: 'Atlas Pay',
      role: 'Senior Product Manager',
      startDate: '2021',
      endDate: 'Present',
      bullets: [
        'Led the checkout redesign across web and mobile, lifting conversion by 18% in two quarters',
        'Set up weekly experiment reviews with design and data, running 40+ A/B tests a year',
        'Grew the payments team from 4 to 11 engineers and wrote the hiring scorecards',
      ],
    },
    {
      id: 's2',
      company: 'Souk Market',
      role: 'Product Manager',
      startDate: '2018',
      endDate: '2021',
      bullets: [
        'Launched seller analytics used by 12,000 merchants within six months',
        'Cut support tickets by 30% by rebuilding onboarding around the top five questions',
      ],
    },
  ],
  education: [
    { id: 'e1', school: 'Mohammed V University', degree: 'MSc Computer Science', graduationDate: '2017', description: '' },
  ],
  skills: ['Roadmapping', 'A/B testing', 'SQL', 'Figma', 'User research', 'Jira', 'Stakeholder management', 'Pricing'].map((name, i) => ({ id: `k${i}`, name })),
  projects: [
    {
      id: 'p1',
      name: 'Open Banking Toolkit',
      link: '',
      startDate: '2023',
      endDate: '',
      associatedExperience: '',
      description: 'Internal toolkit that cut partner integration time from six weeks to ten days.',
    },
  ],
  certifications: [{ id: 'c1', name: 'Pragmatic Institute PMC III', dateAcquired: '2022', description: '' }],
};

/**
  The real template, rendered at full width and scaled to fit its card.
  While the card is hovered the page scrolls slowly so the whole layout can be seen.
*/
export function LivePage({ template, data, playing, order }: { template: string; data: ResumeData; playing: boolean; order?: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [travel, setTravel] = useState(0);

  useLayoutEffect(() => {
    const el = box.current;
    const pg = page.current;
    if (!el || !pg) return;
    const measure = () => {
      const sc = el.clientWidth / 800;
      setScale(sc);
      setTravel(Math.max(0, pg.offsetHeight * sc - el.clientHeight));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(pg);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className="relative h-full overflow-hidden">
      <div
        style={{
          transform: `translateY(${playing ? -travel : 0}px)`,
          transition: `transform ${playing ? Math.max(1400, travel * 10) : 700}ms cubic-bezier(0.45, 0, 0.25, 1) ${playing ? 250 : 0}ms`,
        }}
      >
        <div ref={page} inert style={{ width: 800, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          <ResumePreview template={template} data={data} sectionOrder={orderFrom(order)} />
        </div>
      </div>
    </div>
  );
}

function TemplatePicker({
  draft,
  onPick,
  onContinue,
}: {
  draft: ResumeData | null;
  onPick: (id: string) => void;
  onContinue: () => void;
}) {
  const [active, setActive] = useState<string | null>(null);
  const [source, setSource] = useState<'sample' | 'draft'>('sample');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, []);
  const data = source === 'draft' && draft ? draft : SAMPLE_RESUME;

  return (
    <div className="container-premium pb-24">
      <PageHeader
        title="Resume builder"
        description="Pick a layout, fill it in or import the resume you already have, and export a PDF. Every template is a single text layer that ATS parsers can read."
        actions={
          draft ? (
            <button onClick={onContinue} className="btn-secondary h-10">
              Continue draft{draft.fullName ? `: ${draft.fullName}` : ''}
            </button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <p className="text-sm text-neutral-500">Hover a layout to see the whole page</p>
        {draft && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-neutral-500">Preview with</span>
            <Segmented
              value={source}
              onChange={setSource}
              options={[
                { value: 'sample', label: 'Sample' },
                { value: 'draft', label: 'My draft' },
              ]}
            />
          </div>
        )}
      </div>

      <ul className={`grid grid-cols-1 md:grid-cols-2 gap-6 ${ready ? 'is-in' : ''}`}>
        {templates.map((t, i) => (
          <li key={t.id} className="reveal" style={{ '--d': `${i * 90}ms` } as React.CSSProperties}>
            <button
              onClick={() => onPick(t.id)}
              onMouseEnter={() => setActive(t.id)}
              onMouseLeave={() => setActive((a) => (a === t.id ? null : a))}
              onFocus={() => setActive(t.id)}
              onBlur={() => setActive((a) => (a === t.id ? null : a))}
              className="group w-full h-full text-left rounded-2xl border border-neutral-900/10 bg-paper p-3 flex flex-col transition-[border-color,box-shadow] duration-200 hover:border-neutral-900/20 hover:shadow-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
            >
              {/* The page bleeds off the bottom of its tray, like a sheet half out of a folder */}
              <div className="relative h-[320px] sm:h-[400px] rounded-xl bg-neutral-100 overflow-hidden px-8 pt-8 sm:px-12 sm:pt-10">
                <div className="h-full rounded-t-[4px] bg-white shadow-sheet transition-transform duration-500 ease-out group-hover:-translate-y-1.5">
                  <LivePage template={t.id} data={data} playing={active === t.id} />
                </div>
                <span className="absolute top-3 right-3 font-mono text-[11px] text-neutral-400 tabular">{String(i + 1).padStart(2, '0')}</span>
              </div>

              <div className="flex-1 flex flex-col px-3 pt-5 pb-2">
                <p className="text-[17px] font-medium text-neutral-900">{t.name}</p>
                <p className="mt-1 text-[15px] text-neutral-600">{t.description}</p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {t.traits.map((tr) => (
                    <li key={tr} className="inline-flex h-6 items-center rounded-md bg-neutral-900/[0.05] px-2 text-xs text-neutral-700">
                      {tr}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-5">
                  <div className="pt-4 border-t border-neutral-900/10 flex items-center justify-between gap-4">
                    <span className="text-sm text-neutral-500 truncate">
                      Best for <span className="text-neutral-800">{t.bestFor}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-neutral-900 shrink-0">
                      Use this layout
                      <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.5} />
                    </span>
                  </div>
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Templates() {
  const { isAuthenticated, user } = useAuth();
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [resumeData, setResumeData] = useState<ResumeData>(initialResumeData);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const isDesktop = typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [sectionOrder, setSectionOrder] = useState<SectionOrderItem[]>(DEFAULT_ORDER);
  const [draggedItem, setDraggedItem] = useState<SectionType | null>(null);
  const [dragOverItem, setDragOverItem] = useState<SectionType | null>(null);
  const [savingResume, setSavingResume] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  // The saved resume being edited. Saving again updates it instead of adding a copy.
  const [editingId, setEditingId] = useState<string | null>(null);
  const pendingAction = useRef<'save' | 'download' | null>(null);
  const restored = useRef(false);
  const [importing, setImporting] = useState(false);
  const { showToast } = useToast();

  // Fill the form from an existing resume: text is read in the browser, one AI call structures it
  const handleImport = async (file: File) => {
    setImporting(true);
    try {
      const text = await extractResumeText(file);
      const parsed = await aiParseResume(text);
      setResumeData((prev) => parsedToResume(parsed, prev as unknown as SavedResume) as unknown as ResumeData);
      showToast('Resume imported. Check each section before exporting', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not import that file', 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleScore = () => {
    sessionStorage.setItem('ts_prefill_resume', resumeToText(resumeData as unknown as SavedResume));
    window.history.pushState({}, '', '/analyze');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const handleDragStart = (sectionId: SectionType) => {
    setDraggedItem(sectionId);
  };

  const handleDragOver = (e: React.DragEvent, sectionId: SectionType) => {
    e.preventDefault();
    if (draggedItem && draggedItem !== sectionId) {
      setDragOverItem(sectionId);
    }
  };

  const handleDragLeave = () => {
    setDragOverItem(null);
  };

  const handleDrop = (e: React.DragEvent, targetId: SectionType) => {
    e.preventDefault();
    if (!draggedItem || draggedItem === targetId) {
      setDraggedItem(null);
      setDragOverItem(null);
      return;
    }

    const newOrder = [...sectionOrder];
    const draggedIndex = newOrder.findIndex(s => s.id === draggedItem);
    const targetIndex = newOrder.findIndex(s => s.id === targetId);

    if (draggedIndex !== -1 && targetIndex !== -1) {
      const [removed] = newOrder.splice(draggedIndex, 1);
      newOrder.splice(targetIndex, 0, removed);
      setSectionOrder(newOrder);
    }

    setDraggedItem(null);
    setDragOverItem(null);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverItem(null);
  };

  // Restore resume data from localStorage after login
  useEffect(() => {
    // Once only: React runs effects twice in development
    if (restored.current) return;
    restored.current = true;

    // A tailored version sent from the results: structure it into the form, as a new resume
    const tailored = sessionStorage.getItem('ts_tailored_text');
    if (tailored) {
      sessionStorage.removeItem('ts_tailored_text');
      setSelectedTemplate('modern');
      setImporting(true);
      aiParseResume(tailored)
        .then((parsed) => {
          setResumeData(parsedToResume(parsed, initialResumeData as unknown as SavedResume) as unknown as ResumeData);
          showToast('Tailored resume loaded. Check it, then save it as a new resume', 'success');
        })
        .catch((e) => showToast(e instanceof Error ? e.message : 'Could not load the tailored resume', 'error'))
        .finally(() => setImporting(false));
      return;
    }

    // Check for edit resume data from MyResumes page first
    const editResumeData = localStorage.getItem('editResumeData');
    
    if (editResumeData) {
      const parsed = JSON.parse(editResumeData);
      setResumeData(parsed);
      setSelectedTemplate(parsed.template || 'modern');
      if (parsed.sectionOrder) {
        const newOrder = parsed.sectionOrder
          .map((id: string) => sectionOrder.find(s => s.id === id))
          .filter(Boolean) as SectionOrderItem[];
        if (newOrder.length === sectionOrder.length) {
          setSectionOrder(newOrder);
        }
      }
      setEditingId(localStorage.getItem('editResumeId') || parsed.id || null);
      // Clear the edit data so it doesn't reload on refresh
      localStorage.removeItem('editResumeData');
      localStorage.removeItem('editResumeId');
      return;
    }
    
    // Check for pending resume data from download flow
    const savedResume = localStorage.getItem('pendingResumeData');
    const savedTemplate = localStorage.getItem('pendingResumeTemplate');
    if (savedResume && savedTemplate) {
      setResumeData(JSON.parse(savedResume));
      setSelectedTemplate(savedTemplate);
      localStorage.removeItem('pendingResumeData');
      localStorage.removeItem('pendingResumeTemplate');
      // Save or PDF was asked for before signing in: finish it once sign-in is confirmed (see below)
      pendingAction.current = localStorage.getItem('pendingResumeAction') === 'save' ? 'save' : 'download';
      localStorage.removeItem('pendingResumeAction');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reads saved state once on mount
  }, []);

  // Firebase confirms sign-in a moment after the page loads, so wait for it before the pending action
  useEffect(() => {
    if (!isAuthenticated || !pendingAction.current) return;
    const t = setTimeout(() => {
      const action = pendingAction.current;
      if (!action) return;
      pendingAction.current = null;
      if (action === 'save') handleSaveResume();
      else if (resumeRef.current) downloadResume();
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the handlers read the latest render's data
  }, [isAuthenticated]);

  // Save resume data to localStorage for LinkedIn optimizer
  useEffect(() => {
    localStorage.setItem('lastResumeData', JSON.stringify(resumeData));
  }, [resumeData]);

  const handleInputChange = (field: keyof ResumeData, value: string) => {
    setResumeData(prev => ({ ...prev, [field]: value }));
  };

  const handleExperienceChange = (index: number, field: keyof ExperienceEntry, value: string) => {
    const newExperience = [...resumeData.experience];
    newExperience[index] = { ...newExperience[index], [field]: value };
    setResumeData(prev => ({ ...prev, experience: newExperience }));
  };

  const handleEducationChange = (index: number, field: keyof EducationEntry, value: string) => {
    const newEducation = [...resumeData.education];
    newEducation[index] = { ...newEducation[index], [field]: value };
    setResumeData(prev => ({ ...prev, education: newEducation }));
  };

  const addBullet = (expIndex: number) => {
    const newExperience = [...resumeData.experience];
    newExperience[expIndex] = {
      ...newExperience[expIndex],
      bullets: [...(newExperience[expIndex].bullets || []), '']
    };
    setResumeData(prev => ({ ...prev, experience: newExperience }));
  };

  const updateBullet = (expIndex: number, bulletIndex: number, value: string) => {
    const newExperience = [...resumeData.experience];
    const newBullets = [...(newExperience[expIndex].bullets || [])];
    newBullets[bulletIndex] = value;
    newExperience[expIndex] = { ...newExperience[expIndex], bullets: newBullets };
    setResumeData(prev => ({ ...prev, experience: newExperience }));
  };

  const removeBullet = (expIndex: number, bulletIndex: number) => {
    const newExperience = [...resumeData.experience];
    const newBullets = (newExperience[expIndex].bullets || []).filter((_, i) => i !== bulletIndex);
    newExperience[expIndex] = { ...newExperience[expIndex], bullets: newBullets };
    setResumeData(prev => ({ ...prev, experience: newExperience }));
  };

  const addEducation = () => {
    setResumeData(prev => ({
      ...prev,
      education: [...prev.education, { 
        id: Date.now().toString(), 
        school: '', 
        degree: '', 
        graduationDate: '',
        description: ''
      }]
    }));
  };

  const addExperience = () => {
    setResumeData(prev => ({
      ...prev,
      experience: [...prev.experience, { 
        id: Date.now().toString(), 
        company: '', 
        role: '', 
        startDate: '', 
        endDate: '', 
        bullets: [''] 
      }]
    }));
  };

  const addSkill = () => {
    setResumeData(prev => ({
      ...prev,
      skills: [...prev.skills, { id: Date.now().toString(), name: '' }]
    }));
  };

  const updateSkill = (index: number, name: string) => {
    const newSkills = [...resumeData.skills];
    newSkills[index] = { ...newSkills[index], name };
    setResumeData(prev => ({ ...prev, skills: newSkills }));
  };

  const removeSkill = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== index)
    }));
  };

  const removeExperience = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index)
    }));
  };

  const removeEducation = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index)
    }));
  };

  const addProject = () => {
    setResumeData(prev => ({
      ...prev,
      projects: [...prev.projects, { 
        id: Date.now().toString(), 
        name: '', 
        link: '',
        startDate: '', 
        endDate: '', 
        associatedExperience: '',
        description: ''
      }]
    }));
  };

  const updateProject = (index: number, field: keyof ProjectEntry, value: string) => {
    const newProjects = [...resumeData.projects];
    newProjects[index] = { ...newProjects[index], [field]: value };
    setResumeData(prev => ({ ...prev, projects: newProjects }));
  };

  const removeProject = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== index)
    }));
  };

  const addCertification = () => {
    setResumeData(prev => ({
      ...prev,
      certifications: [...prev.certifications, { 
        id: Date.now().toString(), 
        name: '', 
        dateAcquired: '', 
        description: ''
      }]
    }));
  };

  const updateCertification = (index: number, field: keyof CertificationEntry, value: string) => {
    const newCerts = [...resumeData.certifications];
    newCerts[index] = { ...newCerts[index], [field]: value };
    setResumeData(prev => ({ ...prev, certifications: newCerts }));
  };

  const removeCertification = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      certifications: prev.certifications.filter((_, i) => i !== index)
    }));
  };

  const resumeRef = useRef<HTMLDivElement>(null);

  const handleSaveResume = async () => {
    
    if (!isAuthenticated || !user?.uid) {
      // Keep everything so sign-in can bring the person straight back and finish the save
      localStorage.setItem('pendingResumeData', JSON.stringify(resumeData));
      localStorage.setItem('pendingResumeTemplate', selectedTemplate || 'modern');
      localStorage.setItem('pendingResumeAction', 'save');
      setShowAuthModal(true);
      return;
    }
    
    setSavingResume(true);
    setSaveSuccess(false);
    
    try {
      // Firestore rejects undefined values, and the id lives in the document path, not its fields
      // createdAt/updatedAt come back as plain objects after a trip through localStorage, so never write them back
      const { id: _id, createdAt: _c, updatedAt: _u, ...fields } = resumeData as ResumeData & { id?: string; createdAt?: unknown; updatedAt?: unknown };
      void _id; void _c; void _u;
      const payload = { ...fields, template: selectedTemplate || 'modern', sectionOrder: sectionOrder.map(s => s.id) };
      let savedAsNew = false;
      if (editingId) {
        try {
          await updateResume(user.uid, editingId, payload);
        } catch (e) {
          // Deleted in another tab or device: keep the work by saving it as a new resume
          if ((e as { code?: string })?.code !== 'not-found') throw e;
          setEditingId(await saveResume(user.uid, payload));
          savedAsNew = true;
        }
      } else {
        setEditingId(await saveResume(user.uid, payload));
      }
      if (savedAsNew) showToast('The original was deleted, so this was saved as a new resume', 'info');
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 1800);
    } catch (error: unknown) {
      console.error('Failed to save resume:', error);
      showToast(`Could not save the resume: ${(error as Error)?.message || 'unknown error'}`, 'error');
    } finally {
      setSavingResume(false);
    }
  };

  const handleDownloadClick = () => {
    // Free for everyone today. If PDF export ever needs an account or a plan, change it in data/features.ts
    if (!canUse('pdfExport', { signedIn: isAuthenticated })) {
      localStorage.setItem('pendingResumeData', JSON.stringify(resumeData));
      localStorage.setItem('pendingResumeTemplate', selectedTemplate || 'modern');
      localStorage.setItem('pendingResumeAction', 'download');
      setShowAuthModal(true);
      return;
    }
    downloadResume();
  };

  // Real text PDF through the browser's Save as PDF, readable by ATS parsers
  const downloadResume = async () => {
    if (!resumeRef.current) return;
    const name = (resumeData.fullName || 'Resume').trim().replace(/\s+/g, '_');
    try {
      const { printResume } = await import('../utils/printResume');
      showToast('In the print window, choose Save as PDF as the destination', 'info');
      await printResume(resumeRef.current.innerHTML, `${name}_resume`);
    } catch (error) {
      console.error('PDF export failed:', error);
      showToast('Could not open the print window. Try again', 'error');
    }
  };

  const redirectToLogin = () => {
    window.history.pushState({}, '', '/login');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  if (!selectedTemplate) {
    const draft = (() => {
      try {
        const d = JSON.parse(localStorage.getItem('lastResumeData') || 'null');
        return d && (d.fullName || d.experience?.some((e: ExperienceEntry) => e.company)) ? (d as ResumeData) : null;
      } catch {
        return null;
      }
    })();
    return (
      <TemplatePicker
        draft={draft}
        onPick={setSelectedTemplate}
        onContinue={() => {
          if (!draft) return;
          setResumeData(draft);
          setSelectedTemplate('modern');
        }}
      />
    );
  }

  return (
    <div className="pb-24">
      {/* Top bar */}
      <div className="sticky top-16 z-30 border-b border-neutral-900/10 bg-neutral-50/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setSelectedTemplate(null)} className="btn-ghost h-8 px-2 -ml-2 text-sm">
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Layouts</span>
            </button>
            <span className="h-5 w-px bg-neutral-900/10" />
            <select
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              className="h-8 rounded-md bg-transparent text-sm font-medium text-neutral-900 pr-6 focus:outline-none cursor-pointer"
              aria-label="Layout"
            >
              {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <label className="btn-ghost h-9 px-3 text-sm cursor-pointer" title="Fill the form from an existing resume file">
              {importing ? <Spinner /> : <Upload className="w-4 h-4" strokeWidth={1.5} />}
              <span className="hidden md:inline">{importing ? 'Importing' : 'Import resume'}</span>
              <input type="file" accept=".pdf,.docx,.txt" className="sr-only" disabled={importing} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) handleImport(f); }} />
            </label>
            <button onClick={handleScore} disabled={!resumeData.fullName} className="btn-ghost h-9 px-3 text-sm" title="Score this resume against a job post">
              <FileSearch className="w-4 h-4" strokeWidth={1.5} />
              <span className="hidden md:inline">Score</span>
            </button>
            <ActionButton
              onClick={handleSaveResume}
              disabled={!resumeData.fullName}
              busy={savingResume}
              done={saveSuccess}
              icon={<Save className="w-4 h-4" strokeWidth={1.5} />}
              label="Save"
              busyLabel="Saving"
              doneLabel="Saved"
              className="btn-secondary h-9 px-3 text-sm"
            />
            <button onClick={handleDownloadClick} disabled={!resumeData.fullName} className="btn-primary h-9 px-3 text-sm">
              <Download className="w-4 h-4" strokeWidth={1.5} />
              PDF
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Editor */}
        <div>
          <div className="lg:hidden mb-6">
            <Segmented
              value={activeTab}
              onChange={setActiveTab}
              options={[
                { value: 'edit', label: 'Edit' },
                { value: 'preview', label: 'Preview' },
              ]}
            />
          </div>

          {activeTab === 'edit' || isDesktop ? (
            <div className="space-y-6">
              {/* Personal Info */}
              <div className="card p-5 sm:p-6">
                <h2 className="text-[17px] font-medium tracking-normal text-neutral-900 mb-4">Contact details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="label">Full name</label>
                    <input
                      type="text"
                      value={resumeData.fullName}
                      onChange={(e) => handleInputChange('fullName', e.target.value)}
                      className="field"
                      placeholder=""
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Professional title</label>
                    <input
                      type="text"
                      value={resumeData.professionalTitle}
                      onChange={(e) => handleInputChange('professionalTitle', e.target.value)}
                      className="field"
                      placeholder="e.g., Software Engineer, Marketing Manager"
                    />
                  </div>
                  <div>
                    <label className="label">Email</label>
                    <input
                      type="email"
                      value={resumeData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      className="field"
                      placeholder="john@example.com"
                    />
                  </div>
                  <div>
                    <label className="label">Phone</label>
                    <input
                      type="tel"
                      value={resumeData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      className="field"
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>
                  <div>
                    <label className="label">Location</label>
                    <input
                      type="text"
                      value={resumeData.location}
                      onChange={(e) => handleInputChange('location', e.target.value)}
                      className="field"
                      placeholder="City, country"
                    />
                  </div>
                  <div>
                    <label className="label">Website</label>
                    <input
                      type="url"
                      value={resumeData.website}
                      onChange={(e) => handleInputChange('website', e.target.value)}
                      className="field"
                      placeholder="portfolio.com"
                    />
                  </div>
                  <div>
                    <label className="label">LinkedIn</label>
                    <input
                      type="text"
                      value={resumeData.linkedin}
                      onChange={(e) => handleInputChange('linkedin', e.target.value)}
                      className="field"
                      placeholder="linkedin.com/in/johndoe"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Sections based on sectionOrder */}
              {sectionOrder.map((section) => {
                const isDragged = draggedItem === section.id;
                const isDragOver = dragOverItem === section.id;
                const baseClasses = "card p-5 sm:p-6 transition-[border-color,opacity] duration-150";
                const dragClasses = isDragged 
                  ? "opacity-50" 
                  : isDragOver 
                    ? "!border-primary-500 border-dashed" 
                    : "";
                
                switch (section.id) {
                  case 'summary':
                    return (
                      <div
                        key="summary"
                        onDragOver={(e) => handleDragOver(e, 'summary')}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, 'summary')}
                        className={`${baseClasses} ${dragClasses}`}
                      >
                        <div 
                          draggable
                          onDragStart={() => handleDragStart('summary')}
                          onDragEnd={handleDragEnd}
                          className="flex items-center gap-2 mb-4 cursor-move"
                        >
                          <GripVertical className="w-4 h-4 text-neutral-400" strokeWidth={1.5} aria-label="Drag to reorder" />
                          <h2 className="text-[17px] font-medium tracking-normal text-neutral-900">Summary</h2>
                        </div>
                        <textarea
                          value={resumeData.summary}
                          onChange={(e) => handleInputChange('summary', e.target.value)}
                          rows={4}
                          className="field resize-none"
                          placeholder="Brief overview of your professional background and key strengths"
                        />
                      </div>
                    );
                  case 'experience':
                    return (
                      <div
                        key="experience"
                        onDragOver={(e) => handleDragOver(e, 'experience')}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, 'experience')}
                        className={`${baseClasses} ${dragClasses}`}
                      >
                        <div 
                          draggable
                          onDragStart={() => handleDragStart('experience')}
                          onDragEnd={handleDragEnd}
                          className="flex items-center justify-between mb-4 cursor-move"
                        >
                          <div className="flex items-center gap-2">
                            <GripVertical className="w-4 h-4 text-neutral-400" strokeWidth={1.5} aria-label="Drag to reorder" />
                            <h2 className="text-[17px] font-medium tracking-normal text-neutral-900 flex items-center gap-2">
                              <Briefcase className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
                              Experience
                            </h2>
                          </div>
                          <button
                            onClick={addExperience}
                            className="btn-ghost h-8 px-2.5 text-sm"
                          >
                            <Plus className="w-4 h-4" strokeWidth={1.5} />
                            Add experience
                          </button>
                        </div>
                        <div className="space-y-4">
                          {resumeData.experience.map((exp, index) => (
                            <div key={exp.id} className="p-4 rounded-xl bg-neutral-50 border border-neutral-900/10">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                                <input
                                  type="text"
                                  value={exp.company}
                                  onChange={(e) => handleExperienceChange(index, 'company', e.target.value)}
                                  className="field"
                                  placeholder="Company"
                                />
                                <input
                                  type="text"
                                  value={exp.role}
                                  onChange={(e) => handleExperienceChange(index, 'role', e.target.value)}
                                  className="field"
                                  placeholder="Job title"
                                />
                                <input
                                  type="text"
                                  value={exp.startDate}
                                  onChange={(e) => handleExperienceChange(index, 'startDate', e.target.value)}
                                  className="field"
                                  placeholder="Start, e.g. Jan 2020"
                                />
                                <input
                                  type="text"
                                  value={exp.endDate}
                                  onChange={(e) => handleExperienceChange(index, 'endDate', e.target.value)}
                                  className="field"
                                  placeholder="End, e.g. Present"
                                />
                              </div>
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-xs font-medium text-neutral-500">Bullets</span>
                                </div>
                                {exp.bullets?.map((bullet, bulletIndex) => (
                                  <div key={bulletIndex} className="flex items-start gap-2">
                                    <span className="mt-2 text-neutral-400">•</span>
                                    <textarea
                                      value={bullet}
                                      onChange={(e) => updateBullet(index, bulletIndex, e.target.value)}
                                      rows={2}
                                      className="field flex-1 resize-none"
                                      placeholder="Achievement or responsibility"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => removeBullet(index, bulletIndex)}
                                      className="mt-1 p-1 text-neutral-400 hover:text-error-500 transition-colors"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => addBullet(index)}
                                  className="btn-ghost h-8 px-2.5 -ml-2.5 text-sm"
                                >
                                  <Plus className="w-4 h-4" />
                                  Add bullet
                                </button>
                              </div>
                              {resumeData.experience.length > 1 && (
                                <button
                                  onClick={() => removeExperience(index)}
                                  className="mt-3 text-xs text-neutral-500 hover:text-error-600 transition-colors"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  case 'education':
                    return (
                      <div
                        key="education"
                        onDragOver={(e) => handleDragOver(e, 'education')}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, 'education')}
                        className={`${baseClasses} ${dragClasses}`}
                      >
                        <div 
                          draggable
                          onDragStart={() => handleDragStart('education')}
                          onDragEnd={handleDragEnd}
                          className="flex items-center justify-between mb-4 cursor-move"
                        >
                          <div className="flex items-center gap-2">
                            <GripVertical className="w-4 h-4 text-neutral-400" strokeWidth={1.5} aria-label="Drag to reorder" />
                            <h2 className="text-[17px] font-medium tracking-normal text-neutral-900 flex items-center gap-2">
                              <GraduationCap className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
                              Education
                            </h2>
                          </div>
                          <button
                            onClick={addEducation}
                            className="btn-ghost h-8 px-2.5 text-sm"
                          >
                            <Plus className="w-4 h-4" strokeWidth={1.5} />
                            Add education
                          </button>
                        </div>
                        <div className="space-y-4">
                          {resumeData.education.map((edu, index) => (
                            <div key={edu.id} className="p-4 rounded-xl bg-neutral-50 border border-neutral-900/10 space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <input
                                  type="text"
                                  value={edu.school}
                                  onChange={(e) => handleEducationChange(index, 'school', e.target.value)}
                                  className="field"
                                  placeholder="School/University"
                                />
                                <input
                                  type="text"
                                  value={edu.degree}
                                  onChange={(e) => handleEducationChange(index, 'degree', e.target.value)}
                                  className="field"
                                  placeholder="Degree/Certificate"
                                />
                                <input
                                  type="text"
                                  value={edu.graduationDate}
                                  onChange={(e) => handleEducationChange(index, 'graduationDate', e.target.value)}
                                  className="field"
                                  placeholder="Graduation date"
                                />
                              </div>
                              <textarea
                                value={edu.description}
                                onChange={(e) => handleEducationChange(index, 'description', e.target.value)}
                                rows={2}
                                className="field resize-none"
                                placeholder="Description (optional)"
                              />
                              {resumeData.education.length > 1 && (
                                <button
                                  onClick={() => removeEducation(index)}
                                  className="text-xs text-neutral-500 hover:text-error-600 transition-colors text-left"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  case 'skills':
                    return (
                      <div
                        key="skills"
                        onDragOver={(e) => handleDragOver(e, 'skills')}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, 'skills')}
                        className={`${baseClasses} ${dragClasses}`}
                      >
                        <div 
                          draggable
                          onDragStart={() => handleDragStart('skills')}
                          onDragEnd={handleDragEnd}
                          className="flex items-center justify-between mb-4 cursor-move"
                        >
                          <div className="flex items-center gap-2">
                            <GripVertical className="w-4 h-4 text-neutral-400" strokeWidth={1.5} aria-label="Drag to reorder" />
                            <h2 className="text-[17px] font-medium tracking-normal text-neutral-900 flex items-center gap-2">
                              <Wrench className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
                              Skills
                            </h2>
                          </div>
                          <button
                            onClick={addSkill}
                            className="btn-ghost h-8 px-2.5 text-sm"
                          >
                            <Plus className="w-4 h-4" />
                            Add skill
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {resumeData.skills.map((skill, index) => (
                            <div key={skill.id} className="flex items-center gap-1 h-9 bg-white border border-neutral-900/15 pl-3 pr-2 rounded-lg">
                              <input
                                type="text"
                                value={skill.name}
                                onChange={(e) => updateSkill(index, e.target.value)}
                                className="bg-transparent text-sm text-neutral-700 focus:outline-none w-24"
                                placeholder="Skill name"
                              />
                              <button
                                onClick={() => removeSkill(index)}
                                className="text-neutral-400 hover:text-error-500 transition-colors"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          {resumeData.skills.length === 0 && (
                            <p className="text-sm text-neutral-400 italic">Click "Add skill" to add your skills</p>
                          )}
                        </div>
                      </div>
                    );
                  case 'projects':
                    return (
                      <div
                        key="projects"
                        onDragOver={(e) => handleDragOver(e, 'projects')}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, 'projects')}
                        className={`${baseClasses} ${dragClasses}`}
                      >
                        <div 
                          draggable
                          onDragStart={() => handleDragStart('projects')}
                          onDragEnd={handleDragEnd}
                          className="flex items-center justify-between mb-4 cursor-move"
                        >
                          <div className="flex items-center gap-2">
                            <GripVertical className="w-4 h-4 text-neutral-400" strokeWidth={1.5} aria-label="Drag to reorder" />
                            <h2 className="text-[17px] font-medium tracking-normal text-neutral-900 flex items-center gap-2">
                              <LayoutTemplate className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
                              Projects
                            </h2>
                          </div>
                          <button
                            onClick={addProject}
                            className="btn-ghost h-8 px-2.5 text-sm"
                          >
                            <Plus className="w-4 h-4" strokeWidth={1.5} />
                            Add project
                          </button>
                        </div>
                        <div className="space-y-4">
                          {resumeData.projects.map((project, index) => (
                            <div key={project.id} className="p-4 rounded-xl bg-neutral-50 border border-neutral-900/10 space-y-3">
                              <input
                                type="text"
                                value={project.name}
                                onChange={(e) => updateProject(index, 'name', e.target.value)}
                                className="field"
                                placeholder="Project name"
                              />
                              <input
                                type="url"
                                value={project.link}
                                onChange={(e) => updateProject(index, 'link', e.target.value)}
                                className="field"
                                placeholder="Link"
                              />
                              <div className="grid grid-cols-2 gap-3">
                                <input
                                  type="text"
                                  value={project.startDate}
                                  onChange={(e) => updateProject(index, 'startDate', e.target.value)}
                                  className="field"
                                  placeholder="Start"
                                />
                                <input
                                  type="text"
                                  value={project.endDate}
                                  onChange={(e) => updateProject(index, 'endDate', e.target.value)}
                                  className="field"
                                  placeholder="End"
                                />
                              </div>
                              <input
                                type="text"
                                value={project.associatedExperience}
                                onChange={(e) => updateProject(index, 'associatedExperience', e.target.value)}
                                className="field"
                                placeholder="Associated with (e.g., Company Name, Personal)"
                              />
                              <textarea
                                value={project.description}
                                onChange={(e) => updateProject(index, 'description', e.target.value)}
                                rows={3}
                                className="field resize-none"
                                placeholder="Project description"
                              />
                              <button
                                onClick={() => removeProject(index)}
                                className="text-xs text-neutral-500 hover:text-error-600 transition-colors"
                              >
                                Remove Project
                              </button>
                            </div>
                          ))}
                          {resumeData.projects.length === 0 && (
                            <p className="text-sm text-neutral-400 italic">Click "Add Project" to add your projects</p>
                          )}
                        </div>
                      </div>
                    );
                  case 'certifications':
                    return (
                      <div
                        key="certifications"
                        onDragOver={(e) => handleDragOver(e, 'certifications')}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, 'certifications')}
                        className={`${baseClasses} ${dragClasses}`}
                      >
                        <div 
                          draggable
                          onDragStart={() => handleDragStart('certifications')}
                          onDragEnd={handleDragEnd}
                          className="flex items-center justify-between mb-4 cursor-move"
                        >
                          <div className="flex items-center gap-2">
                            <GripVertical className="w-4 h-4 text-neutral-400" strokeWidth={1.5} aria-label="Drag to reorder" />
                            <h2 className="text-[17px] font-medium tracking-normal text-neutral-900 flex items-center gap-2">
                              <Check className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
                              Certifications
                            </h2>
                          </div>
                          <button
                            onClick={addCertification}
                            className="btn-ghost h-8 px-2.5 text-sm"
                          >
                            <Plus className="w-4 h-4" strokeWidth={1.5} />
                            Add certification
                          </button>
                        </div>
                        <div className="space-y-4">
                          {resumeData.certifications.map((cert, index) => (
                            <div key={cert.id} className="p-4 rounded-xl bg-neutral-50 border border-neutral-900/10 space-y-3">
                              <input
                                type="text"
                                value={cert.name}
                                onChange={(e) => updateCertification(index, 'name', e.target.value)}
                                className="field"
                                placeholder="Certification"
                              />
                              <input
                                type="text"
                                value={cert.dateAcquired}
                                onChange={(e) => updateCertification(index, 'dateAcquired', e.target.value)}
                                className="field"
                                placeholder="Date, e.g. Jan 2023"
                              />
                              <textarea
                                value={cert.description}
                                onChange={(e) => updateCertification(index, 'description', e.target.value)}
                                rows={2}
                                className="field resize-none"
                                placeholder="Description (optional)"
                              />
                              <button
                                onClick={() => removeCertification(index)}
                                className="text-xs text-neutral-500 hover:text-error-600 transition-colors"
                              >
                                Remove Certification
                              </button>
                            </div>
                          ))}
                          {resumeData.certifications.length === 0 && (
                            <p className="text-sm text-neutral-400 italic">Click "Add certification" to add your certifications</p>
                          )}
                        </div>
                      </div>
                    );
                  default:
                    return null;
                }
              })}
            </div>
          ) : (
            <div className="lg:hidden sheet overflow-x-auto">
              <ResumePreview template={selectedTemplate} data={resumeData} sectionOrder={sectionOrder} />
            </div>
          )}
        </div>

        {/* Live preview: the page that gets exported */}
        <div className="hidden lg:block sticky top-[136px] self-start">
          <div className="rounded-2xl bg-neutral-100 border border-neutral-900/10 p-5">
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="text-sm text-neutral-600">Preview</span>
              <span className="font-mono text-xs text-neutral-400">A4</span>
            </div>
            <div className="sheet overflow-auto max-h-[calc(100vh-240px)]" ref={resumeRef}>
              <ResumePreview template={selectedTemplate} data={resumeData} sectionOrder={sectionOrder} />
            </div>
            <p className="mt-3 px-1 text-xs text-neutral-500">
              PDF uses your browser&apos;s Save as PDF, so the text stays real and ATS systems can read it.
            </p>
          </div>
        </div>
      </div>

      <Modal
        open={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        title="Sign in to save"
        description="Saved resumes live in your account, so you can open them on any device. Your resume stays in this browser while you sign in."
        footer={
          <>
            <button onClick={() => setShowAuthModal(false)} className="btn-ghost">Cancel</button>
            <button onClick={redirectToLogin} className="btn-primary h-10">Sign in</button>
          </>
        }
      >
        <p className="text-[15px] text-neutral-700">After signing in you come straight back here and the resume is saved. You can download the PDF without an account.</p>
      </Modal>
    </div>
  );
}

/** "2021 - Present", "2023" when there is no end date, nothing when both are empty */
const dateRange = (start?: string, end?: string) => [start?.trim(), end?.trim()].filter(Boolean).join(' - ');
/** Links typed without a protocol would open inside the site, so add one */
const safeUrl = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);
/** The link as readable text: in a PDF the address has to be visible to be useful */
const linkText = (url: string) => url.replace(/^https?:\/\//i, '').replace(/\/$/, '');

// Resume Preview Component
function ResumePreview({ template, data, sectionOrder }: { template: string; data: ResumeData; sectionOrder: SectionOrderItem[] }): React.ReactElement {
  const templateStyles: Record<string, React.CSSProperties> = {
    modern: {
      fontFamily: "'Instrument Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      maxWidth: '800px',
      margin: '0 auto'
    },
    classic: {
      fontFamily: "'Georgia', serif",
      maxWidth: '800px',
      margin: '0 auto'
    },
    minimal: {
      fontFamily: "'Instrument Sans', sans-serif",
      maxWidth: '800px',
      margin: '0 auto'
    },
    technical: {
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      maxWidth: '800px',
      margin: '0 auto'
    }
  };

  const renderModernSection = (sectionId: SectionType): React.ReactElement | null => {
    switch (sectionId) {
      case 'summary':
        return data.summary ? (
          <div className="mb-6" key="summary">
            <h2 className="text-lg font-bold text-primary-600 uppercase tracking-wide mb-2">Summary</h2>
            <p className="text-neutral-700 leading-relaxed">{data.summary}</p>
          </div>
        ) : null;
      case 'experience':
        return data.experience.some(e => e.company) ? (
          <div className="mb-6" key="experience">
            <h2 className="text-lg font-bold text-primary-600 uppercase tracking-wide mb-3">Experience</h2>
            {data.experience.filter(e => e.company).map((exp, i) => (
              <div key={i} className="mb-4">
                <div className="flex justify-between items-baseline mb-1">
                  <h3 className="font-semibold text-neutral-900">{exp.role}</h3>
                  <span className="text-sm text-neutral-500">{dateRange(exp.startDate, exp.endDate)}</span>
                </div>
                <p className="text-neutral-600 font-medium mb-1">{exp.company}</p>
                {exp.bullets?.filter(b => b.trim()).map((bullet, bulletIdx) => (
                  <p key={bulletIdx} className="text-neutral-700 text-sm">• {bullet}</p>
                ))}
              </div>
            ))}
          </div>
        ) : null;
      case 'education':
        return data.education.some(e => e.school) ? (
          <div className="mb-6" key="education">
            <h2 className="text-lg font-bold text-primary-600 uppercase tracking-wide mb-3">Education</h2>
            {data.education.filter(e => e.school).map((edu, i) => (
              <div key={i} className="mb-2">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold text-neutral-900">{edu.school}</span>
                  <span className="text-sm text-neutral-500">{edu.graduationDate}</span>
                </div>
                <p className="text-neutral-600">{edu.degree}</p>
                {edu.description && <p className="text-neutral-500 text-sm mt-1">{edu.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      case 'skills':
        return data.skills.length > 0 ? (
          <div className="mb-6" key="skills">
            <h2 className="text-lg font-bold text-primary-600 uppercase tracking-wide mb-3">Skills</h2>
            <p className="text-neutral-700">{data.skills.map(s => s.name).join(' • ')}</p>
          </div>
        ) : null;
      case 'projects':
        return data.projects.some(p => p.name) ? (
          <div className="mb-6" key="projects">
            <h2 className="text-lg font-bold text-primary-600 uppercase tracking-wide mb-3">Projects</h2>
            {data.projects.filter(p => p.name).map((project, i) => (
              <div key={i} className="mb-3">
                <div className="flex justify-between items-baseline">
                  <h3 className="font-semibold text-neutral-900">
                    {project.name}
                    {project.link && (
                      <a href={safeUrl(project.link)} target="_blank" rel="noopener noreferrer" className="text-primary-500 hover:text-primary-600 text-sm ml-2">
                        {linkText(project.link)}
                      </a>
                    )}
                  </h3>
                  <span className="text-sm text-neutral-500">{dateRange(project.startDate, project.endDate)}</span>
                </div>
                {project.associatedExperience && <p className="text-neutral-600 text-sm">{project.associatedExperience}</p>}
                {project.description && <p className="text-neutral-700 text-sm mt-1">{project.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      case 'certifications':
        return data.certifications.some(c => c.name) ? (
          <div key="certifications">
            <h2 className="text-lg font-bold text-primary-600 uppercase tracking-wide mb-3">Certifications</h2>
            {data.certifications.filter(c => c.name).map((cert, i) => (
              <div key={i} className="mb-2">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold text-neutral-900">{cert.name}</span>
                  <span className="text-sm text-neutral-500">{cert.dateAcquired}</span>
                </div>
                {cert.description && <p className="text-neutral-700 text-sm">{cert.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      default:
        return null;
    }
  };

  const renderModern = () => (
    <div style={templateStyles.modern} className="bg-white p-8">
      {/* Header with accent */}
      <div className="flex gap-8 mb-6 pb-6 border-b-2 border-primary-500">
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">{data.fullName || 'Your Name'}</h1>
          <p className="text-primary-600 font-medium mb-3">{data.professionalTitle || 'Professional Title'}</p>
          <div className="flex flex-wrap gap-3 text-sm text-neutral-600">
            {data.email && <span>{data.email}</span>}
            {data.phone && <span>• {data.phone}</span>}
            {data.location && <span>• {data.location}</span>}
          </div>
        </div>
        <div className="text-right text-sm text-neutral-600">
          {data.website && <div>{data.website}</div>}
          {data.linkedin && <div className="text-primary-600">{data.linkedin}</div>}
        </div>
      </div>

      {/* Dynamic Sections based on sectionOrder */}
      {sectionOrder.map(section => renderModernSection(section.id))}
    </div>
  );

  const renderClassicSection = (sectionId: SectionType): React.ReactElement | null => {
    switch (sectionId) {
      case 'summary':
        return data.summary ? (
          <div className="mb-4" key="summary">
            <h2 className="text-[11px] font-bold text-neutral-900 uppercase tracking-wider mb-1">Summary</h2>
            <div className="border-b border-neutral-300 mb-2"></div>
            <p className="text-neutral-700 text-[10.5pt] leading-snug">{data.summary}</p>
          </div>
        ) : null;
      case 'experience':
        return data.experience.some(e => e.company) ? (
          <div className="mb-4" key="experience">
            <h2 className="text-[11px] font-bold text-neutral-900 uppercase tracking-wider mb-1">Professional Experience</h2>
            <div className="border-b border-neutral-300 mb-2"></div>
            {data.experience.filter(e => e.company).map((exp, i) => (
              <div key={i} className="mb-3">
                <div className="flex justify-between items-baseline">
                  <h3 className="font-bold text-neutral-900 text-[11pt]">{exp.company}</h3>
                  <span className="text-[9.5pt] text-neutral-500 italic">{dateRange(exp.startDate, exp.endDate)}</span>
                </div>
                <p className="font-medium text-neutral-800 italic text-[10.5pt] mb-0.5">{exp.role}</p>
                {exp.bullets?.filter(b => b.trim()).map((bullet, bulletIdx) => (
                  <p key={bulletIdx} className="text-neutral-700 text-[10pt] leading-snug">• {bullet}</p>
                ))}
              </div>
            ))}
          </div>
        ) : null;
      case 'education':
        return data.education.some(e => e.school) ? (
          <div className="mb-4" key="education">
            <h2 className="text-[11px] font-bold text-neutral-900 uppercase tracking-wider mb-1">Education</h2>
            <div className="border-b border-neutral-300 mb-2"></div>
            {data.education.filter(e => e.school).map((edu, i) => (
              <div key={i} className="mb-1.5">
                <div className="flex justify-between items-baseline">
                  <div>
                    <span className="font-bold text-neutral-900 text-[11pt]">{edu.school}</span>
                    <span className="text-neutral-600 text-[10pt]"> — {edu.degree}</span>
                  </div>
                  <span className="text-[9.5pt] text-neutral-500">{edu.graduationDate}</span>
                </div>
                {edu.description && <p className="text-neutral-500 text-[10pt] mt-0.5">{edu.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      case 'skills':
        return data.skills.length > 0 ? (
          <div className="mb-4" key="skills">
            <h2 className="text-[11px] font-bold text-neutral-900 uppercase tracking-wider mb-1">Skills</h2>
            <div className="border-b border-neutral-300 mb-2"></div>
            <p className="text-neutral-700 text-[10.5pt] leading-snug">{data.skills.map(s => s.name).join(', ')}</p>
          </div>
        ) : null;
      case 'projects':
        return data.projects.some(p => p.name) ? (
          <div className="mb-4" key="projects">
            <h2 className="text-[11px] font-bold text-neutral-900 uppercase tracking-wider mb-1">Projects</h2>
            <div className="border-b border-neutral-300 mb-2"></div>
            {data.projects.filter(p => p.name).map((project, i) => (
              <div key={i} className="mb-2">
                <div className="flex justify-between items-baseline">
                  <h3 className="font-bold text-neutral-900 text-[11pt]">{project.name}</h3>
                  <span className="text-[9.5pt] text-neutral-500">{dateRange(project.startDate, project.endDate)}</span>
                </div>
                {project.link && (
                  <a href={safeUrl(project.link)} target="_blank" rel="noopener noreferrer" className="block text-neutral-500 text-[9.5pt] hover:text-neutral-700 underline mb-0.5">
                    {linkText(project.link)}
                  </a>
                )}
                {project.associatedExperience && <p className="text-neutral-600 text-[10pt]">{project.associatedExperience}</p>}
                {project.description && <p className="text-neutral-700 text-[10pt] leading-snug">{project.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      case 'certifications':
        return data.certifications.some(c => c.name) ? (
          <div key="certifications">
            <h2 className="text-[11px] font-bold text-neutral-900 uppercase tracking-wider mb-1">Certifications</h2>
            <div className="border-b border-neutral-300 mb-2"></div>
            {data.certifications.filter(c => c.name).map((cert, i) => (
              <div key={i} className="mb-1.5">
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-neutral-900 text-[11pt]">{cert.name}</span>
                  <span className="text-[9.5pt] text-neutral-500">{cert.dateAcquired}</span>
                </div>
                {cert.description && <p className="text-neutral-700 text-[10pt] leading-snug">{cert.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      default:
        return null;
    }
  };

  const renderClassic = () => (
    <div style={templateStyles.classic} className="bg-white px-8 py-6">
      {/* Centered Header - Compact */}
      <div className="text-center mb-4 pb-3 border-b border-neutral-400">
        <h1 className="text-[22pt] font-bold text-neutral-900 mb-0.5 tracking-tight">{data.fullName || 'Your Name'}</h1>
        <p className="text-neutral-600 text-[11pt] mb-1.5">{data.professionalTitle || ''}</p>
        <div className="flex justify-center flex-wrap gap-x-3 gap-y-0.5 text-[9.5pt] text-neutral-500">
          {data.location && <span>{data.location}</span>}
          {data.phone && <span>• {data.phone}</span>}
          {data.email && <span>• {data.email}</span>}
          {data.website && <span>• {data.website}</span>}
          {data.linkedin && <span>• {data.linkedin}</span>}
        </div>
      </div>

      {/* Dynamic Sections based on sectionOrder */}
      {sectionOrder.map(section => renderClassicSection(section.id))}
    </div>
  );

  const renderMinimalSection = (sectionId: SectionType): React.ReactElement | null => {
    switch (sectionId) {
      case 'summary':
        return data.summary ? (
          <div className="mb-6" key="summary">
            <p className="text-neutral-700 leading-relaxed">{data.summary}</p>
          </div>
        ) : null;
      case 'experience':
        return data.experience.some(e => e.company) ? (
          <div className="mb-6" key="experience">
            <h2 className="text-sm font-medium text-neutral-400 uppercase tracking-wider mb-4">Experience</h2>
            {data.experience.filter(e => e.company).map((exp, i) => (
              <div key={i} className="mb-5">
                <div className="flex justify-between items-baseline mb-1">
                  <h3 className="font-medium text-neutral-900">{exp.role}</h3>
                  <span className="text-sm text-neutral-400">{dateRange(exp.startDate, exp.endDate)}</span>
                </div>
                <p className="text-neutral-500 text-sm mb-1">{exp.company}</p>
                {exp.bullets?.filter(b => b.trim()).map((bullet, bulletIdx) => (
                  <p key={bulletIdx} className="text-neutral-600 text-sm">• {bullet}</p>
                ))}
              </div>
            ))}
          </div>
        ) : null;
      case 'education':
        return data.education.some(e => e.school) ? (
          <div className="mb-6" key="education">
            <h2 className="text-sm font-medium text-neutral-400 uppercase tracking-wider mb-4">Education</h2>
            {data.education.filter(e => e.school).map((edu, i) => (
              <div key={i} className="mb-2">
                <div className="flex justify-between items-baseline">
                  <span className="text-neutral-900">{edu.school} <span className="text-neutral-500">— {edu.degree}</span></span>
                  <span className="text-sm text-neutral-400">{edu.graduationDate}</span>
                </div>
                {edu.description && <p className="text-neutral-500 text-sm mt-1">{edu.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      case 'skills':
        return data.skills.length > 0 ? (
          <div className="mb-6" key="skills">
            <h2 className="text-sm font-medium text-neutral-400 uppercase tracking-wider mb-3">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {data.skills.map((skill, i) => (
                <span key={i} className="px-3 py-1 bg-neutral-100 text-neutral-700 text-sm rounded-full">
                  {skill.name}
                </span>
              ))}
            </div>
          </div>
        ) : null;
      case 'projects':
        return data.projects.some(p => p.name) ? (
          <div className="mb-6" key="projects">
            <h2 className="text-sm font-medium text-neutral-400 uppercase tracking-wider mb-4">Projects</h2>
            {data.projects.filter(p => p.name).map((project, i) => (
              <div key={i} className="mb-3">
                <div className="flex justify-between items-baseline">
                  <h3 className="font-medium text-neutral-900">
                    {project.name}
                    {project.link && (
                      <a href={safeUrl(project.link)} target="_blank" rel="noopener noreferrer" className="text-primary-500 hover:text-primary-600 text-sm ml-2">
                        {linkText(project.link)}
                      </a>
                    )}
                  </h3>
                  <span className="text-sm text-neutral-400">{dateRange(project.startDate, project.endDate)}</span>
                </div>
                {project.associatedExperience && <p className="text-neutral-500 text-sm">{project.associatedExperience}</p>}
                {project.description && <p className="text-neutral-600 text-sm mt-1">{project.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      case 'certifications':
        return data.certifications.some(c => c.name) ? (
          <div key="certifications">
            <h2 className="text-sm font-medium text-neutral-400 uppercase tracking-wider mb-3">Certifications</h2>
            {data.certifications.filter(c => c.name).map((cert, i) => (
              <div key={i} className="mb-2">
                <div className="flex justify-between items-baseline">
                  <span className="text-neutral-900">{cert.name}</span>
                  <span className="text-sm text-neutral-400">{cert.dateAcquired}</span>
                </div>
                {cert.description && <p className="text-neutral-600 text-sm">{cert.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      default:
        return null;
    }
  };

  const renderMinimal = () => (
    <div style={templateStyles.minimal} className="bg-white p-8">
      {/* Clean Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-light text-neutral-900 mb-1">{data.fullName || 'Your Name'}</h1>
        <p className="text-neutral-500 text-lg mb-3">{data.professionalTitle || ''}</p>
        <div className="flex flex-wrap gap-4 text-sm text-neutral-500">
          {data.email && <span>{data.email}</span>}
          {data.phone && <span>{data.phone}</span>}
          {data.location && <span>{data.location}</span>}
          {data.website && <span>{data.website}</span>}
        </div>
      </div>

      {/* Dynamic Sections based on sectionOrder */}
      {sectionOrder.map(section => renderMinimalSection(section.id))}
    </div>
  );

  const renderTechnicalSection = (sectionId: SectionType): React.ReactElement | null => {
    switch (sectionId) {
      case 'summary':
        return data.summary ? (
          <div className="mb-5" key="summary">
            <h2 className="text-sm font-bold text-neutral-900 uppercase border-b-2 border-primary-500 mb-3 pb-1">Summary</h2>
            <p className="text-neutral-700 leading-relaxed">{data.summary}</p>
          </div>
        ) : null;
      case 'experience':
        return data.experience.some(e => e.company) ? (
          <div className="mb-5" key="experience">
            <h2 className="text-sm font-bold text-neutral-900 uppercase border-b-2 border-primary-500 mb-3 pb-1">Professional Experience</h2>
            {data.experience.filter(e => e.company).map((exp, i) => (
              <div key={i} className="mb-4">
                <div className="flex justify-between items-baseline mb-1">
                  <h3 className="font-semibold text-neutral-900">{exp.role}</h3>
                  <span className="text-xs text-neutral-500">{dateRange(exp.startDate, exp.endDate)}</span>
                </div>
                <p className="text-neutral-600 text-sm mb-1">▸ {exp.company}</p>
                {exp.bullets?.filter(b => b.trim()).map((bullet, bulletIdx) => (
                  <p key={bulletIdx} className="text-neutral-700 text-sm pl-3">• {bullet}</p>
                ))}
              </div>
            ))}
          </div>
        ) : null;
      case 'education':
        return data.education.some(e => e.school) ? (
          <div className="mb-5" key="education">
            <h2 className="text-sm font-bold text-neutral-900 uppercase border-b-2 border-primary-500 mb-3 pb-1">Education</h2>
            {data.education.filter(e => e.school).map((edu, i) => (
              <div key={i} className="mb-2">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-neutral-900">{edu.school}</span>
                  <span className="text-xs text-neutral-500">{edu.graduationDate}</span>
                </div>
                <p className="text-neutral-600 text-sm">{edu.degree}</p>
                {edu.description && <p className="text-neutral-500 text-sm mt-1">{edu.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      case 'skills':
        return data.skills.length > 0 ? (
          <div className="mb-5" key="skills">
            <h2 className="text-sm font-bold text-neutral-900 uppercase border-b-2 border-primary-500 mb-3 pb-1">Technical Skills</h2>
            <p className="text-neutral-700">{data.skills.map(s => s.name).join(' | ')}</p>
          </div>
        ) : null;
      case 'projects':
        return data.projects.some(p => p.name) ? (
          <div className="mb-5" key="projects">
            <h2 className="text-sm font-bold text-neutral-900 uppercase border-b-2 border-primary-500 mb-3 pb-1">Projects</h2>
            {data.projects.filter(p => p.name).map((project, i) => (
              <div key={i} className="mb-3">
                <div className="flex justify-between items-baseline mb-1">
                  <h3 className="font-semibold text-neutral-900">
                    {project.name}
                    {project.link && (
                      <a href={safeUrl(project.link)} target="_blank" rel="noopener noreferrer" className="text-primary-500 hover:text-primary-600 text-xs ml-2">
                        {linkText(project.link)}
                      </a>
                    )}
                  </h3>
                  <span className="text-xs text-neutral-500">{dateRange(project.startDate, project.endDate)}</span>
                </div>
                {project.associatedExperience && <p className="text-neutral-600 text-sm pl-3">▸ {project.associatedExperience}</p>}
                {project.description && <p className="text-neutral-700 text-sm pl-3">{project.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      case 'certifications':
        return data.certifications.some(c => c.name) ? (
          <div key="certifications">
            <h2 className="text-sm font-bold text-neutral-900 uppercase border-b-2 border-primary-500 mb-3 pb-1">Certifications</h2>
            {data.certifications.filter(c => c.name).map((cert, i) => (
              <div key={i} className="mb-2">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-neutral-900">{cert.name}</span>
                  <span className="text-xs text-neutral-500">{cert.dateAcquired}</span>
                </div>
                {cert.description && <p className="text-neutral-700 text-sm pl-3">• {cert.description}</p>}
              </div>
            ))}
          </div>
        ) : null;
      default:
        return null;
    }
  };

  const renderTechnical = () => (
    <div style={templateStyles.technical} className="bg-white p-8">
      {/* Header with border */}
      <div className="border-l-4 border-primary-500 pl-4 mb-6">
        <h1 className="text-2xl font-bold text-neutral-900 mb-1">{data.fullName || 'Your Name'}</h1>
        <p className="text-neutral-600 font-medium mb-2">{data.professionalTitle || ''}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-600">
          {data.email && <span>{data.email}</span>}
          {data.phone && <span>{data.phone}</span>}
          {data.location && <span>{data.location}</span>}
          {data.website && <span>{data.website}</span>}
        </div>
      </div>

      {/* Dynamic Sections based on sectionOrder */}
      {sectionOrder.map(section => renderTechnicalSection(section.id))}
    </div>
  );

  const renderers: Record<string, () => React.ReactElement> = {
    modern: renderModern,
    classic: renderClassic,
    minimal: renderMinimal,
    technical: renderTechnical
  };

  return renderers[template]?.() || renderModern();
}
