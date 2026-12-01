// Text extraction from resume files, entirely in the browser.
// pdf.js and mammoth are loaded on demand so they never weigh down other pages.

const PDF_WORKER_URL = '/pdf.worker.min.mjs';

const extractPdf = async (file: File): Promise<string> => {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;

  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    // Rebuild lines from y positions so bullets and headings keep their own lines.
    let lastY: number | null = null;
    let line = '';
    const lines: string[] = [];
    for (const item of content.items as Array<{ str: string; transform: number[]; hasEOL?: boolean }>) {
      const y = item.transform?.[5];
      if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 2) {
        lines.push(line.trim());
        line = '';
      }
      line += item.str + (item.str.endsWith(' ') ? '' : ' ');
      if (item.hasEOL) {
        lines.push(line.trim());
        line = '';
      }
      lastY = y ?? lastY;
    }
    if (line.trim()) lines.push(line.trim());
    pages.push(lines.filter(Boolean).join('\n'));
  }
  return pages.join('\n\n');
};

const extractDocx = async (file: File): Promise<string> => {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value;
};

const extractTxt = (file: File) => file.text();

export const fileKind = (file: File): 'pdf' | 'docx' | 'txt' | null => {
  const name = file.name.toLowerCase();
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || name.endsWith('.docx'))
    return 'docx';
  if (file.type === 'text/plain' || name.endsWith('.txt')) return 'txt';
  return null;
};

export const extractResumeText = async (file: File): Promise<string> => {
  const kind = fileKind(file);
  if (!kind) throw new Error('This file type is not supported. Use PDF, DOCX or TXT.');
  const raw = kind === 'pdf' ? await extractPdf(file) : kind === 'docx' ? await extractDocx(file) : await extractTxt(file);
  const text = raw.replace(/\r\n/g, '\n').replace(/\t/g, ' ').replace(/[ \u00A0]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (text.length < 50) {
    throw new Error(
      'Almost no text could be read from this file. If it is a scanned PDF or was exported from a design tool, export it again as a text PDF or DOCX, or paste the text instead.'
    );
  }
  return text;
};
