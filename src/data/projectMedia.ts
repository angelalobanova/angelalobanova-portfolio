/**
 * Project media, discovered from the filesystem.
 *
 * ---------------------------------------------------------------------------
 * HOW THIS STAYS FILENAME-FREE
 * ---------------------------------------------------------------------------
 * `import.meta.glob` is resolved by Vite at build time: it expands the pattern
 * against what is actually on disk and inlines the result. So the file list is
 * never written down anywhere — adding a picture to a folder adds it to the
 * page, and removing one removes it, with no code change. The dev server
 * re-globs on change, so it is immediate there too.
 *
 * ---------------------------------------------------------------------------
 * WHY THE FILES LIVE UNDER `src/`, NOT `public/`
 * ---------------------------------------------------------------------------
 * This is the whole reason for the location. `public/` is copied verbatim and
 * is invisible to the bundler — there is no way to ask it what it contains, so
 * a `public/` gallery *must* be listed by hand, which is the thing being
 * avoided. Under `src/` the files are also hashed and cache-busted, and the
 * build fails loudly on a broken path instead of shipping a 404.
 *
 * Layout, per project:
 *
 *   src/projects/<slug>/01_Portfolio/   first image is the hero
 *   src/projects/<slug>/02_Drawings/
 *   src/projects/<slug>/03_Photos/
 *   src/projects/<slug>/04_Video/
 *
 * `<slug>` must match the project's `slug` in `data/projects.ts`; that is the
 * only convention tying the two together.
 */

/** A discovered file. Dimensions are unknown — the bundler reports URLs only. */
export interface MediaItem {
  /** Hashed, build-time URL. */
  readonly src: string;
  /** Filename without extension. Used for stable keys and alt text. */
  readonly name: string;
  readonly kind: 'image' | 'video' | 'document';
  /**
   * For a `document`: a picture of its first page, if one has been rendered.
   *
   * Produced by `scripts/pdf-covers.mjs` into `src/assets/pdf-covers/`, which
   * sits outside the media glob so a cover can never turn up in a gallery as a
   * picture in its own right. Absent when no cover exists — the gallery then
   * falls back to embedding the PDF, so nothing breaks for a file that has not
   * been rendered.
   */
  readonly poster?: string;
}

/**
 * A discovered section: one `NN_Name` folder, and what is in it.
 *
 * Sections are **not** a fixed list. Project 001 uses
 * `01_Portfolio / 02_Drawings / 03_Photos / 04_Video`; project 003 uses
 * `01_avatar / 02_video / 03_reels / 04_photo`. Naming the four in code would
 * mean every differently-shaped project needed a code change, which is the
 * thing this whole arrangement exists to avoid.
 */
export interface MediaSection {
  /** The folder name with its numeric prefix stripped, lowercased. */
  readonly key: string;
  /** The folder name as written on disk, prefix included. Fixes tab order. */
  readonly folder: string;
  readonly items: readonly MediaItem[];
  /**
   * Sub-blocks, for the one section that has folders inside it.
   *
   * Absent for every ordinary section, which is the point — see
   * {@link NESTED_SECTIONS}. When present, `items` is still the whole section
   * flattened in group order, so anything that just wants the files (the
   * lightbox, counts) needs no special case.
   */
  readonly groups?: readonly MediaGroup[];
}

/** One folder inside a nested section. */
export interface MediaGroup {
  /** Folder name, lowercased and NFC — the key a label is looked up by. */
  readonly key: string;
  /** Folder name as written on disk. */
  readonly folder: string;
  readonly items: readonly MediaItem[];
}

/**
 * Any directory is a section, except ones starting with `_` or `.`.
 *
 * Numbering is optional: project 001 uses `01_Portfolio`, project 009 a plain
 * `toys`. Requiring a prefix would mean renaming the author's folders to suit
 * the code. The `_` rule is the escape hatch for `_excluded/`.
 */
