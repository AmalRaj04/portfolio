// Fixed HTML chrome over the stage: progress line, stop counter, and the chapter text blocks.

import type { ChapterId, ChapterRange } from './config';

import { gsap } from 'gsap';
import { HELLO } from './config';

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v'];
const introDone = () => document.documentElement.classList.contains('intro-done');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Text line reveal: 12 px rise + opacity, power3.out, 500 ms, 120 ms stagger. */
function reveal(el: HTMLElement) {
  if (reduce.matches) return;
  const T = HELLO.intro;
  gsap.fromTo(
    Array.from(el.children),
    { opacity: 0, y: 12 },
    { opacity: 1, y: 0, duration: T.line, ease: 'power3.out', stagger: T.stagger, overwrite: true },
  );
}
/** Text fades over this much progress on either side of a chapter's hold. */
const FADE = 0.012;

export function createChrome(chapters: ChapterRange[], goTo: (p: number) => void) {
  const dot = document.querySelector<HTMLElement>('.progress-dot');
  const track = document.querySelector<HTMLElement>('.progress-track');
  const counter = document.querySelector<HTMLElement>('.stop-counter');
  const hint = document.querySelector<HTMLElement>('.scroll-hint');
  const texts = new Map<ChapterId, HTMLElement>();
  document.querySelectorAll<HTMLElement>('[data-chapter-text]').forEach((el) => {
    texts.set(el.dataset.chapterText as ChapterId, el);
  });

  // Stop names sit under the line at their rest points; clicking one walks there.
  document.querySelectorAll<HTMLButtonElement>('[data-stop]').forEach((btn) => {
    const ch = chapters.find((c) => c.id === btn.dataset.stop);
    if (!ch) return;
    btn.style.setProperty('--at', String(ch.rest));
    btn.addEventListener('click', () => goTo(ch.rest));
  });
  document.querySelectorAll<HTMLElement>('[data-go-home]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      goTo(0);
    }),
  );

  // Keyboard: focusing a chapter's content walks to its rest point.
  texts.forEach((el, id) => {
    el.addEventListener('focusin', () => {
      const ch = chapters.find((c) => c.id === id);
      if (ch) goTo(ch.rest);
    });
  });

  let lastStop = -1;
  const opacity = new Map<ChapterId, number>();

  return {
    update(p: number) {
      dot?.style.setProperty('--p', p.toFixed(4));

      // Current stop: the last chapter whose start we have passed.
      let stop = 0;
      chapters.forEach((c, i) => {
        if (p >= c.p0 - 1e-4) stop = i;
      });
      if (stop !== lastStop && counter) {
        counter.textContent = `${ROMAN[stop]} / ${ROMAN[chapters.length - 1]}`;
        track?.querySelectorAll('[data-stop]').forEach((b, i) => {
          if (i === stop) b.setAttribute('aria-current', 'step');
          else b.removeAttribute('aria-current');
        });
        lastStop = stop;
      }

      for (const c of chapters) {
        const el = texts.get(c.id);
        if (!el) continue;
        const [h0, h1] = c.id === 'hello' ? [0, c.hold[1]] : (c.textRange ?? c.hold);
        const o = Math.max(0, Math.min(1, (p - (h0 - FADE)) / FADE, (h1 + FADE - p) / FADE));
        if (opacity.get(c.id) === o) continue;
        const was = opacity.get(c.id) ?? 0;
        opacity.set(c.id, o);
        el.style.opacity = o.toFixed(3);
        el.classList.toggle('is-hidden', o === 0);
        if (c.id === 'hello' && hint && introDone()) hint.style.opacity = o.toFixed(3);
        // Arriving at a rest: the text appears line by line (Chapter I's first reveal is the intro's).
        const custom = el.hasAttribute('data-custom-reveal');
        if (was === 0 && o > 0 && !custom && !(c.id === 'hello' && !introDone())) reveal(el);
      }
    },
  };
}
