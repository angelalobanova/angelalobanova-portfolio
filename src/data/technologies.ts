/**
 * Technology registry — the tools available to describe a project's stack.
 *
 * Tool names are real; **which tools were used on which project is not yet
 * known**, so every project currently references the same neutral placeholder
 * set (see `PLACEHOLDER_TECHNOLOGIES` below). Assigning specific tools per
 * project would be inventing data.
 */

import type { Technology } from '@/types';

export const TECHNOLOGIES = {
  midjourney: { id: 'midjourney', label: 'Midjourney', kind: 'ai' },
  runway: { id: 'runway', label: 'Runway', kind: 'ai' },
  stableDiffusion: { id: 'stable-diffusion', label: 'Stable Diffusion', kind: 'ai' },
  comfyUi: { id: 'comfy-ui', label: 'ComfyUI', kind: 'ai' },
  sora: { id: 'sora', label: 'Sora', kind: 'ai' },
  figma: { id: 'figma', label: 'Figma', kind: 'design' },
  photoshop: { id: 'photoshop', label: 'Photoshop', kind: 'design' },
  illustrator: { id: 'illustrator', label: 'Illustrator', kind: 'design' },
  afterEffects: { id: 'after-effects', label: 'After Effects', kind: 'motion' },
  premierePro: { id: 'premiere-pro', label: 'Premiere Pro', kind: 'video' },
  davinciResolve: { id: 'davinci-resolve', label: 'DaVinci Resolve', kind: 'video' },
  blender: { id: 'blender', label: 'Blender', kind: '3d' },
  cinema4d: { id: 'cinema-4d', label: 'Cinema 4D', kind: '3d' },
} as const satisfies Record<string, Technology>;

/** Union of registry keys, derived automatically. */
export type TechnologyKey = keyof typeof TECHNOLOGIES;

/** Union of the `id` literals, derived from the registry. */
export type TechnologyId = (typeof TECHNOLOGIES)[TechnologyKey]['id'];

/** Every known technology, for a filter control or an About-page tool list. */
export const TECHNOLOGY_LIST: readonly Technology[] = Object.values(TECHNOLOGIES);

/**
 * ⚠️ PLACEHOLDER. The same neutral stack is attached to all 12 projects until
 * the real per-project tooling is confirmed.
 */
export const PLACEHOLDER_TECHNOLOGIES: readonly Technology[] = [
  TECHNOLOGIES.midjourney,
  TECHNOLOGIES.afterEffects,
  TECHNOLOGIES.photoshop,
];
