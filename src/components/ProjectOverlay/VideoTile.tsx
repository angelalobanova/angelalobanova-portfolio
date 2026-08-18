import { useEffect, useRef } from 'react';

import type { MediaItem } from '@/data/projectMedia';

export interface VideoTileProps {
  readonly item: MediaItem;
  /** Reports the clip's intrinsic frame once metadata arrives. */
  readonly onMeasured?: (width: number, height: number) => void;
  /**
   * `ambient` (default) — silent wallpaper: muted, looping, no controls, and
   * playing only while on screen.
   * `player` — a real player: sound on, full controls, and it does not start
   * until the visitor says so.
   */
  readonly mode?: 'ambient' | 'player';
  /**
   * Fills a container of fixed height instead of setting its own.
   *
   * For a grid of clips that must all be the same size: the cell carries the
   * shared aspect box and the frame is `object-contain` inside it, so every
   * card matches and no clip is cropped to make it.
   */
  readonly fill?: boolean;
}

/**
 * A silent, looping clip that runs only while it is on screen.
 *
 * ---------------------------------------------------------------------------
 * WHY VISIBILITY IS OBSERVED RATHER THAN LEFT TO `autoplay`
 * ---------------------------------------------------------------------------
 * The `autoplay` attribute starts every clip the moment it is parsed, whether
 * or not it is anywhere near the viewport. In a scrolling gallery that means
 * decoding several videos at once, off screen, forever — which is both the
 * usual cause of a hot fan on a portfolio site and a straight waste of the
 * visitor's battery and bandwidth.
 *
 * An `IntersectionObserver` starts a clip when it comes into view and pauses it
 * when it leaves, so at most the visible ones are decoding. The 25% threshold
 * means a clip has to be meaningfully on screen, not clipped at the edge.
 *
 * `muted` is not a preference here: it is what makes unattended playback
 * permitted at all. Every current browser refuses `play()` on an unmuted
 * element without a gesture, so an unmuted gallery would simply be still
 * pictures.
 *
 * The observer is disconnected on unmount, and the element paused — a detached
 * `<video>` left playing keeps its decoder alive.
 */
export function VideoTile({
  item,
  onMeasured,
  mode = 'ambient',
  fill = false,
}: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // A player is never started by the page — that is the visitor's call, and
    // starting a clip with sound unbidden is the rudest thing a portfolio can
    // do. It is still paused when it scrolls away, so audio never follows
    // someone down the page from a video they can no longer see.
    if (mode === 'player') {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) video.pause();
          }
        },
        { threshold: 0.15 },
      );
      observer.observe(video);
      return () => {
        observer.disconnect();
        video.pause();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            // Rejected autoplay is not an error worth surfacing — the poster
            // frame stays up and the page carries on.
            void video.play().catch(() => undefined);
          } else {
            video.pause();
          }
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [mode]);

  return (
    <video
      ref={videoRef}
      src={item.src}
      // `h-auto w-full` keeps the clip's own aspect ratio, like the images
      // beside it — nothing is cropped or letterboxed. `fill` hands the height
      // to the cell instead and fits the frame inside it, still uncropped.
      className={fill ? 'block size-full object-contain' : 'block h-auto w-full'}
      muted={mode === 'ambient'}
      loop={mode === 'ambient'}
      controls={mode === 'player'}
      playsInline
      preload="metadata"
      onLoadedMetadata={(event) => {
        onMeasured?.(event.currentTarget.videoWidth, event.currentTarget.videoHeight);
      }}
      disablePictureInPicture={mode === 'ambient'}
    />
  );
}
