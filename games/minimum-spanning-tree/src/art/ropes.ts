/**
 * Ropes and bridges, from the mock: a rope not built is a white dotted line;
 * a bridge is wooden planks on two pale rope rails with posts at both ends
 * (coral planks for a kept loop). Each has a paper price tag at its middle.
 * Also the red ✕ for a rope that was the last way, and the name labels.
 */
import { offsetPath, q, type RopeCurve } from '../logic/layout';
import { INK, shellShape } from './characters';
import { FLAG_COLOUR, emblem } from './islands';
import type { Flag } from '../logic/levels';

/** How many planks a bridge has: it unrolls one plank at a time. */
export const planks = (g: RopeCurve): number => Math.max(6, Math.round(g.len / 10.4));

export function bridge(g: RopeCurve, loop: boolean): string {
  let s = `<path d="${g.d}" fill="none" stroke="#1E6D93" stroke-opacity=".22" stroke-width="20" stroke-linecap="round" transform="translate(0,6)"/>`;
  s += `<path d="${g.d}" fill="none" stroke="#7E5434" stroke-width="15"/>`;
  s += `<path d="${g.d}" fill="none" stroke="${loop ? '#F2A491' : '#D9A06A'}" stroke-width="12" stroke-dasharray="7 3.4"/>`;
  s += `<path d="${offsetPath(g, 8.5)}" fill="none" stroke="#F6E7C1" stroke-width="2.6" stroke-linecap="round"/><path d="${offsetPath(g, -8.5)}" fill="none" stroke="#F6E7C1" stroke-width="2.6" stroke-linecap="round"/>`;
  for (const p of [g.p0, g.p2])
    for (const o of [8.5, -8.5]) s += `<circle cx="${q(p[0] + g.n[0] * o)}" cy="${q(p[1] + g.n[1] * o)}" r="3.8" fill="#7E5434" stroke="#5A3A22" stroke-width="1.2"/>`;
  return s;
}

/**
 * A mask that reveals a bridge plank by plank from one end (`unroll`), or
 * hides it back to that end (`rollup`). `id` must be unique in the page.
 */
export function bridgeMask(g: RopeCurve, id: string, fromStart: boolean, kind: 'unroll' | 'rollup'): string {
  const a = fromStart ? g.p0 : g.p2;
  const b = fromStart ? g.p2 : g.p0;
  const ua: readonly [number, number] = fromStart ? [-g.u[0], -g.u[1]] : g.u;
  const e0 = [q(a[0] + ua[0] * 10), q(a[1] + ua[1] * 10)];
  const e2 = [q(b[0] - ua[0] * 10), q(b[1] - ua[1] * 10)];
  return (
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="5000" height="5000">` +
    `<path class="${kind}" style="animation-timing-function:steps(${planks(g)},end)" d="M${e0[0]},${e0[1]}Q${g.c[0]},${g.c[1]} ${e2[0]},${e2[1]}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${kind === 'unroll' ? 0 : 1}" fill="none" stroke="#fff" stroke-width="48"/></mask>`
  );
}

export function dotted(g: RopeCurve, colour = '#fff'): string {
  return (
    `<path d="${g.d}" fill="none" stroke="#1E6D93" stroke-opacity=".2" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="${g.d}" fill="none" stroke="${colour}" stroke-width="4.6" stroke-linecap="round" stroke-dasharray=".1 11"/>`
  );
}

export type TagKind = 'fut' | 'offer' | 'dim' | 'lo' | 'built';

const TAGS: Readonly<Record<TagKind, readonly [string, string, number]>> = {
  fut: ['#FFF8E6', '#E3CF9F', 1],
  offer: ['#FFE58A', '#D9A514', 1.32],
  dim: ['#FFF8E6', '#E3CF9F', 1],
  lo: ['#E1F8FF', '#3EA6D6', 1.08],
  built: ['#F3E6CC', '#C9AD7E', 0.8],
};

export const tagScale = (kind: TagKind): number => TAGS[kind][2];

/** A paper price tag: a shell and the number. Drawn at the origin; the caller places it. */
export function tag(price: number, kind: TagKind): string {
  const c = TAGS[kind];
  const glow = kind === 'offer' ? '<rect x="-36" y="-21" width="72" height="42" rx="21" fill="#FFE27A" opacity=".55" class="tagglow"/>' : '';
  return (
    `<g transform="scale(${c[2]})"${kind === 'dim' ? ' opacity=".3"' : ''}>${glow}<rect x="-30" y="-15" width="60" height="30" rx="15" fill="${c[0]}" stroke="${c[1]}" stroke-width="2.6"/>` +
    `<g transform="translate(-13,0) scale(.5)">${shellShape()}</g><text x="11" y="7" text-anchor="middle" font-size="19" fill="${INK}">${price}</text></g>`
  );
}

export function xMark(): string {
  return '<circle r="13" fill="#EC5A43" stroke="#fff" stroke-width="2.6"/><path d="M-5,-5 5,5M5,-5 -5,5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
}

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** A dark name label with the group's flag colour and emblem. `width` from labelWidth(). */
export function pill(text: string, flag: Flag, width: number): string {
  const w = width;
  return (
    `<rect x="${-w / 2}" y="-14" width="${w}" height="28" rx="14" fill="${INK}" stroke="#fff" stroke-width="2.6"/>` +
    `<g transform="translate(${-w / 2 + 15},0)"><circle r="8.6" fill="${FLAG_COLOUR[flag]}" stroke="#fff" stroke-width="2"/>${emblem(flag, '#fff', 0.62)}</g>` +
    `<text x="11" y="6" text-anchor="middle" font-size="16" fill="#fff">${escapeText(text)}</text>`
  );
}
