#!/usr/bin/env node
// Builds the test report PDF from the chapters in testing/6-reports/report/ and the project records.
//   node testing/tools/build-report.mjs
// Needs: pandoc, Chrome (set CHROME to its path if it is not google-chrome), python3 with PyMuPDF (or set PYTHON), network for mermaid.js.
// Output: testing/6-reports/Kaamzone_Test_Report.pdf

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const T = join(dirname(fileURLToPath(import.meta.url)), '..');
const P = (...p) => join(T, ...p);
const BUILD = P('6-reports', '.build');
const OUT = P('6-reports', 'Kaamzone_Test_Report.pdf');
mkdirSync(BUILD, { recursive: true });
const read = (...p) => readFileSync(P(...p), 'utf8').replace(/\r\n/g, '\n');

// ---------- record parsing ----------
const clean = (s) => (s ?? '').replace(/\*\*|`/g, '').trim();
const cells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim());
function tables(text) {
  const out = []; let header = null; let rows = [];
  const flush = () => { if (header) out.push({ header, rows }); header = null; rows = []; };
  for (const line of text.split('\n')) {
    if (!line.trim().startsWith('|')) { flush(); continue; }
    const c = cells(line);
    if (!header) { header = c.map(clean); continue; }
    if (c.every((x) => /^:?-{2,}:?$/.test(x))) continue;
    rows.push(Object.fromEntries(header.map((h, i) => [h, c[i] ?? ''])));
  }
  flush(); return out;
}
const meta = (text) => Object.fromEntries([...text.matchAll(/^- ([a-z-]+):\s*(.*)$/gm)].map((m) => [m[1], m[2].trim()]));
const md = (rows) => rows.map((r) => `| ${r.join(' | ')} |`).join('\n');
const tableMd = (head, body) => [md([head]), md([head.map(() => '---')]), md(body)].join('\n');

const reqs = new Map();
for (const t of tables(read('0-basis', 'requirements.md')))
  for (const r of t.rows) { const id = clean(r.ID); if (/^(FR|BR|VR|NFR|UC)-\d+/.test(id)) reqs.set(id, clean(r.Module)); }

const TECH = ['EP', 'BVA', 'DT', 'ST', 'UC', 'EG', 'SEC', 'WB', 'SMOKE'];
const LEVELS = ['Unit', 'Integration', 'System', 'Acceptance'];
const designFiles = readdirSync(P('3-design')).filter((f) => /^M\d+-.*\.md$/.test(f)).sort();
const cases = new Map();
for (const f of designFiles) {
  const mod = f.split('-')[0];
  for (const t of tables(read('3-design', f)))
    for (const r of t.rows) {
      const id = clean(r.ID);
      if (/^TC-/.test(id)) cases.set(id, { id, mod, req: clean(r.Req), tech: clean(r.Technique), level: clean(r.Level) });
    }
}
const runs = [];
const latest = new Map();
for (const f of readdirSync(P('4-runs')).filter((f) => /^RUN-.*\.md$/.test(f)).sort()) {
  const text = read('4-runs', f); const m = meta(text);
  const run = { id: m.run, date: m.date, tester: m.tester, title: (text.match(/^# RUN-\d+\s*·\s*(.+)$/m)?.[1] ?? '').trim(), counts: {} };
  for (const t of tables(text)) for (const r of t.rows) {
    const tc = clean(r.TC); if (!/^TC-/.test(tc)) continue;
    const res = clean(r.Status ?? r.Result).toLowerCase(); run.counts[res] = (run.counts[res] ?? 0) + 1; latest.set(tc, res);
  }
  runs.push(run);
}
const defects = readdirSync(P('5-defects')).filter((f) => /^DEF-\d+.*\.md$/.test(f)).sort().map((f) => {
  const text = read('5-defects', f); const m = meta(text);
  return { id: m.id, sev: m.severity, pri: m.priority, status: m.status, mod: m.module, found: m['found-by'] ?? '',
    title: (text.match(/^# (.+)$/m)?.[1] ?? '').replace(/^DEF-\d+\s*[·:-]\s*/, '').replace(/`/g, '') };
});

