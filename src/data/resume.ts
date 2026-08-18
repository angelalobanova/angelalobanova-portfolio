/**
 * Résumé content — **placeholder**.
 *
 * ---------------------------------------------------------------------------
 * STATUS: NOTHING HERE IS REAL
 * ---------------------------------------------------------------------------
 * Angela is supplying the eleven positions, their photographs, the client
 * logos and the copy separately. Every string below is scaffolding so the page
 * can be built and judged before the content lands — no company, date, role or
 * client has been invented, and the placeholders say so in plain sight rather
 * than reading as plausible facts.
 *
 * Replacing them is a data edit: the page renders whatever this file holds.
 */

import type { ResumeChapter, ResumeHeadline, ResumeSkillGroup } from '@/types';

/** The opening statement. Real — this much Angela has confirmed. */
export const RESUME_HEADLINE: ResumeHeadline = {
  lines: ['ART DIRECTOR', 'GRAPHIC DESIGNER', '10+ YEARS EXPERIENCE'],
};

/**
 * The two supporting columns under the headline.
 *
 * `AI DESIGN / AI CONTENT` is its own group by request — the tools list is the
 * part Angela wants to grow, so it is kept apart from the general skills rather
 * than folded in among them.
 */
export const RESUME_SKILLS: readonly ResumeSkillGroup[] = [
  {
    id: 'expertise',
    label: 'EXPERTISE',
    items: [
      'Направление работы — placeholder',
      'Направление работы — placeholder',
      'Направление работы — placeholder',
      'Направление работы — placeholder',
    ],
  },
  {
    id: 'ai',
    label: 'AI DESIGN / AI CONTENT',
    items: [
      'Инструмент — placeholder',
      'Инструмент — placeholder',
      'Инструмент — placeholder',
      'Инструмент — placeholder',
      'Инструмент — placeholder',
    ],
  },
];

/** One placeholder position. `side` drives the right/left alternation. */
function placeholderRole(n: number, side: 'left' | 'right') {
  return {
    id: `role-${String(n)}`,
    company: `Компания ${String(n)} — placeholder`,
    role: 'Должность — placeholder',
    years: '20XX — 20XX',
    summary:
      'Короткое описание места работы — placeholder. Текст Ангела пришлёт отдельно.',
    side,
  } as const;
}

/**
 * Eleven positions across four screens: 4, 4, 3, then freelance.
 *
 * Cards alternate right → left → right → left, and the alternation continues
 * across screens rather than restarting, so the rhythm does not stutter at a
 * screen boundary.
 */
export const RESUME_CHAPTERS: readonly ResumeChapter[] = [
  {
    id: 'screen-1',
    label: 'Опыт — 1',
    roles: [1, 2, 3, 4].map((n) => placeholderRole(n, n % 2 === 1 ? 'right' : 'left')),
  },
  {
    id: 'screen-2',
    label: 'Опыт — 2',
    roles: [5, 6, 7, 8].map((n) => placeholderRole(n, n % 2 === 1 ? 'right' : 'left')),
  },
  {
    id: 'screen-3',
    label: 'Опыт — 3',
    roles: [9, 10, 11].map((n) => placeholderRole(n, n % 2 === 1 ? 'right' : 'left')),
  },
  {
    id: 'screen-4',
    label: 'Фриланс',
    roles: [
      {
        id: 'freelance',
        company: 'Фриланс и собственные проекты — placeholder',
        role: 'Должность — placeholder',
        years: '20XX — настоящее время',
        summary: 'Короткое описание фриланса и самостоятельных проектов — placeholder.',
        side: 'right',
      },
    ],
  },
];

/**
 * Client logos, as placeholders.
 *
 * Count only — the strip needs enough items to look like a run rather than a
 * list. Real marks replace these one for one.
 */
export const RESUME_CLIENTS: readonly string[] = Array.from(
  { length: 10 },
  (_unused, index) => `client-${String(index + 1)}`,
);
