// Applies accepted AI suggestions to resume text, so the score can be recalculated live.

const BULLET = /^(\s*[•\-–*·]\s*)/;
const SKILLS_HEADING = /^(skills|technical skills|core skills|key skills|competencies|technologies|tools|comp[ée]tences)\b/i;

/** Lowercase, no bullet, no trailing period, single spaces: how two versions of a line are compared */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(BULLET, '')
    .replace(/[.\s]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();

/** The line a rewrite's "before" text refers to, or -1. The AI quotes bullets loosely, so this tolerates small differences. */
export const locateLine = (lines: string[], before: string) => {
  const nb = norm(before);
  if (nb.length < 8) return -1;
  return lines.findIndex((l) => {
    const nl = norm(l);
    return !!nl && (nl === nb || nl.includes(nb) || (nl.length > 20 && nb.includes(nl)));
  });
};

/** Whether a keyword already appears anywhere in the text */
export const mentions = (text: string, keyword: string) => text.toLowerCase().includes(keyword.toLowerCase());

export const applyTailoring = (text: string, rewrites: Array<{ before: string; after: string }>, keywords: string[]) => {
  const lines = text.split('\n');

  for (const r of rewrites) {
    const i = locateLine(lines, r.before);
    if (i < 0) continue;
    const prefix = lines[i].match(BULLET)?.[1] ?? '';
    lines[i] = prefix + r.after.replace(BULLET, '').trim();
  }

  const add = keywords.filter((k) => !mentions(lines.join('\n'), k));
  if (add.length) {
    const h = lines.findIndex((l) => SKILLS_HEADING.test(l.trim()));
    if (h >= 0) {
      let j = h + 1;
      while (j < lines.length && !lines[j].trim()) j += 1;
      // Append to the skills line when there is one, otherwise start one under the heading
      if (j < lines.length && lines[j].includes(',')) lines[j] = `${lines[j].replace(/[.\s]+$/, '')}, ${add.join(', ')}`;
      else lines.splice(h + 1, 0, add.join(', '));
    } else {
      lines.push('', 'Skills', add.join(', '));
    }
  }

  return lines.join('\n');
};