// ---------- generated tables ----------
const gen = {
  'coverage-modules': () => {
    const mods = [...new Set([...reqs.values()].flatMap((m) => m.split(/,\s*/)))].filter((m) => /^M\d+$/.test(m)).sort((a, b) => +a.slice(1) - +b.slice(1));
    const body = mods.map((m) => {
      const rs = [...reqs].filter(([, v]) => v.split(/,\s*/).includes(m)).map(([k]) => k);
      const cs = [...cases.values()].filter((c) => c.mod === m);
      const cov = rs.filter((q) => [...cases.values()].some((c) => c.req.split(/[,\s]+/).includes(q))).length;
      return [m, rs.length, cov, ...TECH.map((t) => cs.filter((c) => c.tech === t).length || '–'), `**${cs.length}**`];
    });
    const tot = [...cases.values()];
    body.push(['**Total**', '', '', ...TECH.map((t) => `**${tot.filter((c) => c.tech === t).length}**`), `**${tot.length}**`]);
    return tableMd(['Module', 'Requirements', 'Covered', ...TECH, 'Cases'], body);
  },
  techniques: () => {
    const body = TECH.map((t) => { const cs = [...cases.values()].filter((c) => c.tech === t); return [t, ...LEVELS.map((l) => cs.filter((c) => c.level === l).length), `**${cs.length}**`]; });
    body.push(['**Total**', ...LEVELS.map((l) => `**${[...cases.values()].filter((c) => c.level === l).length}**`), `**${cases.size}**`]);
    return tableMd(['Technique', ...LEVELS, 'Total'], body);
  },
  levels: () => {
    const row = (name, cs) => {
      const r = (x) => cs.filter((c) => latest.get(c.id) === x).length;
      const ex = r('pass') + r('fail');
      return [name, cs.length, ex, r('pass'), r('fail'), r('blocked'), r('skipped'), r('not-executed'), ex ? `${Math.round((100 * r('pass')) / ex)}%` : '–'];
    };
    const body = LEVELS.map((l) => row(l, [...cases.values()].filter((c) => c.level === l)));
    body.push(row('**Total**', [...cases.values()]).map((v, i) => (i ? `**${v}**` : v)));
    return tableMd(['Level', 'Designed', 'Executed', 'Pass', 'Fail', 'Blocked', 'Skipped', 'Not executed', 'Pass rate'], body);
  },
  runs: () => tableMd(['Run', 'Tester', 'Scope', 'Pass', 'Fail', 'Blocked', 'Skipped', 'Not exec.'],
    runs.map((r) => {
      const c = (k) => r.counts[k] ?? 0; const any = Object.keys(r.counts).length;
      return [r.id, r.tester, r.title, ...(any ? [c('pass'), c('fail'), c('blocked'), c('skipped'), c('not-executed')] : ['–', '–', '–', '–', '–'])];
    })),
  'defects-severity': () => {
    const real = defects.filter((d) => !['Duplicate', 'Rejected'].includes(d.status));
    const PR = ['P1', 'P2', 'P3', 'P4'];
    const body = ['S1', 'S2', 'S3', 'S4'].map((s) => [s, ...PR.map((p) => real.filter((d) => d.sev === s && d.pri === p).length || '–'), `**${real.filter((d) => d.sev === s).length}**`]);
    body.push(['**Total**', ...PR.map((p) => `**${real.filter((d) => d.pri === p).length}**`), `**${real.length}**`]);
    return tableMd(['Severity', ...PR, 'Total'], body);
  },
  'defect-register': () => tableMd(['ID', 'Title', 'Module', 'Sev.', 'Pri.', 'Status'],
    defects.map((d) => [d.id, d.title.replace(/\|/g, '\\|'), d.mod, d.sev, d.pri, d.status])),
};