const isSection = (folder: string) => !folder.startsWith('_') && !folder.startsWith('.');
/** Strips the optional ordering prefix to get a section's key. */
/**
 * The key a section is registered and looked up under.
 *
 * Normalised to NFC, and this is load-bearing. macOS stores filenames
 * decomposed: `дизайн` on disk is `и` followed by a combining breve, while the
 * same word typed into `showcase.ts` is the single precomposed `й`. The two
 * are the same word and different strings, so without this a preset for any
 * folder containing `й` or `ё` silently never matched — the section fell back
 * to the default layout and there was nothing in the output to say why.
 */
const sectionKey = (folder: string) =>
  folder
    .replace(/^\d+[_-]/, '')
    .toLowerCase()
    .normalize('NFC');

const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov', 'm4v']);
const DOC_EXTENSIONS = new Set(['pdf']);

/**
 * Every media file under `src/projects`, as a URL.
 *
 * `eager` because these drive the very first paint of an opened project;
 * lazy chunks would show an empty panel for a frame. The files themselves are
 * still fetched on demand — only the URL strings are inlined.
 */
const MODULES = import.meta.glob(
  '/src/projects/*/*/*.{png,jpg,jpeg,webp,avif,gif,svg,mp4,webm,mov,m4v,pdf}',
  { eager: true, query: '?url', import: 'default' },
);

/**
 * Sections that hold folders instead of files, and the order those folders run.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS IS A LIST AND NOT A RULE
 * ---------------------------------------------------------------------------
 * Every project on the site is `project / section / file`, and that must keep
 * working exactly as it does. Project 02's «Тануки» is the one exception: its
 * material arrived already sorted into «фото еды», «брендинг» and «меню», and
 * Angela wants it read as one section with three labelled blocks rather than
 * three tabs or one flat run.
 *
 * Naming the section here rather than inferring nesting from the disk means a
 * folder appearing inside any *other* section changes nothing — the deeper glob
 * below ignores anything not listed, so no existing project can acquire this
 * behaviour by accident.
 *
 * The array is the running order, and it is authored rather than sorted: the
 * folders are `брендинг / меню / фото еды` alphabetically, which is not the
 * order the section reads in.
 */
const NESTED_SECTIONS: Readonly<Record<string, readonly string[]>> = {
  'tanuki/тануки': ['фото еды', 'брендинг', 'меню'],
};

/**
 * The fourth level, for the sections named above only.
 *
 * A separate glob rather than a widened one. The three-level and four-level
 * patterns do not overlap, so every existing section is still discovered by
 * exactly the pattern it always was, and this one only adds files that the old
 * pattern could never have matched.
 */
const NESTED_MODULES = import.meta.glob(
  '/src/projects/*/*/*/*.{png,jpg,jpeg,webp,avif,gif,svg,mp4,webm,mov,m4v,pdf}',
  { eager: true, query: '?url', import: 'default' },
);

/**
 * First-page covers for PDFs, keyed `<slug>/<folder>/<pdf filename>`.
 *
 * Mirrors the `src/projects` tree one directory over. Kept apart from the media
 * glob on purpose: dropped in beside the PDF, a cover would be discovered as an
 * ordinary picture and shown twice — once as itself and once as the card.
 */
