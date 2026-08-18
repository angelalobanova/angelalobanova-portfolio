/**
 * Runtime helpers for media assets.
 *
 * These live in `utils/` rather than `types/` so the type layer stays
 * type-only and erases completely at build time.
 */

import type {
  GalleryImage,
  GalleryItem,
  GalleryVideo,
  ImageAsset,
  VideoAsset,
} from '@/types';

/** Narrows a gallery entry to video — for the viewer's render switch. */
export function isGalleryVideo(item: GalleryItem): item is GalleryVideo {
  return item.kind === 'video';
}

/** Narrows a gallery entry to a still image. */
export function isGalleryImage(item: GalleryItem): item is GalleryImage {
  return item.kind === 'image';
}

/** Intrinsic aspect ratio (width ÷ height), for reserving layout space. */
export function aspectRatioOf(asset: ImageAsset | VideoAsset): number {
  return asset.width / asset.height;
}

/**
 * CSS `aspect-ratio` value, e.g. `'1600 / 1000'`.
 *
 * Preferred over a padding-top hack: it reserves space without a wrapper
 * element and never triggers a reflow when the asset resolves.
 */
export function aspectRatioStyle(asset: ImageAsset | VideoAsset): string {
  return `${asset.width} / ${asset.height}`;
}