// ---------- excerpts from design and white-box files ----------
function sectionOf(file, match) {
  const lines = read('3-design', `${file}.md`).split('\n');
  const start = lines.findIndex((l) => /^## /.test(l) && match(l));
  if (start < 0) throw new Error(`section not found in ${file}`);
  let end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  if (end < 0) end = lines.length;
  return lines.slice(start + 1, end).join('\n').trim();
}
const KEEP = ['ID', 'Req', 'Level', 'Input / steps', 'Expected'];
function excerpt(file, code, n) {
  const body = sectionOf(file, (l) => l.trim().endsWith(`(${code})`));
  const out = []; let header = null; let idx = []; let shown = 0; let total = 0;
  const note = () => { if (header && header[0] === 'ID' && total > shown) out.push('', `*${shown} of ${total} ${code} cases of this module shown.*`); };
  for (const line of body.split('\n')) {
    if (line.trim().startsWith('|')) {
      const c = cells(line);
      if (!header) {
        header = c.map(clean);
        if (header[0] === 'ID') { idx = KEEP.map((k) => header.indexOf(k)).filter((i) => i >= 0); out.push(`| ${idx.map((i) => header[i]).join(' | ')} |`, `| ${idx.map(() => '---').join(' | ')} |`); }
        else out.push(line);
        continue;
      }
      if (c.every((x) => /^:?-{2,}:?$/.test(x))) { if (header[0] !== 'ID') out.push(line); continue; }
      if (header[0] === 'ID') { total++; if (shown < n) { out.push(`| ${idx.map((i) => c[i]).join(' | ')} |`); shown++; } continue; }
      out.push(line); continue;
    }
    note(); header = null; shown = 0; total = 0; out.push(line);
  }
  note();
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}
function wb(file, heading) {
  const fn = file.includes('201') ? 'updateWorkerProfile' : 'applyForJob';
  let body = sectionOf(file, (l) => l.replace(/^## /, '').trim() === heading);
  if (heading === 'Control-flow graph') {
    body = body.replace(/<p class="fig-title"><strong>(.*?)<\/strong><\/p>\s*(```mermaid[\s\S]*?```)/g, (_, cap, g) => `${g}\n\nFigure: Control-flow graph of ${fn}, ${cap.replace(/^Part (\d) · /, 'part $1, ')}`);
    body = body.replace(/```mermaid\n[\s\S]*?\n```/g, (blk, off, all) => (all.slice(off + blk.length).startsWith('\n\nFigure:') ? blk : `${blk}\n\nFigure: Control-flow graph of ${fn}`));
  }
  return `### ${heading}\n\n${body}`;
}
const wbcode = (file) => sectionOf(file, (l) => l.trim() === '## Code with numbered nodes');

// ---------- assemble ----------
const chapters = readdirSync(P('6-reports', 'report')).filter((f) => f.endsWith('.md')).sort();
let body = chapters.map((f) => read('6-reports', 'report', f)).join('\n\n');
body = body.replace(/\{\{table:([a-z-]+)\}\}/g, (_, k) => gen[k]())
  .replace(/\{\{section:([^:}]+):([A-Z]+):(\d+)\}\}/g, (_, f, c, n) => excerpt(f, c, +n))
  .replace(/\{\{wb:([^:}]+):([^}]+)\}\}/g, (_, f, h) => wb(f, h))
  .replace(/\{\{wbcode:([^}]+)\}\}/g, (_, f) => wbcode(f));
