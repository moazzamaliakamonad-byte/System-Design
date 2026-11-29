#!/usr/bin/env node
// Site checker. Run from the repo root:  node scripts/check.mjs [file ...]
// With no arguments it checks every page. Exits 1 if anything fails.

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';

const root = resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', '.superpowers', 'docs', 'scripts']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(html|md)$/.test(name)) out.push(p);
  }
  return out;
}

// Phrases the course must never contain again (the old meme voice and AI leftovers).
const BANNED = [
  /\[cite:/i, /\baura\b/i, /chat,? is this/i, /\bbro\b/i, /\bPOV:/, /looks inside/i,
  /let'?s dive in/i, /meme-box/, /co-authored-by/i, /generated (with|by) (claude|ai\b|chatgpt|copilot)/i, /\bclaude\b/i,
  /\banthropic\b/i, /just put the fries/i, /i'?m tired,? boss/i,
];
// Lowercase "bro" can appear inside real words (broker, browser) — the \b guards that.

const LESSON_PARTS = ['class="chat', 'class="incident', 'class="puzzle', 'class="sim', 'class="quiz', 'class="ship'];

const problems = [];
const fail = (file, rule, detail) => problems.push(`${relative(root, file)}: ${rule}: ${detail}`);

const args = process.argv.slice(2).map(a => resolve(root, a));
const files = args.length ? args : walk(root);

for (const file of files) {
  if (!existsSync(file)) { fail(file, 'missing', 'file does not exist'); continue; }
  const text = readFileSync(file, 'utf8');
  const isRepoDoc = file.endsWith('.md');

  for (const re of BANNED) {
    // AGENT_MEMORY.md lists the banned phrases on purpose.
    if (file.endsWith('AGENT_MEMORY.md') || file.endsWith('CONTRIBUTING.md')) break;
    const m = text.match(re);
    if (m) fail(file, 'banned-phrase', JSON.stringify(m[0]));
  }
  if (isRepoDoc) continue;

  // Strip scripts before scanning attributes so template strings don't count as links.
  const markup = text.replace(/<script[\s\S]*?<\/script>/g, '');

  // 1. Every relative link resolves.
  for (const m of markup.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    let target = m[1];
    if (/^(https?:|mailto:|#|data:|javascript:)/.test(target)) continue;
    target = decodeURIComponent(target.split('#')[0].split('?')[0]);
    if (!target) continue;
    const abs = resolve(dirname(file), target);
    if (!existsSync(abs)) fail(file, 'broken-link', m[1]);
  }

  // 1b. A double quote inside an attribute value silently truncates it (e.g. data-why="… "page 2" …").
  for (const m of markup.matchAll(/\b(data-why|aria-label|title)="[^"]*"[A-Za-z0-9(]/g)) {
    fail(file, 'broken-attribute', m[0].slice(0, 60));
  }

  // 2. In-page anchors exist.
  const idList = [...markup.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const ids = new Set(idList);
  const seenIds = new Set();
  for (const id of idList) { if (seenIds.has(id)) fail(file, 'duplicate-id', id); seenIds.add(id); }
  for (const m of markup.matchAll(/\bhref="#([^"]+)"/g)) {
    if (!ids.has(m[1])) fail(file, 'broken-anchor', '#' + m[1]);
  }

  if (file === join(root, 'index.html')) {
    if (!markup.includes('assets/course.css')) fail(file, 'shared-assets', 'index must use assets/course.css');
    continue;
  }

  // Reference pages (cheat sheets) share the design system but not the lesson anatomy.
  if (/[\\/]reference[\\/]/.test(file)) {
    if (!markup.includes('assets/course.css')) fail(file, 'shared-assets', 'missing assets/course.css');
    continue;
  }

  // 3. Lesson anatomy.
  for (const part of LESSON_PARTS) if (!markup.includes(part)) fail(file, 'anatomy', `missing ${part}"`);
  if (!markup.includes('assets/course.css')) fail(file, 'shared-assets', 'missing assets/course.css');
  if (!text.includes('assets/course.js')) fail(file, 'shared-assets', 'missing assets/course.js');
  if (/<style>[\s\S]{4000,}?<\/style>/.test(text)) fail(file, 'shared-assets', 'page-level <style> over 4000 chars — move shared styles to course.css');

  // 4. SVG colours must come from CSS variables so dark mode works.
  for (const svg of markup.matchAll(/<svg[\s\S]*?<\/svg>/g)) {
    const hex = svg[0].match(/(?:fill|stroke|stop-color)="#[0-9a-fA-F]{3,8}"/);
    if (hex) fail(file, 'svg-hardcoded-colour', hex[0]);
  }

  // 5. Quiz questions have a valid answer index.
  for (const q of markup.matchAll(/<div class="q"[^>]*data-answer="(\d+)"[^>]*>([\s\S]*?)<\/div>\s*<!-- \/q -->/g)) {
    const options = (q[2].match(/<button/g) || []).length;
    if (Number(q[1]) >= options) fail(file, 'quiz-answer', `data-answer=${q[1]} but ${options} options`);
  }
  const qCount = (markup.match(/<div class="q"/g) || []).length;
  const qClosed = (markup.match(/<!-- \/q -->/g) || []).length;
  if (qCount && qCount !== qClosed) fail(file, 'quiz-markup', `${qCount} questions but ${qClosed} "<!-- /q -->" end markers`);
  if (markup.includes('class="quiz') && qCount < 5) fail(file, 'quiz-size', `only ${qCount} questions (need 5+)`);
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problem(s) in ${new Set(problems.map(p => p.split(':')[0])).size} file(s).`);
  process.exit(1);
}
console.log(`OK — ${files.length} file(s) checked.`);
