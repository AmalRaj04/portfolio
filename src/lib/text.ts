import type { YearMonth } from '../content/types';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Escapes a title and turns the one *word* marked with asterisks into <em>. */
export function emphasize(title: string): string {
  return escapeHtml(title).replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

/** Strips the *emphasis* markers, for <title> and meta tags. */
export function plainTitle(title: string): string {
  return title.replace(/\*/g, '');
}

/** The greeting with the name in italic: "Hi, I'm <em>Name</em>." */
export function greeting(template: string, name: string): string {
  return emphasize(template.replace('{name}', `*${name}*`));
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export function formatYearMonth(ym: YearMonth): string {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[(m ?? 1) - 1]} ${y}`;
}

export function formatRange(start: YearMonth, end: YearMonth | null, present: string): string {
  return `${formatYearMonth(start)} – ${end ? formatYearMonth(end) : present}`;
}

/** 3 -> "03" */
export const pad2 = (n: number) => String(n).padStart(2, '0');

/** Wraps the first occurrence of `anchor` in a paragraph with a <mark class="anchor">. */
export function markAnchor(paragraph: string, anchor: string): string {
  const safe = escapeHtml(paragraph);
  const a = escapeHtml(anchor);
  const i = safe.indexOf(a);
  if (i < 0) return safe;
  return `${safe.slice(0, i)}<span class="anchor">${a}</span>${safe.slice(i + a.length)}`;
}
