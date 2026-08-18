#!/usr/bin/env node
/**
 * Renders the first page of every project PDF to an image the site can show.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS EXISTS
 * ---------------------------------------------------------------------------
 * A presentation sitting in a run of photographs should look like the rest of
 * the gallery: a card showing its cover, opening the real file on click. The
 * browser will not supply that picture. `<object>`/`<iframe>` render the PDF
 * only if the viewer plugin decides to, they cannot be scaled to a thumbnail
 * reliably, and they pull the whole file down to draw one page.
 *
 * So the cover is rendered once, here, from the PDF itself — no thumbnail to
 * draw by hand, and none to keep in sync: delete a cover and this regenerates
 * it, replace a PDF and the cover follows.
 *
 * ---------------------------------------------------------------------------
 * WHAT IT WILL NOT DO
 * ---------------------------------------------------------------------------
 * It never writes into `src/projects` and never touches a PDF. Covers live in
 * `src/assets/pdf-covers/`, which is outside the media glob, so a cover can
 * never appear in a gallery as a picture of its own. Existing covers are left
 * alone; there is no delete, no rename, no overwrite.
 *
 * Usage:  node scripts/pdf-covers.mjs [slug …]      (default: tanuki)
 *         node scripts/pdf-covers.mjs --all
 */

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

const PROJECTS_ROOT = path.join(process.cwd(), 'src', 'projects');
const COVERS_ROOT = path.join(process.cwd(), 'src', 'assets', 'pdf-covers');

/** Longest edge of a cover. Big enough for a retina card, small enough to ship. */
const MAX_EDGE = 1400;

const args = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const ALL = process.argv.includes('--all');
const SLUGS = ALL ? null : args.length > 0 ? args : ['tanuki'];

/**
 * Two renderers, because one is not enough.
 *
 * `sips` handles most files and takes a size directly. It refuses some — one of
 * Angela's linearised PDF 1.6 files came back "not a valid file" — and for those
 * Quick Look renders the same page happily. Trying both is the difference
 * between a complete set of covers and a gap nobody notices until the page is
 * live.
 */
async function renderCover(pdf, target) {
  try {
    await run('sips', [
      '-s',
      'format',
      'png',
      '-Z',
      String(MAX_EDGE),
      pdf,
      '--out',
      target,
    ]);
    if (existsSync(target) && (await stat(target)).size > 0) return 'sips';
  } catch {
    // Falls through to Quick Look.
  }
  if (existsSync(target)) await rm(target, { force: true });

  const scratch = path.join(path.dirname(target), '.ql');
  await mkdir(scratch, { recursive: true });
  try {
    await run('qlmanage', ['-t', '-s', String(MAX_EDGE), '-o', scratch, pdf]);
    const produced = (await readdir(scratch)).find((n) => n.endsWith('.png'));
    if (produced === undefined) return null;
    await rename(path.join(scratch, produced), target);
    return 'qlmanage';
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

const slugs = (await readdir(PROJECTS_ROOT, { withFileTypes: true }))
  .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
  .map((e) => e.name)
  .filter((name) => SLUGS === null || SLUGS.includes(name))
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

let made = 0;
let kept = 0;
const failed = [];

for (const slug of slugs) {
  const projectDir = path.join(PROJECTS_ROOT, slug);
  const sections = (await readdir(projectDir, { withFileTypes: true }))
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name);

  /**
   * Sections, plus the folders inside them.
   *
   * Project 02's «Тануки» keeps its material in subfolders, and its
   * presentations live one level deeper than everywhere else. The cover tree
   * mirrors whatever shape the media tree has, so both depths are walked and
   * the relative path is what decides where a cover lands.
   */
  const branches = [];
  for (const section of sections) {
    branches.push(section);
    const inner = (
      await readdir(path.join(projectDir, section), { withFileTypes: true })
    ).filter((e) => e.isDirectory() && !e.name.startsWith('.'));
    for (const sub of inner) branches.push(path.join(section, sub.name));
  }

  for (const section of branches) {
    const from = path.join(projectDir, section);
    const pdfs = (await readdir(from)).filter(
      (n) => !n.startsWith('.') && path.extname(n).toLowerCase() === '.pdf',
    );
    if (pdfs.length === 0) continue;

    const to = path.join(COVERS_ROOT, slug, section);
    await mkdir(to, { recursive: true });

    for (const pdf of pdfs) {
      const target = path.join(to, `${pdf}.png`);
      if (existsSync(target)) {
        kept += 1;
        continue;
      }
      const how = await renderCover(path.join(from, pdf), target);
      if (how === null) {
        failed.push(`${slug}/${section}/${pdf}`);
        continue;
      }
      made += 1;
      console.log(`  + ${slug}/${section}/${pdf}.png  (${how})`);
    }
  }
}

console.log(`\nобложек создано: ${String(made)}, уже было: ${String(kept)}`);
if (failed.length > 0) {
  console.log(`не удалось: ${String(failed.length)}`);
  for (const f of failed) console.log(`  ✗ ${f}`);
}
