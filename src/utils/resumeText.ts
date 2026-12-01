import type { ResumeData } from '../firebase/resumeService';
import type { ParsedResume } from './ai';

/** Plain text version of a builder resume, used for scoring and AI prompts. */
export const resumeToText = (r: ResumeData): string => {
  const out: string[] = [];
  out.push(r.fullName || '');
  if (r.professionalTitle) out.push(r.professionalTitle);
  out.push([r.location, r.email, r.phone, r.linkedin, r.website].filter(Boolean).join(' · '));
  if (r.summary?.trim()) out.push('', 'Summary', r.summary.trim());
  if (r.experience?.some((e) => e.company || e.role)) {
    out.push('', 'Experience');
    for (const e of r.experience) {
      if (!e.company && !e.role) continue;
      out.push(`${e.role}${e.company ? `, ${e.company}` : ''}  ${[e.startDate, e.endDate].filter(Boolean).join(' - ')}`);
      for (const b of e.bullets || []) if (b.trim()) out.push(`• ${b.trim()}`);
    }
  }
  if (r.education?.some((e) => e.school)) {
    out.push('', 'Education');
    for (const e of r.education) if (e.school) out.push(`${e.degree}${e.degree ? ', ' : ''}${e.school} ${e.graduationDate || ''}`.trim());
  }
  if (r.skills?.some((s) => s.name)) out.push('', 'Skills', r.skills.map((s) => s.name).filter(Boolean).join(', '));
  if (r.projects?.some((p) => p.name)) {
    out.push('', 'Projects');
    for (const p of r.projects) if (p.name) out.push(`${p.name}: ${p.description}`);
  }
  if (r.certifications?.some((c) => c.name)) {
    out.push('', 'Certifications');
    for (const c of r.certifications) if (c.name) out.push(`${c.name} ${c.dateAcquired || ''}`.trim());
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
};

const id = () => Math.random().toString(36).slice(2, 10);

/** Turn AI-parsed resume fields into the builder's data shape. */
export const parsedToResume = (p: ParsedResume, base: ResumeData): ResumeData => ({
  ...base,
  fullName: p.fullName || base.fullName,
  professionalTitle: p.professionalTitle || base.professionalTitle,
  email: p.email || base.email,
  phone: p.phone || base.phone,
  location: p.location || base.location,
  linkedin: p.linkedin || base.linkedin,
  website: p.website || base.website,
  summary: p.summary || base.summary,
  experience: p.experience?.length
    ? p.experience.map((e) => ({ id: id(), company: e.company, role: e.role, startDate: e.startDate, endDate: e.endDate, bullets: e.bullets?.length ? e.bullets : [''] }))
    : base.experience,
  education: p.education?.length
    ? p.education.map((e) => ({ id: id(), school: e.school, degree: e.degree, graduationDate: e.graduationDate, description: e.description }))
    : base.education,
  skills: p.skills?.length ? p.skills.filter(Boolean).map((name) => ({ id: id(), name })) : base.skills,
  projects: p.projects?.length
    ? p.projects.map((x) => ({ id: id(), name: x.name, link: x.link || '', description: x.description, startDate: '', endDate: '', associatedExperience: '' }))
    : base.projects,
  certifications: p.certifications?.length
    ? p.certifications.map((c) => ({ id: id(), name: c.name, dateAcquired: c.date, description: c.issuer }))
    : base.certifications,
});