const COVER_MODULES = import.meta.glob('/src/assets/pdf-covers/*/*/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** The same, one level deeper, for a PDF inside a nested section. */
const NESTED_COVER_MODULES = import.meta.glob('/src/assets/pdf-covers/*/*/*/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

/**
 * Covers, keyed by the PDF's own path under `src/projects`.
 *
 * Keying on the path rather than on `<slug>/<folder>/<file>` is what lets the
 * same map serve both depths: the cover tree mirrors the media tree exactly, so
 * the key is just the media path with `src/assets/pdf-covers` swapped in and
 * `.png` appended.
 */
const COVERS: Readonly<Record<string, string>> = Object.fromEntries(
  [...Object.entries(COVER_MODULES), ...Object.entries(NESTED_COVER_MODULES)].map(
    ([file, src]) => [
      file
        .replace('/src/assets/pdf-covers/', '')
        .replace(/\.png$/, '')
        .normalize('NFC'),
      String(src),
    ],
  ),
);

/** The key a media file's cover is stored under. */
const coverKey = (file: string) => file.replace('/src/projects/', '').normalize('NFC');

/** Every section a project has, in folder order. */
export type ProjectMedia = readonly MediaSection[];

/**
 * File ordering: plain code-point comparison of the filename.
 *
 * Deliberately **not** numeric collation, which is what produced
 * `001 · 01 · 002 · 02 · 003 · 03 …`. Numeric collation reads `001` and `01` as
 * the same value — both are 1 — and then breaks the tie arbitrarily, so a
 * three-digit set dropped alongside a two-digit one interleaves with it.
 *
 * Code-point order puts `001 · 002 · 003` ahead of `01 … 09`, because the
 * second character decides it (`0` < `1`). That is the order Angela asked for,
 * and it needs no filenames in code.
 *
 * ⚠️ The one thing it depends on is **consistent zero-padding**. `9` and `10`
 * unpadded would sort `10` before `9`; padded as `09` and `10` they are right.
 * The README asks for `01_`, `02_` prefixes for exactly this reason.
 *
 * Ordering is by filename because that is the only ordering the author controls
 * without a manifest — which is the point of the whole arrangement.
 */
const byName = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Numeric collation, for a folder numbered without consistent padding.
 *
 * Project 009's `toys` runs `01 … 09` then `010 … 023`. Code-point order gives
 * `01, 010, 011, …, 02, 020` — the numbers interleaved. Reading them as values
 * fixes it. It is *not* the default, because it would undo project 003's photo
 * order: there `001` and `01` are numerically equal, the tie breaks
 * arbitrarily, and those two sets interleave instead. Neither rule suits both,
 * so the section declares which it wants.
 */
const numericCollator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

export type MediaSort = 'name' | 'numeric';

const COMPARATORS: Readonly<Record<MediaSort, (a: string, b: string) => number>> = {
  name: byName,
  numeric: (a, b) => numericCollator.compare(a, b),
};

/** Sort strategy per `<slug>/<sectionKey>`. Anything unlisted uses `name`. */
const SORT_OVERRIDES: Readonly<Record<string, MediaSort>> = {
  'chico-roco/слет аниматоров': 'numeric',
  'stoika/toys': 'numeric',
  'stoika/materials': 'numeric',
  'stoika/photos': 'numeric',
  'stoika/videos': 'numeric',
  // «Слайд1 … Слайд10». The Cyrillic prefix does not survive slugification, so
  // the files land as `1.jpeg … 10.jpeg` — which sort `1, 10, 2` by name.
  'vmlyr-commerce/разные бренды': 'numeric',
  // `01 … 011`, which sort `01, 010, 011, 02` by name.
  'coca-cola/дизайн': 'numeric',
  // `01 … 025`, which sort `01, 010, 011, 02` by name. The fixed row pattern in
  // `showcase.ts` counts positions, so the wrong order would put `010, 011, 012`
  // in the first row rather than `02, 03, 04`.
  'tanuki/каспийка': 'numeric',
  // `01 … 014`, same problem. See also `DOCUMENTS_LAST` below: this folder's
  // `01.pdf` ties numerically with `01.jpeg` and has to be lifted out of the
  // ordering entirely rather than sorted.
  'tanuki/tvoя пицца': 'numeric',
  // `01 … 030` with `011` missing, plus three presentations. Same padding
  // problem, and `DOCUMENTS_LAST` again lifts the PDFs clear of the numbers.
  'tanuki/ерш': 'numeric',
  // Photographs `1 … 45` unpadded — `10` would sort before `2` by name. The
  // three clips are pinned ahead of them by `lead` in `showcase.ts`.
  'tanuki/арт директор': 'numeric',
  // `01 … 022`, two across — so the pairs are only right if the numbers are.
  'tanuki/коллабы': 'numeric',
  // `01 … 021`, which sort `01, 010, 011, 02` by name.
  'coming-soon-packaging-design/main': 'numeric',
  /**
   * «Тануки»'s three sub-blocks, keyed `<slug>/<section>/<subfolder>`.
   *
   * Numeric throughout: «фото еды» runs `01 … 022`, and by name that is
   * `01, 010, 011, 02`. The presentations in «меню» and «брендинг» sit in the
   * same sequence as the photographs beside them — the file's number decides
   * its place, not its type.
   */
  'tanuki/тануки/фото еды': 'numeric',
  'tanuki/тануки/брендинг': 'numeric',
  'tanuki/тануки/меню': 'numeric',
};

/**
 * Sections whose documents go to the end, after every picture.
 *
 * Ordering is by filename everywhere else, and for one folder that is not
 * enough: «TVOЯ ПИЦЦА» numbers its presentation `01.pdf` alongside a photograph
 * named `01.jpeg`. Numerically the two are the same value, so no comparator can
 * be relied on to put the PDF anywhere in particular — least of all last, which
 * is where it belongs when it closes a run of photographs.
 *
 * Applied after sorting, and `Array.prototype.sort` is stable, so the pictures
 * keep the order the comparator gave them and several documents would keep
 * theirs.
 */
const DOCUMENTS_LAST: ReadonlySet<string> = new Set([
  'tanuki/tvoя пицца',
  // `01.pdf … 03.pdf` tie with the photographs `01 … 03`.
  'tanuki/ерш',
  // `01.pdf … 03.pdf` again, here against `1 … 8` and a padded `06`.
  'tanuki/tanuki family',
  // «Тануки → брендинг»: `1.pdf … 3.pdf` tie exactly with `1 … 3`, and the
  // three presentations close the block rather than opening it.
  'tanuki/тануки/брендинг',
]);

/**
 * Files that stay on disk but stay off the site, per `<slug>/<sectionKey>`.
 *
 * The rule everywhere else in this file is that the folder decides what appears
 * — no filenames in code. This is the one deliberate exception, for a picture
 * Angela wants out of a gallery without it leaving her archive.
 *
 * Why here and not in `scripts/sync-media.mjs`: that script's `FILE_IGNORE`
 * stops a file being *copied*, and removes a copy already made by deleting it.
 * The file is wanted on disk, so deletion is the wrong tool. Filtering at the
 * index keeps every byte where it is and is undone by deleting a line.
 *
 * Keyed by the name as written on disk, extension included, because that is
 * what the glob reports and what is unambiguous when two files share a number.
 */
const HIDDEN: Readonly<Record<string, ReadonlySet<string>>> = {
  // Project 02, «Каспийка». Angela pulled these three on 2026-08-14: the Kazan
  // holiday poster, the children's activity sheet and the napkin dieline. Her
  // originals are untouched in both the source folder and `src/projects`.
  // ⚠️ These names include the extension, so they follow the file's format.
  // The gallery media was re-encoded to WebP on 2026-08-18; a name left as
  // `.jpeg` here would simply stop matching and the frame would come back.
  'tanuki/каспийка': new Set(['021.webp', '022.webp', '023.webp']),
  // Project 02, «Тануки → фото еды». Keyed one level deeper, because that is
  // where the file sits. Angela's copy stays in both the source folder and
  // `src/projects`; it is only kept off the page.
  'tanuki/тануки/фото еды': new Set(['010.webp']),
  // Project 02, «ЕРШ». Only the third presentation is shown; the first two are
  // kept off the page and left on disk. Matched on the full filename, so
  // `01.pdf` cannot take `01.jpeg` down with it.
  'tanuki/ерш': new Set(['01.pdf', '02.pdf']),
  // «Тануки → брендинг». These two were copied across under their camera names
  // before Angela renumbered them to `17` and `27`; both numbers now exist
  // beside them, so showing these as well would be the same photograph twice.
  // Left on disk rather than deleted.
  'tanuki/тануки/брендинг': new Set(['img_3406.webp', 'img_4158.jpg']),
  // «Тануки → меню». Angela removed these two from her own folder on
  // 2026-08-15; the copies here are left where they are rather than deleted,
  // and simply not shown. Their covers stay too — unused, and harmless.
  'tanuki/тануки/меню': new Set(['05.pdf', '06.pdf']),
  // Project 04, «Статистика». Angela cut the set to nine on 2026-08-15 — the
  // tenth screenshot is no longer in her folder, and its copy here stays on
  // disk rather than being deleted.
  'coming-soon-ai-commercial/статистика': new Set(['9.webp']),
  /**
   * Project 04, «3D Pixar». The first copies came across under the exporter's
   * hash names; Angela then renumbered her own folder `01 … 15`, so the same
   * clips now exist here twice. The hashes are the superseded set and are kept
   * off the page rather than deleted — nothing is lost, and the section shows
   * her numbering.
   */
  'coming-soon-ai-commercial/3d pixar': new Set([
    '0d8b9fa021304d68b2ef63bff5e9089c.mp4',
    '2da589651ffd43bd97d783aebb071e69.mp4',
    '6fa20b75327544da8d0607037e7e3c88.mp4',
    '27a5b9c2dc0e4a72a911160b14bebeb0.mp4',
    '61f34cd390314bf59014986177d7b70e.mp4',
    '84c87118323a42a18f6b3f31a6aa6142.mp4',
    '09044e1994d24db3b1f997c3f8e19eb1.mp4',
    'b40edab1e0b74f23b315d487e780b576.mp4',
    'b45e2ba228a34304ad8883b66d9e2062.mp4',
    'cbe25819d241402389565424d25cd425.mp4',
    'd367f06a52194cf9b60b0727c489dbcf.mp4',
    'dcead6ce44074a338f231a633978c5fa.mp4',
    'e98a6f40e7344f3a979d23b771ab0fe5.mp4',
    'eb7eb177103d438dace169736806166c.mp4',
    'f6e5f94c3c8a4c00a4d195fcf89c914b.mp4',
  ]),
};

/** Turns one globbed path into an item. Shared by both depths. */
function toItem(path: string, src: unknown, file: string): MediaItem {
  const dot = file.lastIndexOf('.');
  const name = dot === -1 ? file : file.slice(0, dot);
  const extension = dot === -1 ? '' : file.slice(dot + 1).toLowerCase();

  const kind = DOC_EXTENSIONS.has(extension)
    ? 'document'
    : VIDEO_EXTENSIONS.has(extension)
      ? 'video'
      : 'image';
  const poster = kind === 'document' ? COVERS[coverKey(path)] : undefined;

  return { src: String(src), name, kind, ...(poster && { poster }) };
}

/** Sorts one folder's files, applying whatever that section has asked for. */
function sortItems(items: readonly MediaItem[], sortKey: string): MediaItem[] {
  const compare = COMPARATORS[SORT_OVERRIDES[sortKey] ?? 'name'];
  const sorted = [...items].sort((a, b) => compare(a.name, b.name));
  /**
   * `main`, `main01`, `main02` … all lead, in that order.
   *
   * `startsWith` rather than an exact match, so a project can open with a short
   * sequence rather than a single picture. `Array.sort` is stable, so the leads
   * keep the order the comparator above already gave them.
   */
  const isLead = (name: string) => name.startsWith('main') || name.includes('hero');
  sorted.sort((a, b) => Number(isLead(b.name)) - Number(isLead(a.name)));
  if (DOCUMENTS_LAST.has(sortKey)) {
    sorted.sort((a, b) => Number(a.kind === 'document') - Number(b.kind === 'document'));
  }
  return sorted;
}

function buildIndex(): Readonly<Record<string, ProjectMedia>> {
  const byProject: Record<string, Record<string, MediaItem[]>> = {};

  for (const [path, src] of Object.entries(MODULES)) {
    // /src/projects/<slug>/<NN_Name>/<file>
    const parts = path.split('/');
    const file = parts.pop();
    const folder = parts.pop();
    const slug = parts.pop();
    if (file === undefined || folder === undefined || slug === undefined) continue;
    // A stray `_originals/` cannot silently appear on the site.
    if (!isSection(folder)) continue;
    if (HIDDEN[`${slug}/${sectionKey(folder)}`]?.has(file) === true) continue;

    byProject[slug] ??= {};
    byProject[slug][folder] ??= [];
    byProject[slug][folder].push(toItem(path, src, file));
  }

  /**
   * The fourth level, for listed sections only.
   *
   * Anything found here whose section is not in {@link NESTED_SECTIONS} is
   * dropped rather than flattened — an unlisted folder inside a section stays
   * invisible, exactly as it is today, so no existing project can change shape
   * because a subfolder appeared.
   */
  const nested: Record<string, Record<string, Record<string, MediaItem[]>>> = {};

  for (const [path, src] of Object.entries(NESTED_MODULES)) {
    // /src/projects/<slug>/<section>/<sub>/<file>
    const parts = path.split('/');
    const file = parts.pop();
    const sub = parts.pop();
    const folder = parts.pop();
    const slug = parts.pop();
    if (
      file === undefined ||
      sub === undefined ||
      folder === undefined ||
      slug === undefined
    ) {
      continue;
    }
    if (!isSection(folder) || !isSection(sub)) continue;
    const nestedKey = `${slug}/${sectionKey(folder)}`;
    if (NESTED_SECTIONS[nestedKey] === undefined) continue;
    if (
      HIDDEN[`${nestedKey}/${sub.toLowerCase().normalize('NFC')}`]?.has(file) === true
    ) {
      continue;
    }

    nested[slug] ??= {};
    nested[slug][folder] ??= {};
    nested[slug][folder][sub] ??= [];
    nested[slug][folder][sub].push(toItem(path, src, file));
  }

  const index: Record<string, ProjectMedia> = {};
  for (const slug of new Set([...Object.keys(byProject), ...Object.keys(nested)])) {
    const folders = byProject[slug] ?? {};
    const nestedFolders = nested[slug] ?? {};

    const flat: MediaSection[] = Object.keys(folders).map((folder) => {
      const key = sectionKey(folder);
      return { key, folder, items: sortItems(folders[folder] ?? [], `${slug}/${key}`) };
    });

    /**
     * A nested section's groups run in the order {@link NESTED_SECTIONS} names,
     * not the order the disk lists them — «фото еды · брендинг · меню» is not
     * alphabetical, and there are no numeric prefixes to imply it.
     *
     * `items` carries the same files flattened in that order, so the section
     * still answers "what is in you?" for everything that does not care about
     * the blocks.
     */
    const grouped: MediaSection[] = Object.keys(nestedFolders).map((folder) => {
      const key = sectionKey(folder);
      const order = NESTED_SECTIONS[`${slug}/${key}`] ?? [];
      const present = nestedFolders[folder] ?? {};
      const groups: MediaGroup[] = order
        .map((sub) => {
          const groupKey = sub.toLowerCase().normalize('NFC');
          return {
            key: groupKey,
            folder: sub,
            items: sortItems(present[sub] ?? [], `${slug}/${key}/${groupKey}`),
          };
        })
        .filter((group) => group.items.length > 0);

      return { key, folder, groups, items: groups.flatMap((group) => group.items) };
    });

    index[slug] = [...flat, ...grouped]
      .sort((a, b) => byName(a.folder, b.folder))
      .filter((section) => section.items.length > 0);
  }

  return index;
}

/** Built once, at module load — the glob is already resolved by then. */
const INDEX = buildIndex();

/** Every section found for a project, in folder order. Empty if none. */
export function getProjectMedia(slug: string): ProjectMedia {
  return INDEX[slug] ?? [];
}

/** Slugs that have at least one file. Useful for diagnostics. */
export function getProjectsWithMedia(): readonly string[] {
  return Object.keys(INDEX).sort(byName);
}
