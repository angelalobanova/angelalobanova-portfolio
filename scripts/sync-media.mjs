#!/usr/bin/env node
/**
 * Brings Angela's project folders into the site, converting anything the web
 * cannot display.
 *
 * ---------------------------------------------------------------------------
 * WHY A SYNC STEP EXISTS AT ALL
 * ---------------------------------------------------------------------------
 * The goal is that dropping a file into a folder puts it on the site. That
 * works for a `.jpg`. It cannot work for what is actually in these folders:
 *
 *   HEIC   — five of the nine photographs. No browser renders HEIC. Not a
 *            quality question; the <img> is simply blank.
 *   HEVC   — two of the three videos, including one in a `.MOV` container.
 *            Safari plays it, Chrome and Firefox do not.
 *   40 MB  — one clip, for 24 seconds of silent footage.
 *
 * So a conversion has to happen somewhere. Doing it here, once, is better than
 * at request time or not at all. Everything else — ordering, naming, which tab
 * a file lands in — still comes from the folder, with no filenames in code.
 *
 * Usage:  npm run media
 *
 *   --force            re-encode everything, ignoring timestamps
 *   --dry-run          print the plan and change nothing at all
 *   --prune            delete site copies that are no longer in the source
 *   --confirm-prune    required alongside --prune, and still prompts
 *
 * ---------------------------------------------------------------------------
 * WHY DELETION IS LOCKED BEHIND TWO FLAGS AND A PROMPT
 * ---------------------------------------------------------------------------
 * On 2026-08-14 this script deleted every project's media. `slugifyFile` strips
 * non-ASCII, so the all-Cyrillic folder `ТАНУКИ` slugified to `''`; the prune
 * path `path.join(TARGET_ROOT, '')` collapsed to `TARGET_ROOT` itself, and the
 * loop below it removed the lot. 221 files, restored by hand from the source
 * folder over the following hours.
 *
 * The lesson is not "be careful with slugs". It is that a sync which deletes by
 * default gives a single bad string the power to erase everything. So: an empty
 * slug is now fatal *before* any work starts, every removal goes through
 * `safeRemove`, which refuses to touch `TARGET_ROOT` or any project folder, and
 * deleting at all takes two explicit flags plus a typed `y`.
 *
 * Source: ~/Documents/Portfolio/Projects/<NN>_<Name>/{01_Portfolio,…}
 * Target: src/projects/<slug>/{01_Portfolio,…}
 *
 * `<NN>_<Name>` maps to `<name>` lowercased — `01_Yokimi` → `yokimi` — which
 * must match the project's `slug` in `src/data/projects.ts`.
 */

import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, rm, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { promisify } from 'node:util';

const run = promisify(execFile);

const SOURCE_ROOT = path.join(homedir(), 'Documents', 'Portfolio', 'Projects');

/**
 * Folder names that do not slugify to the project's `slug` in `data/projects.ts`.
 *
 * `03_PhuketFW` would become `phuketfw`, and the project is `phuket-fashion-week`.
 * Listed here rather than renaming Angela's folder, and rather than guessing.
 */
const SLUG_ALIASES = {
  phuketfw: 'phuket-fashion-week',
  // СМФ — the studio's own abbreviation.
  cmf: 'soyuzmultfilm',
  claude: 'claude-code',
  costa: 'costa-coffee',
  jin: 'chameleon-gin',
  oxide: 'neoxid',
  chicoroco: 'chico-roco',
  // 13_FB — Fluffy Bites.
  fb: 'fluffy-bites',
  // `14_carazo` on disk; the brand is Carazzo, and the project record already
  // uses that spelling. Aliased rather than renaming Angela's folder.
  carazo: 'carazzo',
  // `017_monstr` on disk; the project record is «Монстро Движ» / Monstro Mix.
  monstr: 'monstro-mix',
  // `018_presentation` on disk. The record predates the rename to
  // «Презентация» and its slug is load-bearing for the route, so it stays.
  presentation: 'vmlyr-commerce',
  // Keyed on the full folder name: `04_Reels` is a different, empty folder that
  // would otherwise resolve to the same `reels` slug and fight over the target.
  '08_Reels': 'coming-soon-packaging-design',
  // The folder is just `015` — no name to slugify at all.
  '015': 'abrau-mix',
};

