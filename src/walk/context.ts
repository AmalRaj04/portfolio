// Shared runtime pieces the chapters use. main.ts fills this in before mounting chapters,
// so chapter modules keep the contract from SPEC.md (mount / timeline / idle / restLabel).

import type { ChapterRange, StairsBeats } from './config';
import type { createWalker } from './walker';
import type { createThread } from './thread';
import type { groundDrawer } from './world';

export interface WalkContext {
  svg: SVGSVGElement;
  world: SVGGElement;
  scenes: SVGGElement;
  walker: ReturnType<typeof createWalker>;
  thread: ReturnType<typeof createThread>;
  ground: ReturnType<typeof groundDrawer>;
  chapters: ChapterRange[];
  /** Pointer in world units (null when away or on touch). */
  pointer: { x: number; y: number } | null;
  /** Latest scarf pin from the Walker (world units). */
  pin: { x: number; y: number };
  /** 0–1: how far the ground has drawn out (Chapter I pull-back); 1 elsewhere. */
  groundReveal: number;
  /** True once the page has been scrolled at least once. */
  scrolled: boolean;
  reducedMotion: boolean;
  /** Projects a world point to client (viewport) pixels. */
  toClient(x: number, y: number): { x: number; y: number };
  /** Chapter III beats and geometry (null when there are no roles). */
  stairs: StairsBeats | null;
  /** Scrolls the walk to a progress value. */
  goTo(p: number): void;
  /** Lets a chapter pull the camera toward a point with a zoom (the staircase overview). */
  cameraFocus: { x: number; y: number; zoom: number; mix: number } | null;
  /** Lets a chapter move the Walker's horizontal anchor (e.g. further right at the stall). */
  cameraAnchor: { x: number; mix: number } | null;
  /** "Walk again": undraw the line back to Chapter I and scroll to the top. */
  rewind(): void;
  /** Requests a jump to the end of the intro (e.g. when scrolling starts early). */
  onFirstScroll: (() => void)[];
}

export const ctx = {
  pointer: null,
  pin: { x: 0, y: 0 },
  groundReveal: 1,
  cameraFocus: null,
  cameraAnchor: null,
  scrolled: false,
  onFirstScroll: [],
} as unknown as WalkContext;

export function chapterRange(id: ChapterRange['id']): ChapterRange {
  const r = ctx.chapters.find((c) => c.id === id);
  if (!r) throw new Error(`walk: no range for chapter ${id}`);
  return r;
}
