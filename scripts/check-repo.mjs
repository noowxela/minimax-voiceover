#!/usr/bin/env node
// Repo guardrails run by CI (.github/workflows/ci.yml) and locally with `npm run check:repo`.
// No env files except .env.example are tracked, and no tracked text file contains a MiniMax / OpenAI-style
// secret key, private key or GitHub token. Values are never printed; only the file and the rule that matched.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const errors = [];

for (const f of tracked) {
  const base = path.basename(f);
  if (/^\.env(\..+)?$/.test(base) && base !== '.env.example') errors.push(`${f}: env files must not be committed (only .env.example)`);
}
const patterns = [
  ['API secret key (sk-…)', /\bsk-[A-Za-z0-9_-]{20,}/],
  ['JWT-shaped token', /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ['private key block', /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['GitHub token', /gh[pousr]_[0-9A-Za-z]{36}/],
];
const textExt = /\.(m?[jt]sx?|cjs|json|md|html|css|ya?ml|txt|example|svg)$|(^|\/)\.env\.example$/;
for (const f of tracked) {
  if (!textExt.test(f) || f === 'package-lock.json') continue;
  let text;
  try { text = fs.readFileSync(path.join(root, f), 'utf8'); } catch { continue; }
  for (const [label, re] of patterns) if (re.test(text)) errors.push(`${f}: looks like it contains an ${label}; keep keys in .env.local, Vercel env vars or the browser BYOK field`);
}
for (const f of tracked.filter(f => /(^|\/)\.env\.example$/.test(f))) {
  const m = fs.readFileSync(path.join(root, f), 'utf8').match(/^MINIMAX_API_KEY=(.*)$/m);
  if (m && m[1].trim()) errors.push(`${f}: MINIMAX_API_KEY must stay empty in the example file`);
}

if (errors.length) {
  console.error('check-repo failed:\n' + errors.map(e => '  - ' + e).join('\n'));
  process.exit(1);
}
console.log(`check-repo ok: ${tracked.length} tracked files`);
