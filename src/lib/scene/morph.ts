import type { Slot } from './types';

export type Pose = {
	x: number;
	y: number;
	z: number;
	r: number;
	g: number;
	b: number;
	scale: number;
	rotX: number;
	rotY: number;
};

/** Distância máxima que um cubo se afasta do caminho no meio de uma transição. */
export const SCATTER_RADIUS = 6;
const MAX_SPIN = Math.PI * 2;

/** Número pseudoaleatório em 0..1, estável para um par (índice do cubo, canal). */
function hash(index: number, channel: number): number {
	let h = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(channel + 1, 0x85ebca6b);
	h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
	h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
	return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

/**
 * Posição de um cubo a caminho da forma `a` para a forma `b`.
 * Em t=0 e t=1 o cubo está exatamente no lugar; no meio ele se solta, gira e volta.
 * `index` identifica o cubo, para que cada um se disperse de um jeito (sempre o mesmo).
 */
export function morphSlot(a: Slot, b: Slot, t: number, index: number, out: Pose): Pose {
	const clamped = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
	const eased = clamped * clamped * (3 - 2 * clamped);
	const burst = Math.sin(Math.PI * clamped);

	const theta = hash(index, 0) * Math.PI * 2;
	const cosPhi = hash(index, 1) * 2 - 1;
	const sinPhi = Math.sqrt(1 - cosPhi * cosPhi);
	const reach = SCATTER_RADIUS * burst * (0.3 + 0.7 * hash(index, 2));

	out.x = lerp(a.x, b.x, eased) + reach * sinPhi * Math.cos(theta);
	out.y = lerp(a.y, b.y, eased) + reach * sinPhi * Math.sin(theta);
	out.z = lerp(a.z, b.z, eased) + reach * cosPhi;
	out.r = lerp(a.r, b.r, eased);
	out.g = lerp(a.g, b.g, eased);
	out.b = lerp(a.b, b.b, eased);
	out.scale = lerp(a.scale, b.scale, eased);
	out.rotX = burst * MAX_SPIN * (0.25 + 0.75 * hash(index, 3));
	out.rotY = burst * MAX_SPIN * (0.25 + 0.75 * hash(index, 4));
	return out;
}
