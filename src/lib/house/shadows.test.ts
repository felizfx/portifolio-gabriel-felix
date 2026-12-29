import { describe, expect, test } from 'vitest';
import { FURNITURE } from './furniture';
import { YARD } from './outside';
import { room, ROOMS } from './plan';
import { footprints } from './shadows';
import type { Box } from './shell';

const box = (x: [number, number], y: [number, number], z: [number, number]): Box => ({
	x: (x[0] + x[1]) / 2,
	y: (y[0] + y[1]) / 2,
	z: (z[0] + z[1]) / 2,
	w: x[1] - x[0],
	h: y[1] - y[0],
	d: z[1] - z[0],
	color: '#000000'
});

describe('sombras de contato', () => {
	test('uma mesa (quatro pés e um tampo) tem uma mancha só, do tamanho dela', () => {
		const table = [
			box([0, 0.1], [0, 0.7], [0, 0.1]),
			box([0.9, 1], [0, 0.7], [0, 0.1]),
			box([0, 0.1], [0, 0.7], [0.5, 0.6]),
			box([0.9, 1], [0, 0.7], [0.5, 0.6]),
			box([0, 1], [0.7, 0.75], [0, 0.6])
		];
		const spots = footprints(table);
		expect(spots).toHaveLength(1);
		expect(spots[0].x0).toBeCloseTo(0, 9);
		expect(spots[0].x1).toBeCloseTo(1, 9);
		expect(spots[0].z0).toBeCloseTo(0, 9);
		expect(spots[0].z1).toBeCloseTo(0.6, 9);
		expect(spots[0].y).toBe(0);
	});

	test('móveis separados têm manchas separadas', () => {
		const stools = [box([0, 0.3], [0, 0.5], [0, 0.3]), box([1, 1.3], [0, 0.5], [0, 0.3])];
		expect(footprints(stools)).toHaveLength(2);
	});

	test('o que fica no alto não alarga a mancha: a do abajur é a da base', () => {
		const lamp = [
			box([0.4, 0.6], [0, 0.04], [0.4, 0.6]),
			box([0.48, 0.52], [0.04, 1.3], [0.48, 0.52]),
			box([0, 1], [1.3, 1.6], [0, 1])
		];
		// a base é baixa como um tapete, mas faz parte de um móvel em pé
		expect(footprints(lamp)).toEqual([{ x0: 0.4, x1: 0.6, z0: 0.4, z1: 0.6, y: 0 }]);
	});

	test('tapete não faz sombra, e o que está em cima dele ganha a mancha na altura do tapete', () => {
		const rug = box([-1, 1], [0, 0.02], [-1, 1]);
		const pot = box([-0.2, 0.2], [0.02, 0.5], [-0.2, 0.2]);
		expect(footprints([rug])).toEqual([]);
		expect(footprints([rug, pot])).toEqual([{ x0: -0.2, x1: 0.2, z0: -0.2, z1: 0.2, y: 0.02 }]);
	});

	test('o que está preso só à parede não faz sombra no chão', () => {
		expect(footprints([box([0, 0.03], [1, 2], [0, 1])])).toEqual([]);
	});

	test('na casa: a sala tem a mancha do sofá, e cada mancha cabe no cômodo do seu móvel', () => {
		const spots = footprints(FURNITURE);
		expect(spots.length).toBeGreaterThan(20);
		const sofa = spots.find((s) => s.x0 === -1.1 && s.x1 === 1.1);
		// do encosto, rente à parede, até a frente do assento
		expect(sofa?.z0).toBeCloseTo(-10.4, 9);
		expect(sofa?.z1).toBeCloseTo(-9.48, 9);
		for (const id of ROOMS.map((r) => r.id)) {
			const r = room(id);
			for (const s of footprints(FURNITURE.filter((p) => p.room === id))) {
				expect(s.x0, id).toBeGreaterThanOrEqual(r.x0);
				expect(s.x1, id).toBeLessThanOrEqual(r.x1);
				expect(s.z0, id).toBeGreaterThanOrEqual(r.z0);
				expect(s.z1, id).toBeLessThanOrEqual(r.z1);
				expect(Math.min(s.x1 - s.x0, s.z1 - s.z0), id).toBeGreaterThan(0);
			}
		}
	});

	test('no jardim: os vasos da porta ficam sobre a soleira; calçada e capacho não fazem sombra', () => {
		const spots = footprints(YARD);
		expect(spots.filter((s) => s.y > 0)).toHaveLength(2);
		for (const s of spots) expect(Math.max(s.x1 - s.x0, s.z1 - s.z0)).toBeLessThan(3);
	});
});
