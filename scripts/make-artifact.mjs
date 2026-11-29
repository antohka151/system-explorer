#!/usr/bin/env node
// Turns the single-file Vite build (dist-artifact/index.html) into a claude.ai Artifact page:
// the viewer wraps the page in its own <!doctype><html><head><body>, so we emit only the
// title, styles, root element and the inlined module script.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'dist-artifact');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

const grab = (re) => [...html.matchAll(re)].map((m) => m[0]);
const styles = grab(/<style[^>]*>[\s\S]*?<\/style>/g);
const scripts = grab(/<script[^>]*>[\s\S]*?<\/script>/g);
const fonts = grab(/<link[^>]+fonts\.googleapis\.com[^>]*>/g);
if (!scripts.length || !styles.length) throw new Error('Unexpected build output: no inlined script/style found');

const out = [
  '<title>System Explorer</title>',
  '<link rel="preconnect" href="https://fonts.googleapis.com">',
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
  ...fonts,
  ...styles,
  // The viewer's reset sets a light colour scheme and 14px body; this app is deliberately dark-only.
  '<style>:root{color-scheme:dark}html,body{height:100%;background:#08090a;color:#dcdee2;-webkit-font-smoothing:antialiased}body{overflow:hidden}</style>',
  '<div id="root"></div>',
  ...scripts,
].join('\n');

// Bundled libraries (micromark) contain a literal U+FFFD; the publisher rejects it as a likely
// encoding error, so write it as the equivalent JS escape (only occurs inside scripts).
const clean = out.replace(/\uFFFD/g, '\\uFFFD');
const target = path.join(dir, 'system-explorer.html');
fs.writeFileSync(target, clean + '\n');
console.log(`wrote ${path.relative(process.cwd(), target)} (${(out.length / 1024).toFixed(0)} KB)`);
