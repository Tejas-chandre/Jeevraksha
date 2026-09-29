import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'frontend', 'src');
const exts = ['.js', '.jsx', '.ts', '.tsx'];
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (exts.includes(path.extname(entry.name))) files.push(full);
  }
}
walk(root);
const unresolved = [];
const fakeClinicalIds = [];
const importRe = /(?:from\s+|import\s*\()\s*['"](\.{1,2}\/[^'"]+)['"]/g;
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  for (const m of text.matchAll(importRe)) {
    const base = path.resolve(path.dirname(file), m[1]);
    const candidates = [base, ...exts.map((e) => base + e), ...exts.map((e) => path.join(base, 'index' + e))];
    if (!candidates.some((c) => fs.existsSync(c))) unresolved.push(`${path.relative(root,file)} -> ${m[1]}`);
  }
  // JVR is intentionally excluded because Dealer/procurement identifiers use it.
  if (/\b(?:CAS|CASE|MR)-\d{3,}/.test(text)) fakeClinicalIds.push(path.relative(root,file));
}
if (unresolved.length) {
  console.error('Unresolved relative imports:\n' + unresolved.join('\n'));
  process.exitCode = 1;
}
if (fakeClinicalIds.length) {
  console.error('Potential legacy clinical IDs:\n' + [...new Set(fakeClinicalIds)].join('\n'));
  process.exitCode = 1;
}
if (!process.exitCode) console.log(`Static frontend contract check passed (${files.length} source files, 0 unresolved relative imports, 0 CAS/CASE/MR clinical ID patterns).`);
