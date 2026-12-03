/**
 * Small pictures: the symbols the cards and the dock reuse (carriages in each
 * mood, the dotted picture's slots, the engine, the hedgehog's head, the
 * claim sign), the bridges, and the map's little yards and trains.
 */
import type { Bridge } from '../logic/bridges';
import type { Car, Move, Yard } from '../logic/rules';
import { CARS } from '../logic/rules';
import { COLOURS, INK, carriage, engine, ghostCar, hedgehog, q, type HogMood, type Mood } from './characters';
import { claimArt } from './icons';

const MOODS: readonly [string, Mood][] = [
  ['', ''],
  ['o', 'oof'],
  ['w', 'worried'],
  ['h', 'happy'],
];

/** Every symbol, once, for a hidden <svg> the cards point into with <use>. */
export function symbols(): string {
  let s = '';
  for (const car of CARS) {
    for (const [suffix, mood] of MOODS) s += `<symbol id="ty-car-${car}${suffix}" viewBox="-70 -96 140 100">${carriage(car, 118, mood)}</symbol>`;
    s += `<symbol id="ty-gh-${car}" viewBox="-70 -96 140 100">${ghostCar(car, 118, '#8D87A8')}</symbol>`;
  }
  s += `<symbol id="ty-engine" viewBox="-76 -120 150 124">${engine(130)}</symbol>`;
  for (const mood of ['', 'happy', 'think', 'worried'] as HogMood[]) {
    s += `<symbol id="ty-hog${mood ? `-${mood}` : ''}" viewBox="-64 -128 128 112">${hedgehog(mood, true)}</symbol>`;
  }
  s += `<symbol id="ty-claim" viewBox="0 0 40 40">${claimArt}</symbol>`;
  return s;
}

export function carSymbol(car: Car, mood: Mood = ''): string {
  const suffix = MOODS.find(([, m]) => m === mood)?.[0] ?? '';
  return `#ty-car-${car}${suffix}`;
}

// ------------------------------------------------------------------ the bridges

const W = 42;
const BASE = 60;

interface Arch {
  readonly bridge: Bridge;
  readonly xa: number;
  readonly xb: number;
  readonly rx: number;
  readonly h: number;
}

function archY(arch: Arch, x: number): number {
  const dx = (x - (arch.xa + arch.rx)) / arch.rx;
  return BASE - arch.h * Math.sqrt(Math.max(0, 1 - dx * dx));
}

/**
 * The moves as bridges: the moves in a row (a carriage with ← for in, → for
 * out), and a bridge from each carriage's in to its out, in its colour.
 * Crossings get a coral ✗ in a white circle, popping in last. Each bridge
 * draws in one after another (the stylesheet does the drawing).
 */
export function bridgesArt(moves: readonly Move[], bridges: readonly Bridge[], crossings: readonly (readonly [Bridge, Bridge])[], label: string): string {
  const arches: Arch[] = bridges.map((bridge) => {
    const xa = bridge.from * W + W / 2;
    const xb = bridge.to * W + W / 2;
    return { bridge, xa, xb, rx: (xb - xa) / 2, h: 10 + (bridge.to - bridge.from) * 8 };
  });
  let s = '';
  arches.forEach((arch, at) => {
    const d = `M${arch.xa} ${BASE} A${arch.rx} ${arch.h} 0 0 1 ${arch.xb} ${BASE}`;
    const colour = COLOURS[arch.bridge.car];
    const style = `style="--i:${at}"`;
    s += `<path class="arch" ${style} pathLength="1" d="${d}" fill="none" stroke="${colour.d}" stroke-width="8" stroke-linecap="round"/>`;
    s += `<path class="arch" ${style} pathLength="1" d="${d}" fill="none" stroke="${colour.c}" stroke-width="4.5" stroke-linecap="round"/>`;
  });
  moves.forEach((move, at) => {
    const x = at * W + W / 2;
    const y = BASE + 32;
    s += `<use href="${carSymbol(move.car)}" x="${x - 18}" y="${BASE + 1}" width="36" height="25.7"/>`;
    s +=
      move.kind === 'in'
        ? `<path d="M${x + 8} ${y}H${x - 8}M${x - 3} ${y - 5}L${x - 8} ${y}L${x - 3} ${y + 5}" fill="none" stroke="#5E5A82" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
        : `<path d="M${x - 8} ${y}H${x + 8}M${x + 3} ${y - 5}L${x + 8} ${y}L${x + 3} ${y + 5}" fill="none" stroke="#5E5A82" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  });
  for (const [first, second] of crossings) {
    const p = arches.find((arch) => arch.bridge === first);
    const r = arches.find((arch) => arch.bridge === second);
    if (!p || !r) continue;
    // Where the two arches meet, by halving the gap between them.
    let lo = r.xa;
    let hi = p.xb;
    const gap = (x: number) => archY(p, x) - archY(r, x);
    for (let it = 0; it < 30; it += 1) {
      const mid = (lo + hi) / 2;
      if (gap(mid) * gap(lo) <= 0) hi = mid;
      else lo = mid;
    }
    const cx = (lo + hi) / 2;
    s += `<g transform="translate(${q(cx)},${q(archY(p, cx))})"><g class="xmark" style="--i:${arches.length}"><circle r="11" fill="#fff" stroke="#EC5A43" stroke-width="3.5"/><path d="M-4.5-4.5 4.5 4.5M4.5-4.5-4.5 4.5" stroke="#EC5A43" stroke-width="3.5" stroke-linecap="round"/></g></g>`;
  }
  const width = moves.length * W;
  return `<svg class="arches" viewBox="0 6 ${width} 96" style="width:${q(moves.length * 2.6)}rem" role="img" aria-label="${escapeAttr(label)}">${s}</svg>`;
}