// Keep requirement, test-case, defect and run IDs on one line inside table cells (outside code spans).
body = body.split('\n').map((line) => (line.trim().startsWith('|')
  ? line.split(/(`[^`]*`)/).map((seg) => (seg.startsWith('`') ? seg : seg.replace(/\b((?:TC-M\d+|DEF|RUN|SR|NFR|FR|BR|VR|UC|WB|Q)-\d+)\b/g, '<span class="nowrap">$1</span>'))).join('')
  : line)).join('\n');
let tno = 0; let fno = 0;
body = body.replace(/^Table: (.+)$/gm, (_, c) => `<p class="tcap">Table ${++tno}. ${c}</p>`)
  .replace(/^Figure: (.+)$/gm, (_, c) => `<p class="fcap">Figure ${++fno}. ${c}</p>`);
writeFileSync(join(BUILD, 'report.md'), body);

copyFileSync(P('assets', 'namal-logo.png'), join(BUILD, 'namal-logo.png'));
const front = `<div class="cover">
<img class="logo" src="namal-logo.png" alt="Namal University logo">
<p class="uni">Namal University, Mianwali</p>
<p class="dept">Department of Computer Science</p>
<p class="course">CSC-422 Software Testing<br>Complex Computing Problem (CCP)</p>
<h1 class="title">Test Report</h1>
<p class="subtitle">Kaamzone: A Local Jobs and Skilled Workers Marketplace</p>
<table class="team"><tr><th>Submitted by</th><th>Registration No.</th></tr>
<tr><td>Ahmad Hassan</td><td>NUM-BSCS-2023-25</td></tr>
<tr><td>Muhammad Gulfam Afzal</td><td>NUM-BSCS-2023-31</td></tr></table>
<p class="date">27 December 2026</p>
</div>
<div class="control">
<p class="ctitle">Document Control</p>
<table>
<tr><td>Document</td><td>Kaamzone Test Report</td></tr>
<tr><td>Version</td><td>1.0 (final)</td></tr>
<tr><td>Date</td><td>27 December 2026</td></tr>
<tr><td>Course</td><td>CSC-422 Software Testing, Complex Computing Problem</td></tr>
<tr><td>System under test</td><td>Kaamzone 0.1.0, branch <code>main</code>, commit <code>cf034ab</code></td></tr>
<tr><td>Test basis</td><td>Software Requirements Specification v1.1</td></tr>
<tr><td>Documentation standard</td><td>ISO/IEC/IEEE 29119-3:2021</td></tr>
<tr><td>Authors</td><td>Ahmad Hassan (NUM-BSCS-2023-25), Muhammad Gulfam Afzal (NUM-BSCS-2023-31)</td></tr>
<tr><td>Repository</td><td><a href="https://github.com/GulfamAfzal/kaamzone">https://github.com/GulfamAfzal/kaamzone</a></td></tr>
</table>
</div>`;
writeFileSync(join(BUILD, 'front.html'), front);

const css = `<style>
@page { size: A4; margin: 22mm 20mm 24mm 22mm; }
body { font-family: "Times New Roman", Times, serif; font-size: 12pt; line-height: 1.4; color: #000; max-width: none; margin: 0; padding: 0; text-align: justify; hyphens: auto; }
p, li { orphans: 3; widows: 3; }
h1, h2, h3, h4 { font-family: "Times New Roman", Times, serif; color: #000; text-align: left; page-break-after: avoid; break-after: avoid; }
h1 { font-size: 16pt; font-weight: bold; margin: 0 0 14px; padding-bottom: 5px; border-bottom: 1px solid #000; page-break-before: always; }
h2 { font-size: 14pt; font-weight: bold; margin: 20px 0 8px; }
h3 { font-size: 12pt; font-weight: bold; margin: 16px 0 6px; }
h4 { font-size: 12pt; font-weight: bold; font-style: italic; margin: 12px 0 4px; }
ul, ol { margin: 6px 0 10px; padding-left: 22px; }
li { margin: 3px 0; }
table { border-collapse: collapse; width: 100%; margin: 4px 0 14px; font-size: 10pt; line-height: 1.3; text-align: left; page-break-inside: auto; }
tr { page-break-inside: avoid; }
th, td { border: 1px solid #808080; padding: 4px 6px; vertical-align: top; }
th { background: #e6e6e6; font-weight: bold; }
.tcap { font-size: 10.5pt; font-weight: bold; margin: 14px 0 4px; text-align: left; page-break-after: avoid; break-after: avoid; }
.fcap { font-size: 10.5pt; font-style: italic; text-align: center; margin: 4px 0 14px; }
code { font-family: "Courier New", "Liberation Mono", monospace; font-size: 9pt; }
pre { background: #f5f5f5; border: 1px solid #cccccc; padding: 8px 10px; font-size: 7.5pt; line-height: 1.25; white-space: pre-wrap; word-break: break-word; text-align: left; page-break-inside: auto; }
pre code { font-size: 7.5pt; }
em { font-size: 10pt; }
a { color: #000; text-decoration: none; }
.nowrap { white-space: nowrap; }
input[type=checkbox] { accent-color: #000; filter: grayscale(1); }
.mermaid { text-align: center; margin: 6px 0 0; page-break-inside: avoid; break-inside: avoid; }
.mermaid svg { max-width: 100%; height: auto; max-height: 205mm; }
#TOC { page-break-before: always; page-break-after: always; }
#TOC ul { list-style: none; padding-left: 0; margin: 0; }
#TOC ul ul { padding-left: 22px; }
#TOC li { margin: 4px 0; font-size: 12pt; text-align: left; }
#TOC > ul > li > a { font-weight: bold; }
#TOC a { color: #000; display: flex; align-items: baseline; }
.toc-dots { flex: 1; border-bottom: 1px dotted #000; margin: 0 5px; position: relative; top: -3px; }
.toc-pg { min-width: 20px; text-align: right; }
nav#TOC::before { content: "Contents"; display: block; font-size: 16pt; font-weight: bold; border-bottom: 1px solid #000; padding-bottom: 5px; margin-bottom: 12px; }
.cover { text-align: center; padding-top: 6mm; page-break-after: always; }
.cover .logo { width: 42mm; margin-bottom: 8mm; }
.cover .uni { font-size: 20pt; font-weight: bold; margin: 0; text-align: center; }
.cover .dept { font-size: 14pt; margin: 3mm 0 18mm; text-align: center; }
.cover .course { font-size: 13pt; margin: 0 0 14mm; text-align: center; line-height: 1.5; }
.cover .title { font-size: 28pt; border: none; margin: 0 0 4mm; page-break-before: avoid; text-align: center; }
.cover .subtitle { font-size: 15pt; font-style: italic; margin: 0 0 22mm; text-align: center; }
.cover table { width: 70%; margin: 0 auto; font-size: 12pt; }
.cover th, .cover td { padding: 6px 10px; text-align: left; }
.cover .date { font-size: 12pt; margin-top: 16mm; text-align: center; }
.control .ctitle { font-size: 16pt; font-weight: bold; border-bottom: 1px solid #000; padding-bottom: 5px; margin: 0 0 14px; }
.control table { font-size: 11pt; }
.control td:first-child { font-weight: bold; width: 32%; background: #f2f2f2; }
header#title-block-header { display: none; }
</style>
<script type="module">
import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';
import elkLayouts from 'https://cdn.jsdelivr.net/npm/@mermaid-js/layout-elk@0/dist/mermaid-layout-elk.esm.min.mjs';
mermaid.registerLayoutLoaders(elkLayouts);
mermaid.initialize({
  startOnLoad: false, deterministicIds: true, deterministicIDSeed: 'kaamzone', theme: 'base', layout: 'elk',
  elk: { mergeEdges: true, nodePlacementStrategy: 'NETWORK_SIMPLEX' },
  themeVariables: { fontFamily: 'Times New Roman', fontSize: '13px', primaryColor: '#ffffff', primaryBorderColor: '#000000', primaryTextColor: '#000000', lineColor: '#000000', secondaryColor: '#f2f2f2', tertiaryColor: '#ffffff', edgeLabelBackground: '#ffffff' },
  flowchart: { curve: 'step', useMaxWidth: true, htmlLabels: true },
});
await mermaid.run({ querySelector: '.mermaid' });
</script>`;
writeFileSync(join(BUILD, 'header.html'), css);

execFileSync('pandoc', [join(BUILD, 'report.md'), '-f', 'gfm+raw_html', '-t', 'html5', '--standalone', '--toc', '--toc-depth=2', '--no-highlight',
  '--metadata', 'title=Kaamzone Test Report', '-H', join(BUILD, 'header.html'), '--include-before-body', join(BUILD, 'front.html'),
  '-o', join(BUILD, 'report.html')]);
const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
let html = readFileSync(join(BUILD, 'report.html'), 'utf8');
html = html.replace(/<pre class="mermaid"><code>([\s\S]*?)<\/code><\/pre>/g, (_, c) => `<div class="mermaid">${unescape(c)}</div>`);
writeFileSync(join(BUILD, 'report.html'), html);

const RAW = join(BUILD, 'raw.pdf');
const PY = process.env.PYTHON || (existsSync(join(BUILD, 'venv', 'bin', 'python')) ? join(BUILD, 'venv', 'bin', 'python') : 'python3');
const CHROME = process.env.CHROME || 'google-chrome';
const print = () => execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-pdf-header-footer', '--virtual-time-budget=90000',
  '--generate-pdf-document-outline', '--run-all-compositor-stages-before-draw', `--print-to-pdf=${RAW}`, `file://${join(BUILD, 'report.html')}`], { stdio: 'ignore' });
