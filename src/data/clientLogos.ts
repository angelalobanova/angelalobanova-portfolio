/**
 * The client marks that run along the foot of the résumé's last screen.
 *
 * Angela's own files, copied from `~/Documents/Portfolio/Projects/Logos/` into
 * `public/logos/` — page furniture rather than project media, so they sit in
 * `public/` like the gallery covers do, and the media sync never touches them.
 *
 * All twenty-five are white artwork on transparency at 1100 × 400. They are
 * drawn at a fixed height with `w-auto`, so each keeps its own proportions;
 * nothing is stretched to a common box.
 *
 * `name` is the accessible name and is **transcribed from the artwork**, not
 * guessed: every mark in this set carries a legible wordmark. It is never
 * drawn — the row is marks, not a list of company names.
 *
 * Order is the file order Angela numbered, 1 → 25.
 */
export interface ClientLogo {
  readonly id: string;
  /** Accessible name. Not rendered. */
  readonly name: string;
  /** Path under `public/`. `null` would render a placeholder block instead. */
  readonly src: string | null;
}

const MARKS: readonly (readonly [number, string])[] = [
  [1, 'Coca-Cola'],
  [2, 'Тануки'],
  [3, 'Six Figures Group'],
  [4, 'Абрау-Дюрсо'],
  [5, 'Союзмультфильм'],
  [6, 'X5 Group'],
  [7, 'Oxide'],
  [8, 'Даразренк'],
  [9, 'Upeco'],
  [10, 'Stool Group'],
  [11, 'Moderli'],
  [12, 'Сибирская коллекция'],
  [13, 'VMLY&R Commerce'],
  [14, 'Перекрёсток'],
  [15, 'Пятерочка'],
  [16, 'Готэк'],
  [17, 'Адреналин.ру'],
  [18, 'Alpro'],
  [19, 'Nutrilon'],
  [20, 'AdeZ'],
  [21, "Kellogg's"],
  [22, 'Costa'],
  [23, 'Добрый'],
  [24, '3Logic Group'],
  [25, 'BrowXenna'],
];

export const CLIENT_LOGOS: readonly ClientLogo[] = MARKS.map(([file, name]) => ({
  id: `client-logo-${String(file)}`,
  name,
  src: `/logos/${String(file)}.png`,
}));