function escapeAttr(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

// ------------------------------------------------------------------ the map's little pictures

function chip(x: number, base: number, car: Car, width: number): string {
  const c = COLOURS[car];
  return `<rect x="${q(x)}" y="${base - 9}" width="${width}" height="8.5" rx="2.5" fill="${c.c}" stroke="${c.d}" stroke-width="1.2"/>`;
}

/** One moment in the yard: the siding on the left, the waiting track at the bottom right, the train at the top right. */
export function yardTile(yard: Yard, cars: number, on: boolean): string {
  const step = cars >= 4 ? 10 : 12;
  const width = cars >= 4 ? 9.5 : 11;
  let g =
    `<rect x="-56" y="-34" width="112" height="72" rx="15" fill="${INK}" opacity=".14"/><rect x="-56" y="-38" width="112" height="72" rx="15" fill="#E6F5DA"/>` +
    '<path d="M-52 2H-12C-5 2-5-18 2-18H52M-12 2C-5 2-5 22 2 22H52" fill="none" stroke="#A68A6A" stroke-width="2.4" stroke-linecap="round"/>' +
    '<rect x="-55" y="-6" width="3.5" height="8" rx="1" fill="#EC5A43"/><rect x="40" y="-30" width="12" height="12" rx="2.5" fill="#3F4FA0"/><rect x="47" y="-34" width="3.4" height="5" rx="1" fill="#28336E"/>';
  yard.siding.forEach((car, k) => (g += chip(-49 + k * step, 2, car, width)));
  yard.waiting.forEach((car, k) => (g += chip(5 + k * step, 22, car, width)));
  yard.train.forEach((car, k) => (g += chip(39 - width - 1.5 - k * step, -18, car, width)));
  return g + `<rect x="-56" y="-38" width="112" height="72" rx="15" fill="none" stroke="${on ? '#FF8F3F' : '#fff'}" stroke-width="${on ? 5 : 3.5}"/>`;
}

export const STAR_PATH = 'M0-12l3.5 7.3 8 1.1-5.8 5.6 1.4 8L0 6.2-7.1 10l1.4-8-5.8-5.6 8-1.1z';

/** A finished train with its engine. `ghost`: a train that can't be made, faded in a dashed coral frame. */
export function trainTile(train: readonly Car[], width: number, look: { on?: boolean; finish?: boolean; ghost?: boolean; mine?: boolean }): string {
  const half = width / 2;
  const dx = (width - 150) / 2;
  let g = look.ghost ? '' : `<rect x="${-half}" y="-28" width="${width}" height="64" rx="16" fill="${INK}" opacity=".14"/>`;
  g += `<rect x="${-half}" y="-32" width="${width}" height="64" rx="16" fill="${look.ghost ? '#FBEFEC' : '#E6F5DA'}"/><path d="M${-half + 7} 17H${half - 7}" stroke="#A68A6A" stroke-width="2.4" stroke-linecap="round"/>`;
  g += `<g${look.ghost ? ` opacity="${look.mine ? '.7' : '.45'}"` : ''} transform="translate(${dx},0)">`;
  g +=
    '<rect x="36" y="-12" width="12" height="27" rx="3" fill="#3F4FA0"/><rect x="34" y="-15" width="16" height="4" rx="2" fill="#28336E"/><rect x="47" y="-3" width="19" height="16" rx="5" fill="#3F4FA0"/><rect x="58" y="-10" width="5" height="8" rx="1.5" fill="#28336E"/><circle cx="42" cy="14" r="3.5" fill="#3B3758"/><circle cx="58" cy="14" r="3.5" fill="#3B3758"/>';
  train.forEach((car, k) => {
    const x = 4 - k * 31;
    const c = COLOURS[car];
    g += `<rect x="${x}" y="-6" width="28" height="18" rx="4" fill="${c.c}" stroke="${c.d}" stroke-width="1.6"/><rect x="${x + 9}" y="-2.5" width="10" height="7" rx="2" fill="#FFF8E6"/><circle cx="${x + 7}" cy="14" r="3" fill="#3B3758"/><circle cx="${x + 21}" cy="14" r="3" fill="#3B3758"/>`;
  });
  g += '</g>';
  if (look.ghost) {
    g += `<rect x="${-half}" y="-32" width="${width}" height="64" rx="16" fill="none" stroke="#EC5A43" stroke-width="${look.mine ? 5 : 3.5}" stroke-dasharray="7 6"/>`;
    g += `<g transform="translate(${-half + 17},-14)"><circle r="12" fill="#EC5A43" stroke="#fff" stroke-width="3"/><rect x="-7" y="-2.5" width="14" height="5" rx="2" fill="#fff"/></g>`;
  } else {
    g += `<rect x="${-half}" y="-32" width="${width}" height="64" rx="16" fill="none" stroke="${look.on ? '#FF8F3F' : '#fff'}" stroke-width="${look.on ? 5 : 3.5}"/>`;
  }
  if (look.finish) {
    g += `<path transform="translate(${half - 9},-30) scale(1.4)" fill="#FFD24A" stroke="#D9A514" stroke-width="1.4" stroke-linejoin="round" d="${STAR_PATH}"/>`;
  }
  return g;
}
