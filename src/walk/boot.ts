// Entry point: load only what this layout needs. Phones and reduced motion get the stacked layout
// (picked before first paint in the page head); everything else gets the pinned walk.

// Crossing the phone breakpoint (or toggling reduced motion) switches layouts: reload into it.
for (const q of ['(max-width: 767px)', '(prefers-reduced-motion: reduce)']) {
  matchMedia(q).addEventListener('change', () => location.reload());
}

if (document.documentElement.classList.contains('stack-mode')) {
  import('./stack').then((m) => m.bootStack());
} else {
  import('./main');
}
