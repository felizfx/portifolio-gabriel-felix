import { CREAM } from './shapes/colors';
import type { Slot, Voxel } from './types';

/** PRNG pequeno e determinístico (mesmo seed → mesma sequência). */
export function mulberry32(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function hexToRgb(hex: string): [number, number, number] {
	const value = parseInt(hex.replace('#', ''), 16);
	return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

function toSlot(voxel: Voxel, scale: number): Slot {
	const [r, g, b] = hexToRgb(voxel.color);
	const slot: Slot = { x: voxel.x, y: voxel.y, z: voxel.z, r, g, b, scale, part: voxel.part };
	if (voxel.fx) slot.fx = voxel.fx;
	return slot;
}

/**
 * Ajusta uma forma a exatamente `count` cubos.
 * - Sobra de cubos: os extras ficam com escala 0, escondidos dentro da forma.
 * - Falta de cubos: mantém os primeiros `count` voxels. As formas listam a face
 *   da frente primeiro, então o corte tira profundidade em vez de abrir buracos.
 */
export function fitShape(voxels: Voxel[], count: number): Slot[] {
	if (voxels.length === 0) {
		const [r, g, b] = hexToRgb(CREAM);
		return Array.from({ length: count }, () => ({ x: 0, y: 0, z: 0, r, g, b, scale: 0, part: 'body' as const }));
	}
	return Array.from({ length: count }, (_, index) =>
		index < voxels.length ? toSlot(voxels[index], 1) : toSlot(voxels[index % voxels.length], 0)
	);
}

/** Cubos soltos dentro de uma esfera de raio `radius` (estado inicial da animação de entrada). */
export function scatterSlots(count: number, radius: number, rng: () => number): Slot[] {
	const [r, g, b] = hexToRgb(CREAM);
	return Array.from({ length: count }, () => {
		const theta = rng() * Math.PI * 2;
		const cosPhi = rng() * 2 - 1;
		const sinPhi = Math.sqrt(1 - cosPhi * cosPhi);
		const distance = radius * Math.cbrt(rng()) * 0.999;
		return {
			x: distance * sinPhi * Math.cos(theta),
			y: distance * sinPhi * Math.sin(theta),
			z: distance * cosPhi,
			r,
			g,
			b,
			scale: 1,
			part: 'body' as const
		};
	});
}