/**
 * Section name given to files sitting loose in a project folder.
 *
 * Not every project arrives sorted into `NN_` subfolders — one may just be a
 * single film dropped in. Rather than making that an error, or moving the
 * author's files around, the loose ones become a section of their own.
 */
const LOOSE_SECTION = '01_main';

/**
 * `<slug>/<folder>` pairs that are not carried to the site.
 *
 * The author's own folder is never touched — this only stops the copy being
 * made, and the prune below removes any copy already there. Deleting from
 * `src/projects` alone would not hold: the next sync would put it straight
 * back.
 */
const SECTION_IGNORE = new Set([
  'chameleon-gin/photo',
  // A loose ChatGPT export at the root of `010_jin/` was picked up as a
  // section of its own and added an unasked-for tab. Angela's file is left
  // where it is; it just is not carried to the site.
  'chameleon-gin/01_main',
  // A loose `Box_Mockup_FRONT.png` at the root of `017_monstr/` would be picked
  // up as a section of its own and add an unasked-for tab. Angela's file stays
  // where it is; it just is not carried to the site.
  'monstro-mix/01_main',
  // Project 019: only «поезд» is on the site for now. `дизайн` and `стойки`
  // are Angela's, still being decided, and three loose files at the project
  // root were being picked up as a section of their own. Her folders are
  // untouched; these simply are not carried across, and the prune below
  // removes the copies an earlier sync had already made.
  'coca-cola/стойки',
  'coca-cola/01_main',
]);

/**
 * Individual source files that are not carried to the site.
 *
 * Same contract as {@link SECTION_IGNORE} and for the same reason: the
 * author's folder is never modified, so a stray file has to be filtered on the
 * way in rather than deleted at the far end — otherwise the next sync puts it
 * straight back.
 *
 * Keyed `<slug>/<section>/<original filename>`, before slugification, so the
 * entry reads the same as what is actually on disk.
 */
const PROJECT_IGNORE = new Set([
  // Gallery cover art, not a project. The covers are copied by hand into
  // `public/projects/` because they are page furniture rather than project
  // media, and syncing this folder would create an empty phantom project.
  'main_images',
]);

const FILE_IGNORE = new Set([
  // A macOS screenshot saved into `016_parvarda/obzor/` on 2026-08-12. It sorts
  // ahead of `main_01` and would take the first slot of the 2 + 2 + 1 layout.
  // Angela's file stays where it is; it just is not part of the project.
  'parvarda/obzor/Снимок экрана 2026-08-12 в 12.37.47.png',
  // The «Персонель» gift certificate. It is the same picture as the project's
  // cover (`main_images/0021.png`), so in the strip it was the cover shown
  // twice. Angela's file stays in her folder; it is simply not carried to the
  // site, and the cover is unaffected.
  'raznoye/01_main/ChatGPT Image 7 авг. 2026 г., 22_29_45.png',
  // Three more Angela pulled from the strip on 2026-08-12: the EXPEL A3
  // poster, the «Сибирская коллекция» / selective key visual and the Baileys
  // Treat Bar show-box. Her files stay in the folder.
  'raznoye/01_main/EXPEL_A3_02_preview.JPG',
  'raznoye/01_main/Имидж_Авоська_111х184mm_des_1_preview.jpg',
  'raznoye/01_main/ChatGPT Image 7 авг. 2026 г., 18_18_13.png',
]);
const TARGET_ROOT = path.join(process.cwd(), 'src', 'projects');
/**
 * Section folders are discovered, not listed.
 *
 * Project 001 uses `01_Portfolio / 02_Drawings / 03_Photos / 04_Video`, project
 * 003 uses `01_avatar / 02_video …`, and project 009 uses plain `toys /
 * materials / photos / videos` with no numbering at all. Requiring a prefix
 * would mean renaming the author's folders to suit the code, which is backwards.
 *
 * Any directory counts, except ones starting with `_` or `.` — that is the
 * escape hatch for `_excluded/`, working files, and anything else that should
 * stay off the site.
 */