const outline = () => JSON.parse(execFileSync(PY, ['-c', 'import sys, json, pymupdf; print(json.dumps(pymupdf.open(sys.argv[1]).get_toc()))', RAW], { encoding: 'utf8' }));

// Contents page numbers: print, read each heading's page from the PDF outline, write the numbers into the
// contents, print again; repeat until the numbers are stable (the contents' own length cannot shift them).
const baseHtml = html;
let pages = null;
for (let pass = 0; pass < 3; pass++) {
  print();
  const found = outline().filter(([lvl]) => lvl <= 2).map(([, title, page]) => [title.trim(), page]);
  const key = JSON.stringify(found);
  if (pages && JSON.stringify(pages) === key) break;
  pages = found;
  const queue = [...found];
  html = baseHtml.replace(/(<nav id="TOC"[\s\S]*?<\/nav>)/, (nav) => nav.replace(/<a href="(#[^"]+)"([^>]*)>([\s\S]*?)<\/a>/g, (m, href, attrs, label) => {
    const text = label.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const i = queue.findIndex(([t]) => t === text);
    if (i < 0) return m;
    const [, page] = queue.splice(i, 1)[0];
    return `<a href="${href}"${attrs}><span class="toc-t">${label}</span><span class="toc-dots"></span><span class="toc-pg">${page}</span></a>`;
  }));
  writeFileSync(join(BUILD, 'report.html'), html);
}

