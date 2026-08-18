export interface ClientStripProps {
  readonly clients: readonly string[];
}

/**
 * The client marks along the foot of the screen.
 *
 * ---------------------------------------------------------------------------
 * BUILT FOR A MARQUEE, NOT RUNNING AS ONE YET
 * ---------------------------------------------------------------------------
 * The list is rendered **twice** inside one flex track. That is the whole
 * structural requirement of a seamless loop: translating the track by exactly
 * -50% puts the second copy where the first began, so the animation task is one
 * keyframe on this element and nothing else. Duplicated marks are hidden from
 * assistive technology, so the run is announced once.
 *
 * Placeholder marks are plain white blocks — deliberately not logo-shaped, so
 * nobody mistakes scaffolding for a client list.
 */
export function ClientStrip({ clients }: ClientStripProps) {
  return (
    <div className="overflow-hidden">
      <div className="flex w-max items-center gap-[clamp(2rem,4vw,3.5rem)]">
        {[0, 1].map((copy) => (
          <div
            key={copy}
            aria-hidden={copy === 1}
            className="flex items-center gap-[clamp(2rem,4vw,3.5rem)]"
          >
            {clients.map((client) => (
              <span
                key={`${String(copy)}-${client}`}
                className="h-5 w-[clamp(3.5rem,6vw,5rem)] shrink-0 rounded-[0.1875rem] bg-white/70"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