const isSection = (name) => !name.startsWith('_') && !name.startsWith('.');

/**
 * Normalises a name before it is matched against the ignore lists.
 *
 * macOS stores filenames decomposed (NFD), so `дизайн` on disk is `и` + a
 * combining breve, while the same word typed into this file is composed (NFC).
 * The two are the same word and different strings — which is why an ignore
 * entry for a folder with `й` or `ё` in it silently did nothing.
 */
const key = (...parts) => parts.join('/').normalize('NFC');
const FORCE = process.argv.includes('--force');

/**
 * Deletion is opt-in, twice over, and never silent.
 *
 * `--dry-run` is the read-only mode: it plans everything and writes nothing.
 * `--prune` alone is rejected — it must be paired with `--confirm-prune`, and
 * even then the plan is printed and a `y` typed before a single file goes.
 * Without them a sync only ever adds, and reports what it left alone.
 */
const DRY_RUN = process.argv.includes('--dry-run');
const PRUNE = process.argv.includes('--prune');
const CONFIRM_PRUNE = process.argv.includes('--confirm-prune');

/** Longest edge for a still. Beyond this is bandwidth nobody sees. */
const MAX_IMAGE_EDGE = 2400;
/** Longest edge for a clip. These play in gallery tiles, not full screen. */
const MAX_VIDEO_EDGE = 1280;

const IMAGE_IN = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif']);
const VIDEO_IN = new Set(['.mp4', '.mov', '.m4v', '.webm', '.avi']);
/** Carried as-is — a PDF is shown in the browser's own viewer, not converted. */
const DOC_IN = new Set(['.pdf']);

