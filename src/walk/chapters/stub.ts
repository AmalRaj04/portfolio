// Placeholder chapter used until each chapter's scene is built (milestones 4 to 6).
import { gsap } from 'gsap';
import type { ChapterId } from '../config';
import type { Chapter } from './types';

export function stubChapter(id: ChapterId): Chapter {
  return {
    id,
    mount() {},
    timeline: () => gsap.timeline(),
    idle: { start() {}, stop() {} },
    restLabel: `rest-${id}`,
  };
}
