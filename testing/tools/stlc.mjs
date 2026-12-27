#!/usr/bin/env node
// STLC helper for the Kaamzone test project. No dependencies, Node 20+.
//
//   node testing/tools/stlc.mjs check    validate every testing file (exit 1 on errors)
//   node testing/tools/stlc.mjs report   check, then write testing/6-reports/status.md
//
// Every number in a report comes from this script, never from counting by hand.

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const P = (...p) => join(ROOT, ...p);

const TECHNIQUES = ['EP', 'BVA', 'DT', 'ST', 'UC', 'WB', 'EG', 'EXP', 'PERF', 'SEC', 'SMOKE'];
const LEVELS = ['Unit', 'Integration', 'System', 'Acceptance'];
const RESULTS = ['pass', 'fail', 'blocked', 'skipped', 'not-executed', 'needs-update', 'flaky'];
const PRIORITIES = ['P1', 'P2', 'P3', 'P4'];
const SEVERITIES = ['S1', 'S2', 'S3', 'S4'];
const DEFECT_STATUSES = ['New', 'Reported', 'Duplicate', 'Rejected']; // detect and report only, no fixing
const NOT_A_DEFECT = ['Duplicate', 'Rejected'];

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

// ---------- parsing ----------

const clean = (s) => (s ?? '').replace(/\*\*|`/g, '').trim();
const listMd = (dir) =>
  existsSync(P(dir)) ? readdirSync(P(dir)).filter((f) => f.endsWith('.md') && !f.startsWith('_')).sort() : [];

// Every markdown table in a file, as arrays of row objects keyed by header name.
function tables(text) {
  const out = [];
  let header = null;
  let rows = [];
  let heading = '';
  const cells = (line) =>
    line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, '|').trim());
  const flush = () => {
    if (header) { rows.heading = heading; out.push(rows); }
    header = null;
    rows = [];
  };
  for (const line of text.split('\n')) {
    if (/^#{1,6} /.test(line)) heading = line.replace(/^#+\s*/, '').trim();
    if (!line.trim().startsWith('|')) { flush(); continue; }
    const c = cells(line);
    if (!header) { header = c.map(clean); continue; }
    if (c.every((x) => /^:?-{2,}:?$/.test(x))) continue;
    rows.push(Object.fromEntries(header.map((h, i) => [h, c[i] ?? ''])));
  }
  flush();
  return out;
}

// "- key: value" lines at the top of run and defect files.
function meta(text) {
  const m = {};
  for (const line of text.split('\n')) {
    const r = line.match(/^- ([a-z-]+):\s*(.*)$/);
    if (r && !(r[1] in m)) m[r[1]] = clean(r[2]);
  }
  return m;
}

const refs = (s, prefix) =>
  clean(s).match(new RegExp(prefix === 'TC' ? 'TC-M\\d+-\\d+' : `${prefix}-\\d+`, 'g')) ?? [];

// ---------- load ----------

// Requirements
const requirements = new Map();
if (existsSync(P('0-basis', 'requirements.md'))) {
  for (const t of tables(readFileSync(P('0-basis', 'requirements.md'), 'utf8').replace(/\r\n/g, '\n')))
    for (const r of t) {
      const id = clean(r.ID);
      if (/^(FR|BR|VR|NFR|UC)-\d+/.test(id)) requirements.set(id, { id, text: clean(r.Requirement), module: clean(r.Module) });
    }
}

// Test cases
const cases = new Map();
const designFiles = [];
for (const f of listMd('3-design')) {
  const where = `3-design/${f}`;
  const mod = basename(f, '.md').split('-')[0];
  const designText = readFileSync(P('3-design', f), 'utf8').replace(/\r\n/g, '\n');
  const reviewedBy = meta(designText)['reviewed-by'] ?? '';
  designFiles.push({ file: where, module: mod, reviewedBy });
  if (!reviewedBy) warn(where, 'not peer-reviewed yet (reviewed-by is empty)');
  for (const t of tables(designText)) {
    // One table per technique, under a heading that names it: "## Boundary value analysis (BVA)".
    const techs = [...new Set(t.filter((r) => /^TC-/.test(clean(r.ID))).map((r) => clean(r.Technique)))];
    if (techs.length > 1) err(where, `table under "${t.heading}" mixes techniques (${techs.join(', ')}): use one table per technique`);
    if (techs.length === 1) {
      const code = t.heading.match(/\(([A-Z]+)\)\s*$/)?.[1];
      if (!code) err(where, `test case table under "${t.heading}" needs a heading ending in its technique code, e.g. "## Boundary value analysis (BVA)"`);
      else if (code !== techs[0]) err(where, `table under "${t.heading}" holds ${techs[0]} cases, but its heading says ${code}`);
    }
    for (const r of t) {
      const id = clean(r.ID);
      if (!/^TC-/.test(id)) continue;
      if (cases.has(id)) { err(where, `duplicate test case id ${id} (also in ${cases.get(id).file})`); continue; }
      const tc = {
        id, file: where, module: mod,
        req: clean(r.Req), technique: clean(r.Technique), level: clean(r.Level),
        expected: clean(r.Expected), auto: clean(r.Auto),
      };
      cases.set(id, tc);
      if (!tc.expected) err(where, `${id} has no Expected result`);
      if (!TECHNIQUES.includes(tc.technique)) err(where, `${id} technique "${tc.technique}" is not one of ${TECHNIQUES.join(', ')}`);
      if (!LEVELS.includes(tc.level)) err(where, `${id} level "${tc.level}" is not one of ${LEVELS.join(', ')}`);
      if (!tc.req || /TBD/i.test(tc.req)) warn(where, `${id} is not traced to a requirement yet (Req = ${tc.req || 'empty'})`);
      else
        for (const q of tc.req.split(/[,\s]+/).filter(Boolean))
          if (requirements.size && !requirements.has(q)) err(where, `${id} traces to ${q}, which is not in 0-basis/requirements.md`);
    }
  }
}

// Defects
const defects = new Map();
for (const f of listMd('5-defects')) {
  const where = `5-defects/${f}`;
  const text = readFileSync(P('5-defects', f), 'utf8').replace(/\r\n/g, '\n');
  const m = meta(text);
  const id = m.id || basename(f, '.md');
  const d = {
    id, file: where,
    title: (text.match(/^# (.+)$/m)?.[1] ?? '').replace(/^DEF-\d+\s*[·:-]\s*/, ''),
    severity: m.severity, status: m.status, module: m.module, foundBy: m['found-by'] ?? '', github: m.github ?? '',
    reviewedBy: m['reviewed-by'] ?? '', priority: m.priority ?? '',
  };
  if (!d.priority) warn(where, 'no priority yet (P1–P4)');
  else if (!PRIORITIES.includes(d.priority)) err(where, `priority "${d.priority}" is not one of ${PRIORITIES.join(', ')}`);
  if (!d.reviewedBy) warn(where, 'not peer-reviewed yet (reviewed-by is empty)');
  if (defects.has(id)) err(where, `duplicate defect id ${id}`);
  defects.set(id, d);
  if (!basename(f).startsWith(id)) err(where, `file name should start with its id ${id}`);
  if (!SEVERITIES.includes(d.severity)) err(where, `severity "${d.severity}" is not one of ${SEVERITIES.join(', ')}`);
  if (!DEFECT_STATUSES.includes(d.status)) err(where, `status "${d.status}" is not one of ${DEFECT_STATUSES.join(', ')}`);
  if (!d.title) err(where, 'missing "# DEF-xxx · title" heading');
  for (const tc of refs(d.foundBy, 'TC')) if (!cases.has(tc)) err(where, `found-by ${tc} is not a known test case`);
}

// Runs (sorted by file name, so RUN-002 overrides RUN-001)
const runs = [];
const latest = new Map(); // tc id -> { result, run, defects }
const measured = new Map(); // NFR id -> [{ result, run, defects }] from the NFR tables of runs
for (const f of listMd('4-runs')) {
  const where = `4-runs/${f}`;
  const text = readFileSync(P('4-runs', f), 'utf8').replace(/\r\n/g, '\n');
  const m = meta(text);
  const run = { id: m.run || basename(f, '.md'), date: m.date, tester: m.tester, build: m.build, counts: {} };
  for (const k of ['date', 'tester', 'build']) if (!m[k]) err(where, `missing "- ${k}:" line`);
  for (const t of tables(text))
    for (const r of t) {
      const tc = clean(r.TC);
      if (!/^TC-/.test(tc)) continue;
      const result = clean(r.Status ?? r.Result).toLowerCase();
      const ds = refs(r.Defect, 'DEF');
      if (!cases.has(tc)) { err(where, `${tc} is not a known test case`); continue; }
      if (!RESULTS.includes(result)) { err(where, `${tc} result "${result}" is not one of ${RESULTS.join(', ')}`); continue; }
      if (result === 'fail' && ds.length === 0) err(where, `${tc} failed but names no defect`);
      for (const d of ds) if (!defects.has(d)) err(where, `${tc} names ${d}, which has no file in 5-defects/`);
      run.counts[result] = (run.counts[result] ?? 0) + 1;
      latest.set(tc, { result, run: run.id, defects: ds });
    }
  for (const t of tables(text))
    for (const r of t) {
      const nfr = (clean(r.NFR ?? r['NFR ID']).match(/^NFR-\d+/) ?? [])[0];
      const verdict = r.Status ?? r.Verdict;
      if (!nfr || verdict === undefined) continue;
      const res = (clean(verdict).toLowerCase().match(/^[a-z-]+/) ?? ['?'])[0];
      if (!measured.has(nfr)) measured.set(nfr, []);
      measured.get(nfr).push({ result: res, run: run.id, defects: refs(verdict, 'DEF') });
    }
  runs.push(run);
}

// Static review log
// Static review: every file in 2-static/ (review-log.md plus one review-<area>.md per review area)
const reviewFindings = [];
for (const f of listMd('2-static'))
  for (const t of tables(readFileSync(P('2-static', f), 'utf8').replace(/\r\n/g, '\n')))
    for (const r of t) {
      const id = clean(r.ID);
      if (!/^SR-\d+/.test(id)) continue;
      if (reviewFindings.includes(id)) err(`2-static/${f}`, `duplicate static finding id ${id}`);
      reviewFindings.push(id);
      for (const d of refs(r.Defect, 'DEF')) if (!defects.has(d)) err(`2-static/${f}`, `${id} names ${d}, which has no file in 5-defects/`);
    }

// ---------- output ----------

const cmd = process.argv[2] ?? 'check';
for (const w of warnings) console.log(`warning  ${w}`);
for (const e of errors) console.log(`ERROR    ${e}`);
console.log(
  `\n${requirements.size} requirements · ${cases.size} test cases · ${runs.length} runs · ` +
  `${defects.size} defects · ${reviewFindings.length} static findings · ${errors.length} errors · ${warnings.length} warnings`,
);

if (cmd === 'report') writeReport();
else if (cmd !== 'check') { console.log(`unknown command "${cmd}" (use check or report)`); process.exit(2); }
process.exit(errors.length ? 1 : 0);

function writeReport() {
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–');
  const row = (cells) => `| ${cells.join(' | ')} |`;
  const L = [];
  const now = new Date().toISOString().slice(0, 10);
  // Executed = actually run to a verdict. Blocked, skipped and not-executed are reported separately.
  const RAN = ['pass', 'fail', 'flaky', 'needs-update'];
  const executed = [...latest.values()].filter((x) => RAN.includes(x.result));
  const byResult = (r) => [...latest.values()].filter((x) => x.result === r).length;
  const passed = executed.filter((x) => x.result === 'pass').length;

  L.push('# Test status report', '');
  L.push(`Generated by \`node testing/tools/stlc.mjs report\` on ${now}. Do not edit by hand; edit the source files and regenerate.`, '');
  if (errors.length) L.push(`> ⚠️ ${errors.length} validation errors. Run \`node testing/tools/stlc.mjs check\` and fix them; numbers below may be wrong.`, '');

  L.push('## Summary', '');
  L.push(row(['Measure', 'Value']), row(['---', '---']));
  L.push(row(['Requirements', requirements.size]));
  L.push(row(['Requirements covered by ≥1 test case', `${[...requirements.keys()].filter((q) => [...cases.values()].some((c) => c.req.split(/[,\s]+/).includes(q))).length} / ${requirements.size}`]));
  L.push(row(['Test cases designed', cases.size]));
  L.push(row(['Test cases executed (pass, fail, flaky, needs-update)', `${executed.length} / ${cases.size} (${pct(executed.length, cases.size)})`]));
  L.push(row(['Pass rate of executed', `${passed} / ${executed.length} (${pct(passed, executed.length)})`]));
  L.push(row(['Failed', byResult('fail')]));
  L.push(row(['Blocked', byResult('blocked')]));
  L.push(row(['Skipped (pending SRS questions)', byResult('skipped')]));
  L.push(row(['Not executed (risk-based selection)', byResult('not-executed')]));
  L.push(row(['Never scheduled in any run', cases.size - latest.size]));
  L.push(row(['Defects found (excluding Duplicate and Rejected)', [...defects.values()].filter((d) => !NOT_A_DEFECT.includes(d.status)).length]));
  L.push(row(['Design files peer-reviewed', `${designFiles.filter((d) => d.reviewedBy).length} / ${designFiles.length}`]));
  L.push(row(['Defects peer-reviewed', `${[...defects.values()].filter((d) => d.reviewedBy).length} / ${defects.size}`]));
  L.push(row(['Static review findings', reviewFindings.length]), '');

  L.push('## Requirement coverage by module', '');
  L.push(row(['Module', 'Requirements', 'Covered by ≥1 case', 'Uncovered']), row(Array(4).fill('---')));
  const reqModules = [...new Set([...requirements.values()].flatMap((q) => q.module.split(/,\s*/)))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  for (const m of reqModules) {
    const qs = [...requirements.values()].filter((q) => q.module.split(/,\s*/).includes(m));
    const cov = qs.filter((q) => [...cases.values()].some((c) => c.req.split(/[,\s]+/).includes(q.id))).length;
    L.push(row([m, qs.length, cov, qs.length - cov]));
  }
  L.push('');

  L.push('## Progress by module', '');
  L.push(row(['Module', 'Cases', 'Executed', 'Pass', 'Fail', 'Blocked', 'Skipped', 'Not executed', 'Never scheduled']), row(Array(9).fill('---')));
  const modules = [...new Set([...cases.values()].map((c) => c.module))].sort();
  for (const m of modules) {
    const cs = [...cases.values()].filter((c) => c.module === m);
    const r = cs.map((c) => latest.get(c.id)?.result);
    const n = (x) => r.filter((v) => v === x).length;
    const run = r.filter(Boolean).length;
    const executed = n('pass') + n('fail') + n('flaky') + n('needs-update');
    L.push(row([m, cs.length, executed, n('pass'), n('fail'), n('blocked'), n('skipped'), n('not-executed'), cs.length - run]));
  }
  L.push('');

  L.push('## Coverage by technique and level', '');
  L.push(row(['Technique', ...LEVELS, 'Total']), row(Array(LEVELS.length + 2).fill('---')));
  for (const t of TECHNIQUES) {
    const cs = [...cases.values()].filter((c) => c.technique === t);
    if (cs.length) L.push(row([t, ...LEVELS.map((l) => cs.filter((c) => c.level === l).length), cs.length]));
  }
  L.push('');

  L.push('## Defects', '');
  L.push(row(['Severity', ...DEFECT_STATUSES, 'Total']), row(Array(DEFECT_STATUSES.length + 2).fill('---')));
  for (const s of SEVERITIES) {
    const ds = [...defects.values()].filter((d) => d.severity === s);
    L.push(row([s, ...DEFECT_STATUSES.map((st) => ds.filter((d) => d.status === st).length), ds.length]));
  }
  L.push('', row(['ID', 'Sev', 'Status', 'Module', 'Title', 'Found by', 'GitHub']), row(Array(7).fill('---')));
  for (const d of [...defects.values()].sort((a, b) => a.severity.localeCompare(b.severity) || a.id.localeCompare(b.id)))
    L.push(row([`[${d.id}](../${d.file})`, d.severity, d.status, d.module, d.title, d.foundBy, d.github || '–']));
  L.push('');

  L.push('## Traceability matrix', '');
  L.push(row(['Requirement', 'Test cases', 'Latest results', 'Defects']), row(Array(4).fill('---')));
  const byReq = new Map([...requirements.keys()].map((q) => [q, []]));
  for (const c of cases.values())
    for (const q of (c.req && !/TBD/i.test(c.req) ? c.req.split(/[,\s]+/).filter(Boolean) : ['(untraced)'])) {
      if (!byReq.has(q)) byReq.set(q, []);
      byReq.get(q).push(c);
    }
  for (const [q, cs] of byReq) {
    const res = [...new Set(cs.map((c) => latest.get(c.id)?.result ?? 'not run'))];
    const ms = measured.get(q) ?? [];
    for (const x of ms) if (!res.includes(`${x.result} (${x.run}, measured)`)) res.push(`${x.result} (${x.run}, measured)`);
    const ds = [...new Set([...cs.flatMap((c) => latest.get(c.id)?.defects ?? []), ...ms.flatMap((x) => x.defects)])];
    L.push(row([q, cs.map((c) => c.id).join(', ') || (ms.length ? 'no test case; measured in a run' : '**no test case**'), res.join(', ') || '–', ds.join(', ') || '–']));
  }
  L.push('');

  L.push('## Runs', '');
  L.push(row(['Run', 'Date', 'Tester', 'Build', ...RESULTS]), row(Array(4 + RESULTS.length).fill('---')));
  for (const r of runs) L.push(row([r.id, r.date, r.tester, r.build, ...RESULTS.map((x) => r.counts[x] ?? 0)]));
  L.push('');

  writeFileSync(P('6-reports', 'status.md'), L.join('\n'));
  console.log('wrote testing/6-reports/status.md');
}