// Running footer with page numbers (from page 2), in Times New Roman.
execFileSync(PY, ['-c', `
import sys, os, pymupdf
src, out = sys.argv[1], sys.argv[2]
doc = pymupdf.open(src); n = len(doc)
font = next(p for p in ('/usr/share/fonts/truetype/msttcorefonts/Times_New_Roman.ttf', 'C:/Windows/Fonts/times.ttf') if os.path.exists(p))
tnr = pymupdf.Font(fontfile=font)
for i, page in enumerate(doc):
    if i == 0: continue
    w, h = page.rect.width, page.rect.height
    page.draw_line((62, h - 52), (w - 57, h - 52), color=(0.5, 0.5, 0.5), width=0.5)
    page.insert_text((62, h - 38), 'Kaamzone Test Report', fontsize=9, fontname='TNR', fontfile=font, color=(0.25, 0.25, 0.25))
    label = f'Page {i + 1} of {n}'
    page.insert_text((w - 57 - tnr.text_length(label, fontsize=9), h - 38), label, fontsize=9, fontname='TNR', fontfile=font, color=(0.25, 0.25, 0.25))
doc.set_metadata({'title': 'Kaamzone Test Report', 'author': 'Ahmad Hassan, Muhammad Gulfam Afzal', 'subject': 'CSC-422 Software Testing, Complex Computing Problem'})
doc.save(out, garbage=3, deflate=True)
`, RAW, OUT]);
console.log(existsSync(OUT) ? `wrote ${OUT} (tables ${tno}, figures ${fno})` : 'PDF was not created');