/** Lowercase, spaces and punctuation out — these become URLs. */
function slugifyFile(name) {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Makes slugified names unique within a folder.
 *
 * ⚠️ This exists because of a real data loss. Six of project 009's photos were
 * named `new 猫耳橙色 0415.png`, `new 猫耳粉色 0415.png` and so on — the colour
 * word is the only thing distinguishing them, and it is Chinese. `slugifyFile`
 * strips non-ASCII, so all six became `new-0415.png` and **silently overwrote
 * each other**: five pictures vanished with no error anywhere.
 *
 * Any name that is not unique after slugification gets a short hash of its
 * original filename. The hash is of the source name, so it is stable across
 * runs — re-syncing does not churn URLs — and every colliding file is suffixed,
 * not just the later ones, so the result does not depend on iteration order.
 */
function uniqueNames(entries) {
  const counts = new Map();
  for (const name of entries) {
    const slug = slugifyFile(name);
    counts.set(slug, (counts.get(slug) ?? 0) + 1);
  }

  const mapping = new Map();
  for (const name of entries) {
    const slug = slugifyFile(name);
    /**
     * A name with nothing ASCII in it slugifies to bare `.jpg` — which is a
     * dotfile, and dotfiles are skipped everywhere downstream. `паллета.jpg`
     * disappeared from the site exactly this way. Give it the hash instead.
     */
    const base = slug.slice(
      0,
      slug.lastIndexOf('.') === -1 ? undefined : slug.lastIndexOf('.'),
    );
    if (base === '') {
      const hash = createHash('sha1').update(name).digest('hex').slice(0, 6);
      mapping.set(name, `file-${hash}${slug}`);
      continue;
    }
    if ((counts.get(slug) ?? 0) < 2) {
      mapping.set(name, slug);
      continue;
    }
    const hash = createHash('sha1').update(name).digest('hex').slice(0, 6);
    const dot = slug.lastIndexOf('.');
    mapping.set(
      name,
      dot === -1 ? `${slug}-${hash}` : `${slug.slice(0, dot)}-${hash}${slug.slice(dot)}`,
    );
  }
  return mapping;
}

/** Longest edge of an image, or `null` if it cannot be read. */
async function imageEdge(file) {
  try {
    const { stdout } = await run('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file]);
    const [w, h] = [...stdout.matchAll(/pixel(?:Width|Height):\s*(\d+)/g)].map((m) =>
      Number(m[1]),
    );
    return w && h ? Math.max(w, h) : null;
  } catch {
    return null;
  }
}

async function convertImage(source, target, extension) {
  // HEIC has no place on the web; everything else keeps its own format so a
  // flat PNG dieline is not thrown through a JPEG quantiser.
  const toJpeg = extension === '.heic' || extension === '.heif';
  const output = toJpeg ? target.replace(/\.[^.]+$/, '.jpg') : target;

  /**
   * A file that needs neither a resize nor a format change is copied verbatim.
   *
   * Re-encoding it would be pure loss: `sips` decodes and rewrites, which for
   * an already-optimised PNG *grew* one screenshot from 48 KB to 320 KB, and
   * for a JPEG would quietly requantise it. Copying preserves the author's
   * exact bytes, which is what "do not compress" has to mean.
   */
  if (!toJpeg) {
    const edge = await imageEdge(source);
    if (edge !== null && edge <= MAX_IMAGE_EDGE) {
      await copyFile(source, output);
      return output;
    }
  }

  const args = ['-s', 'formatOptions', '82'];
  if (toJpeg) args.push('-s', 'format', 'jpeg');
  args.push('-Z', String(MAX_IMAGE_EDGE), source, '--out', output);

  await run('sips', args);
  return output;
}

async function convertVideo(source, target) {
  const output = target.replace(/\.[^.]+$/, '.mp4');

  /**
   * A clip that is already H.264 within the size cap is remuxed, not re-encoded.
   *
   * Re-encoding an acceptable file is a generation of quality thrown away for
   * nothing. `-c copy` keeps both streams bit-for-bit and only rewrites the
   * container, which is still worth doing for `+faststart` — the moov atom
   * moves to the front so playback can begin on the first bytes.
   */
  try {
    const { stdout } = await run('ffprobe', [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=codec_name,width,height',
      '-of',
      'csv=p=0:nk=1',
      source,
    ]);
    const [codec, width, height] = stdout.trim().split(',');
    if (
      codec === 'h264' &&
      Math.max(Number(width), Number(height)) <= MAX_VIDEO_EDGE &&
      Number(width) % 2 === 0 &&
      Number(height) % 2 === 0
    ) {
      await run('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        '-i',
        source,
        '-c',
        'copy',
        '-movflags',
        '+faststart',
        output,
      ]);
      return output;
    }
  } catch {
    // Unreadable metadata just means the full encode runs below.
  }

  await run('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-i',
    source,
    // H.264 baseline-friendly, yuv420p: the combination every browser decodes.
    '-c:v',
    'libx264',
    '-profile:v',
    'high',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '24',
    '-preset',
    'medium',
    /**
     * Only ever shrink, and always land on even dimensions.
     *
     * `force_original_aspect_ratio=decrease` used to be here and was wrong: it
     * recomputes *both* axes to fit the box, which overrode the `-2` rounding
     * and produced odd widths — a 3904x1728 source came out 1279x566 and
     * libx264 refused it outright, taking the whole sync down with it. `-2` on
     * the height already preserves the aspect ratio exactly and guarantees an
     * even number, which is what yuv420p requires; the width is capped by the
     * `min()` and is even by construction.
     */
    '-vf',
    `scale='min(${MAX_VIDEO_EDGE},iw)':-2`,
    /**
     * Audio is kept.
     *
     * It used to be stripped, on the reasoning that a muted gallery with no
     * controls can never play it. That stopped being true the moment a project
     * needed a real player: a track discarded here cannot be recovered without
     * re-encoding from the original, so the decision belongs to the component,
     * not to the transcode. Clips with no audio stream are unaffected — the
     * encoder simply has nothing to map.
     */
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    output,
  ]);
  return output;
}

