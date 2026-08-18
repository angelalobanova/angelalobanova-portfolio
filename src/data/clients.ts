/**
 * Client registry.
 *
 * Client names come from Angela's own project list, so these are real. Industry
 * labels are a best-effort inference and should be checked.
 *
 * Projects whose client is not yet known reference `CLIENTS.unconfirmed` rather
 * than a guess. Search for `unconfirmed` to find every one still outstanding.
 */

import type { Client } from '@/types';

export const CLIENTS = {
  /** Explicit stand-in — never invent a client name to fill this. */
  unconfirmed: {
    id: 'unconfirmed',
    name: 'To be confirmed',
    slug: 'to-be-confirmed',
  },
  phuketFashionWeek: {
    id: 'phuket-fashion-week',
    name: 'Phuket Fashion Week',
    slug: 'phuket-fashion-week',
    industry: 'Fashion',
  },
  soyuzmultfilm: {
    id: 'soyuzmultfilm',
    name: 'Soyuzmultfilm',
    slug: 'soyuzmultfilm',
    industry: 'Animation',
  },
  x5RetailGroup: {
    id: 'x5-retail-group',
    name: 'X5 Retail Group',
    slug: 'x5-retail-group',
    industry: 'Retail',
  },
  tanuki: {
    id: 'tanuki',
    name: 'Tanuki',
    slug: 'tanuki',
    industry: 'Hospitality',
  },
  abrauDurso: {
    id: 'abrau-durso',
    name: 'Abrau-Durso',
    slug: 'abrau-durso',
    industry: 'Beverage',
  },
  cocaCola: {
    id: 'coca-cola',
    name: 'Coca-Cola',
    slug: 'coca-cola',
    industry: 'Beverage',
  },
} as const satisfies Record<string, Client>;

/** Union of registry keys, derived automatically. */
export type ClientKey = keyof typeof CLIENTS;

/** Union of the `id` literals, derived from the registry. */
export type ClientId = (typeof CLIENTS)[ClientKey]['id'];

/** Every known client, for a future per-client index. */
export const CLIENT_LIST: readonly Client[] = Object.values(CLIENTS);
