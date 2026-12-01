import type { SiteContent } from '../../content/types';
import type { ChapterId } from '../config';

/** Every chapter exports this shape (SPEC.md › Chapter module contract). */
export interface Chapter {
  id: ChapterId;
  /** Insert the scene SVG and set initial states. */
  mount(world: SVGGElement, content: SiteContent): void;
  /** Scroll-scrubbed beats, placed into the master timeline at the chapter's start. */
  timeline(): gsap.core.Timeline;
  /** Loops, toggled by camera distance. */
  idle: { start(): void; stop(): void };
  /** Snap target on the master timeline. */
  restLabel: string;
  /** Addition to the spec's contract: back to the undrawn state for "walk again". */
  reset?(): void;
}