const TARGET_ROOT_RESOLVED = path.resolve(TARGET_ROOT);

/**
 * A slug that is not exactly one path segment is fatal, and fatal early.
 *
 * This is the guard the 2026-08-14 loss needed. `slugifyFile` keeps only
 * `[a-z0-9._-]`, so any all-Cyrillic, all-Chinese or all-emoji folder name
 * reduces to `''` — and `path.join(root, '', section)` silently drops the empty
 * segment, aiming every write and every delete one level too high. `.` and
 * `..` do the same thing more directly.
 *
 * Throwing beats skipping: a folder that cannot be addressed is a folder whose
 * media will never reach the site, and that should be loud, not quiet.
 */
function assertSlug(projectDir, slug) {
  const bad =
    typeof slug !== 'string' ||
    slug === '' ||
    slug === '.' ||
    slug === '..' ||
    slug.includes('/') ||
    slug.includes('\\') ||
    path.isAbsolute(slug);
  if (bad) {
    throw new Error(
      `папка «${projectDir}» даёт недопустимый slug ${JSON.stringify(slug)} — ` +
        `имя целиком из не-ASCII символов сводится к пустой строке. ` +
        `Добавьте её в SLUG_ALIASES.`,
    );
  }
  return slug;
}

/**
 * Refuses any path that is not strictly inside `TARGET_ROOT`.
 *
 * `minDepth` counts segments below the root: 1 is a project folder, 2 a section
 * inside it. Deletion asks for 2, which is what makes erasing a whole project —
 * let alone the root — unreachable rather than merely unlikely.
 */
function assertInsideTarget(candidate, { minDepth = 1 } = {}) {
  const resolved = path.resolve(candidate);
  if (resolved === TARGET_ROOT_RESOLVED) {
    throw new Error(`ОСТАНОВКА: путь совпадает с TARGET_ROOT — ${resolved}`);
  }
  if (!resolved.startsWith(TARGET_ROOT_RESOLVED + path.sep)) {
    throw new Error(`ОСТАНОВКА: путь вне TARGET_ROOT — ${resolved}`);
  }
  const depth = path.relative(TARGET_ROOT_RESOLVED, resolved).split(path.sep).length;
  if (depth < minDepth) {
    throw new Error(
      `ОСТАНОВКА: путь на уровне ${String(depth)}, требуется не выше ${String(minDepth)} — ${resolved}`,
    );
  }
  return resolved;
}

/**
 * The only place in this file that deletes anything.
 *
 * Every call is re-checked here rather than trusted from the caller, so a
 * future edit that builds a path wrongly still cannot reach the root: the
 * guard is at the syscall, not at the plan.
 */
async function safeRemove(victim, { recursive = false } = {}) {
  const resolved = assertInsideTarget(victim, { minDepth: 2 });
  if (DRY_RUN) {
    console.log(`  [dry-run] удалил бы ${path.relative(TARGET_ROOT_RESOLVED, resolved)}`);
    return;
  }
  await rm(resolved, { recursive, force: true });
}

/** Bytes on disk, walking into directories. Used to size a deletion plan. */
async function pathSize(target) {
  const info = await stat(target);
  if (!info.isDirectory()) return info.size;
  let total = 0;
  for (const entry of await readdir(target, { withFileTypes: true })) {
    total += await pathSize(path.join(target, entry.name));
  }
  return total;
}

