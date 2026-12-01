/*
  Text-based PDF export.

  The resume is printed through the browser's own PDF engine ("Save as PDF"), so the
  result has real, selectable text with embedded fonts and working links. Applicant
  tracking systems read it like any document made in Word or Google Docs.

  (The previous export took a screenshot of the page and put the image in a PDF, which
  ATS parsers cannot read.)
*/

/** Page setup and print-only fixes, applied on top of the app's own styles */
export const PRINT_CSS = `
@page { size: A4; margin: 12mm 0; }
@page :first { margin-top: 0; }
html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.print-root > * { max-width: none !important; margin: 0 !important; box-shadow: none !important; }
h1, h2, h3 { break-after: avoid; page-break-after: avoid; }
li, p { break-inside: avoid; page-break-inside: avoid; }
a { color: inherit; text-decoration: none; }
`;

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** The full document that gets printed: the app's styles, the print fixes and the resume markup */
export const buildPrintDocument = (resumeHtml: string, title: string, styles: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<base href="${typeof location !== 'undefined' ? location.origin : ''}/">
${styles}
<style>${PRINT_CSS}</style>
</head>
<body><main class="print-root">${resumeHtml}</main></body>
</html>`;

/** Waits for the frame's stylesheets and fonts, but never longer than a few seconds */
const ready = async (doc: Document) => {
  const sheets = [...doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(
    (l) => new Promise<void>((res) => {
      if (l.sheet) return res();
      l.addEventListener('load', () => res(), { once: true });
      l.addEventListener('error', () => res(), { once: true });
    })
  );
  const fonts = (doc as Document & { fonts?: FontFaceSet }).fonts?.ready.then(() => undefined) ?? Promise.resolve();
  await Promise.race([Promise.all([...sheets, fonts]), new Promise((r) => setTimeout(r, 4000))]);
};

/**
  Opens the print window with only the resume in it. The person picks "Save as PDF".
  `title` becomes the suggested file name.
*/
export const printResume = async (resumeHtml: string, title: string) => {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.tabIndex = -1;
  Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    throw new Error('Could not open the print window');
  }

  // Copy the app's styles so the PDF looks exactly like the preview
  const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((n) => n.outerHTML).join('\n');
  doc.open();
  doc.write(buildPrintDocument(resumeHtml, title, styles));
  doc.close();
  await ready(doc);

  // Browsers suggest the file name from the page title, so borrow it for a moment
  const previousTitle = document.title;
  document.title = title;
  const cleanUp = () => {
    document.title = previousTitle;
    setTimeout(() => iframe.remove(), 500);
  };
  win.addEventListener('afterprint', cleanUp, { once: true });
  win.focus();
  win.print();
  // Some browsers never fire afterprint; print() blocks until the dialog closes in most of them
  setTimeout(() => {
    if (document.body.contains(iframe)) cleanUp();
  }, 60000);
};
