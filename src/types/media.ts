/**
 * Media primitives.
 *
 * Every image and video in the portfolio — hero art, gallery frames, client
 * logos, the intro film, future blog covers — is described by these types. They
 * intentionally know nothing about projects, so blog posts and case studies can
 * reuse them unchanged.
 *
 * `width` and `height` are **required** on images: the renderer needs the
 * intrinsic aspect ratio to reserve space before the file loads. Without it
 * every gallery load causes a layout shift, which is both a CLS penalty and a
 * dropped-frame source during scroll-driven motion.
 */

/** A single responsive candidate for an `<img srcset>`. */
export interface ImageSource {
  readonly src: string;
  /** Intrinsic width of this candidate, in pixels. */
  readonly width: number;
}

export interface ImageAsset {
  /** Resolved URL — an imported asset, or an absolute path under `public/`. */
  readonly src: string;
  /**
   * Required. Use an empty string **only** for imagery that is purely
   * decorative and adds nothing for a screen-reader user.
   */
  readonly alt: string;
  /** Intrinsic pixel width. Required — see the note on layout shift above. */
  readonly width: number;
  /** Intrinsic pixel height. Required — see the note on layout shift above. */
  readonly height: number;
  /**
   * Tiny inlined preview (data URI or blurhash) painted while the full asset
   * streams in, so a fullscreen reveal never flashes an empty frame.
   */
  readonly placeholder?: string;
  /** Responsive candidates. Omit for assets that never change size. */
  readonly sources?: readonly ImageSource[];
}

/** A single encoding of a video, so callers can offer WebM before MP4. */
export interface VideoSource {
  readonly src: string;
  /** Full MIME type, e.g. `'video/webm; codecs=vp9'`. */
  readonly type: string;
}

export interface VideoAsset {
  /** Fallback URL, used when no `sources` entry is playable. */
  readonly src: string;
  /** Progressive-enhancement encodings, best format first. */
  readonly sources?: readonly VideoSource[];
  /** Still frame shown before playback begins. */
  readonly poster?: ImageAsset;
  /** Intrinsic pixel width. Required — see the note on layout shift above. */
  readonly width: number;
  /** Intrinsic pixel height. Required — see the note on layout shift above. */
  readonly height: number;
  /**
   * Accessible name, announced for the player control. Not a visible caption.
   */
  readonly title: string;
  readonly durationSeconds?: number;
  readonly loop?: boolean;
  /** Autoplay requires `muted` in every current browser. */
  readonly muted?: boolean;
  readonly autoPlay?: boolean;
  /** WebVTT track URL. Required for any video carrying spoken content. */
  readonly captionsSrc?: string;
}

/** A standalone audio track, such as the intro narration. */
export interface AudioAsset {
  /** Fallback URL, used when no `sources` entry is playable. */
  readonly src: string;
  /** Progressive-enhancement encodings, best format first. */
  readonly sources?: readonly AudioSource[];
  /** Accessible name for the track. */
  readonly title: string;
  readonly durationSeconds?: number;
  readonly loop?: boolean;
  /** `0`–`1`. Omit for full volume. */
  readonly volume?: number;
  /** Transcript URL. Required for any narration carrying spoken content. */
  readonly transcriptSrc?: string;
}

/** A single encoding of an audio track. */
export interface AudioSource {
  readonly src: string;
  /** Full MIME type, e.g. `'audio/mpeg'`. */
  readonly type: string;
}

/**
 * Discriminated union member: a still frame in a project gallery.
 *
 * The `kind` tag is what lets the Fullscreen Project Viewer switch on media
 * type without inspecting file extensions.
 */
export interface GalleryImage extends ImageAsset {
  readonly kind: 'image';
  /** Stable key, unique within its gallery. */
  readonly id: string;
  /** Optional visible caption. Distinct from `alt`. */
  readonly caption?: string;
}

/** Discriminated union member: a moving frame in a project gallery. */
export interface GalleryVideo extends VideoAsset {
  readonly kind: 'video';
  /** Stable key, unique within its gallery. */
  readonly id: string;
  /** Optional visible caption. Distinct from `title`. */
  readonly caption?: string;
}

/**
 * Any gallery entry. Galleries are typed as `GalleryItem[]` rather than
 * `GalleryImage[]` so video can be added to a gallery later without touching
 * this interface or the `Project` model.
 */
export type GalleryItem = GalleryImage | GalleryVideo;