const formatSize = (bytes) =>
  bytes >= 1024 * 1024 * 1024
    ? `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
    : `${(bytes / 1024 / 1024).toFixed(2)} MB`;

/**
 * Asks, and treats everything except a typed `y` as no.
 *
 * A non-interactive stdin — CI, a pipe, an editor's task runner — answers no.
 * Deletion that cannot be confirmed does not happen.
 */
async function confirm(question) {
  if (!process.stdin.isTTY) {
    console.error('Нет интерактивного терминала — подтвердить удаление невозможно.');
    return false;
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(question);
  rl.close();
  return answer.trim() === 'y' || answer.trim() === 'Y';
}

/**
 * Works out everything a project needs — and touches nothing.
 *
 * Split from {@link applyPlan} so the run can be summarised, and every slug
 * validated, before the first byte is written. That ordering is the point: one
 * unaddressable folder now stops the run while the site is still intact.
 */
async function collectPlan(projectDir) {
  const raw = slugifyFile(projectDir.replace(/^\d+[_-]/, ''));
  // The full directory name is checked first, so two folders whose *numbers*
  // differ but whose names do not — `04_Reels` and `08_Reels` — can be sent to
  // different projects. Falling back to the number-stripped slug keeps every
  // existing alias working.
  const slug = assertSlug(
    projectDir,
    SLUG_ALIASES[projectDir] ?? SLUG_ALIASES[raw] ?? raw,
  );
  const work = [];
  const removals = [];

  const sections = (
    await readdir(path.join(SOURCE_ROOT, projectDir), { withFileTypes: true })
  )
    .filter((e) => e.isDirectory() && isSection(e.name))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

  // Loose files count as a section, so a project that is just one film works.
  const projectRoot = path.join(SOURCE_ROOT, projectDir);
  const hasLooseFiles = (await readdir(projectRoot, { withFileTypes: true })).some(
    (e) =>
      e.isFile() &&
      !e.name.startsWith('.') &&
      (IMAGE_IN.has(path.extname(e.name).toLowerCase()) ||
        VIDEO_IN.has(path.extname(e.name).toLowerCase())),
  );
  if (hasLooseFiles) sections.unshift(LOOSE_SECTION);

  for (const section of sections) {
    if (SECTION_IGNORE.has(key(slug, section))) continue;
    const isLoose = section === LOOSE_SECTION;
    const from = isLoose ? projectRoot : path.join(SOURCE_ROOT, projectDir, section);
    const to = path.join(TARGET_ROOT, slug, section);
    if (!existsSync(from)) continue;

    assertInsideTarget(to, { minDepth: 2 });

    const entries = (await readdir(from, { withFileTypes: true }))
      .filter(
        (e) =>
          e.isFile() &&
          !e.name.startsWith('.') &&
          !FILE_IGNORE.has(key(slug, section, e.name)),
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));

    const names = uniqueNames(entries.map((e) => e.name));

    const items = [];
    for (const entry of entries) {
      const extension = path.extname(entry.name).toLowerCase();
      const isImage = IMAGE_IN.has(extension);
      const isVideo = VIDEO_IN.has(extension);
      const isDoc = DOC_IN.has(extension);
      if (!isImage && !isVideo && !isDoc) continue;

      const source = path.join(from, entry.name);
      const target = path.join(to, names.get(entry.name) ?? slugifyFile(entry.name));
      const expected = isDoc
        ? target
        : isVideo
          ? target.replace(/\.[^.]+$/, '.mp4')
          : extension === '.heic' || extension === '.heif'
            ? target.replace(/\.[^.]+$/, '.jpg')
            : target;

      // Re-encode only when the source is newer — a 40 MB clip takes real time.
      let needsWrite = true;
      if (!FORCE && existsSync(expected)) {
        const [a, b] = await Promise.all([stat(source), stat(expected)]);
        if (b.mtimeMs >= a.mtimeMs) needsWrite = false;
      }

      items.push({
        section,
        name: entry.name,
        source,
        target,
        expected,
        extension,
        isVideo,
        isDoc,
        needsWrite,
      });
    }

    work.push({ section, to, items });

    // Anything no longer in the source folder must leave the site too —
    // "remove a file and the page updates" has to mean removal as well.
    const wanted = new Set(
      entries
        .map((e) => {
          const ext = path.extname(e.name).toLowerCase();
          const base = names.get(e.name) ?? slugifyFile(e.name);
          if (DOC_IN.has(ext)) return base;
          if (VIDEO_IN.has(ext)) return base.replace(/\.[^.]+$/, '.mp4');
          if (ext === '.heic' || ext === '.heif') return base.replace(/\.[^.]+$/, '.jpg');
          return IMAGE_IN.has(ext) ? base : null;
        })
        .filter((n) => n !== null),
    );
    if (existsSync(to)) {
      for (const existing of await readdir(to)) {
        if (existing.startsWith('.') || wanted.has(existing)) continue;
        const victim = path.join(to, existing);
        removals.push({
          project: slug,
          section,
          label: `${slug}/${section}/${existing}`,
          path: assertInsideTarget(victim, { minDepth: 2 }),
          recursive: false,
          size: await pathSize(victim),
        });
      }
    }
  }

  /**
   * A section removed from the source must leave the site too.
   *
   * Per-file cleanup only runs for folders that still exist, so deleting a
   * whole section — `03_reels`, say — used to leave its copies behind in the
   * repo, where the glob kept finding them and the tab kept rendering.
   */
  const target = assertInsideTarget(path.join(TARGET_ROOT, slug), { minDepth: 1 });
  if (existsSync(target)) {
    const keep = new Set(sections.filter((name) => !SECTION_IGNORE.has(key(slug, name))));
    for (const existing of await readdir(target)) {
      if (existing.startsWith('.') || keep.has(existing)) continue;
      const victim = path.join(target, existing);
      removals.push({
        project: slug,
        section: existing,
        label: `${slug}/${existing}/  (секция целиком)`,
        path: assertInsideTarget(victim, { minDepth: 2 }),
        recursive: true,
        size: await pathSize(victim),
      });
    }
  }

  return { projectDir, slug, target, work, removals };
}

/**
 * Carries out a plan from {@link collectPlan}. Writes only — never deletes.
 */
async function applyPlan(plan) {
  let copied = 0;
  let skipped = 0;
  let failed = 0;

  for (const { section, to, items } of plan.work) {
    await mkdir(to, { recursive: true });

    for (const item of items) {
      if (!item.needsWrite) {
        skipped += 1;
        continue;
      }

      let written;
      try {
        if (item.isDoc) {
          await copyFile(item.source, item.target);
          written = item.target;
        } else {
          written = item.isVideo
            ? await convertVideo(item.source, item.target)
            : await convertImage(item.source, item.target, item.extension);
        }
      } catch (error) {
        // Report and carry on: one unencodable file must not cost every
        // project behind it in the queue.
        console.error(
          `  ${section}/${item.name}  FAILED — ${String(error)}`.slice(0, 300),
        );
        failed += 1;
        continue;
      }
      copied += 1;
      const size = (await stat(written)).size;
      console.log(
        `  ${section}/${path.basename(written)}  ${(size / 1024 / 1024).toFixed(2)} MB`,
      );
    }
  }

  return { copied, skipped, failed };
}

/** The plan, in full, before anything is removed. */
function printRemovalPlan(removals) {
  const bytes = removals.reduce((sum, r) => sum + r.size, 0);
  const sections = new Set(removals.map((r) => `${r.project}/${r.section}`));
  const projects = new Set(removals.map((r) => r.project));

  console.log('\n──────────────────────────────────────────────────────────────');
  console.log(`ПЛАН УДАЛЕНИЯ — ${String(removals.length)} записей, ${formatSize(bytes)}`);
  console.log('──────────────────────────────────────────────────────────────');
  for (const r of removals) {
    console.log(`  − ${r.label}  ${formatSize(r.size)}`);
  }
  console.log(
    `\n  проектов затронуто: ${String(projects.size)} → ${[...projects].join(', ')}`,
  );
  console.log(
    `  секций затронуто:   ${String(sections.size)} → ${[...sections].join(', ')}`,
  );
  console.log(`  итоговый размер:    ${formatSize(bytes)}`);
}

async function main() {
  // `--prune` on its own is a typo away from `--force`. It is rejected outright
  // rather than interpreted.
  if (PRUNE && !CONFIRM_PRUNE) {
    console.error('Для удаления требуется --prune --confirm-prune');
    process.exit(1);
  }

  if (!existsSync(SOURCE_ROOT)) {
    console.error(`No project folder at ${SOURCE_ROOT}`);
    process.exit(1);
  }

  const projects = (await readdir(SOURCE_ROOT, { withFileTypes: true }))
    .filter(
      (e) => e.isDirectory() && !e.name.startsWith('.') && !PROJECT_IGNORE.has(e.name),
    )
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

  /**
   * Everything is planned before anything is done.
   *
   * One unaddressable folder stops the whole run here, with the site still
   * exactly as it was — which is the difference between a loud failure and
   * 2026-08-14.
   */
  const plans = [];
  const slugErrors = [];
  for (const projectDir of projects) {
    try {
      plans.push(await collectPlan(projectDir));
    } catch (error) {
      slugErrors.push(String(error instanceof Error ? error.message : error));
    }
  }

  if (slugErrors.length > 0) {
    console.error('\nОСТАНОВКА ДО ЛЮБЫХ ОПЕРАЦИЙ ЗАПИСИ И УДАЛЕНИЯ:');
    for (const message of slugErrors) console.error(`  ✗ ${message}`);
    console.error('\nНичего не записано, ничего не удалено.');
    process.exit(1);
  }

  const removals = plans.flatMap((p) => p.removals);
  const toAdd = plans.reduce(
    (n, p) =>
      n + p.work.reduce((m, s) => m + s.items.filter((i) => i.needsWrite).length, 0),
    0,
  );
  const mode = DRY_RUN ? 'dry-run' : PRUNE ? 'prune' : 'normal';

  console.log('══════════════════════════════════════════════════════════════');
  console.log(`SOURCE        : ${SOURCE_ROOT}`);
  console.log(`TARGET        : ${TARGET_ROOT_RESOLVED}`);
  console.log(`Проектов      : ${String(plans.length)}`);
  for (const p of plans) console.log(`                ${p.projectDir}  →  ${p.slug}`);
  console.log(`Режим         : ${mode}${FORCE ? ' + force' : ''}`);
  console.log(`К добавлению  : ${String(toAdd)}`);
  console.log(
    `К удалению    : ${String(removals.length)}` +
      (mode === 'prune' ? '' : '  (удаление выключено — нужны --prune --confirm-prune)'),
  );
  console.log('══════════════════════════════════════════════════════════════');

  if (DRY_RUN) {
    for (const plan of plans) {
      const pending = plan.work.flatMap((s) => s.items.filter((i) => i.needsWrite));
      if (pending.length === 0) continue;
      console.log(`\n${plan.projectDir}  →  ${plan.slug}`);
      for (const item of pending) {
        console.log(`  + ${item.section}/${path.basename(item.expected)}`);
      }
    }
    if (removals.length > 0) printRemovalPlan(removals);
    console.log('\n--dry-run: ничего не записано и ничего не удалено.');
    return;
  }

  for (const plan of plans) {
    console.log(`\n${plan.projectDir}`);
    const { copied, skipped, failed } = await applyPlan(plan);
    console.log(
      `  → src/projects/${plan.slug}  (${String(copied)} written, ${String(skipped)} unchanged` +
        (failed > 0 ? `, ${String(failed)} FAILED)` : ')'),
    );
  }

  if (removals.length > 0) {
    if (!PRUNE) {
      console.log(
        `\n${String(removals.length)} лишних записей оставлено на месте ` +
          `(--prune --confirm-prune, чтобы удалить):`,
      );
      for (const r of removals) console.log(`    − ${r.label}`);
    } else {
      printRemovalPlan(removals);
      const approved = await confirm('\nПродолжить удаление? [y/N] ');
      if (!approved) {
        console.log('Отменено. Ничего не удалено.');
      } else {
        for (const r of removals) {
          await safeRemove(r.path, { recursive: r.recursive });
          console.log(`  − ${r.label}  удалено`);
        }
        console.log(`\nУдалено записей: ${String(removals.length)}`);
      }
    }
  }

  console.log('\nDone.');
}

await main();
