import { describe, expect, test } from 'vitest';
import { fitShape, mulberry32, scatterSlots } from './slots';
import { SHAPES } from './shapes/index';
import type { Voxel } from './types';

const v = (x: number, color = '#ffffff'): Voxel => ({ x, y: 0, z: 0, color, part: 'body' });

describe('fitShape', () => {
	test.each([2, 3, 7])('devolve exatamente count slots (count=%i)', (count) => {
		expect(fitShape([v(0), v(1), v(2)], count)).toHaveLength(count);
	});

	test('com sobra, os extras nascem escondidos dentro da forma', () => {
		const voxels = [v(0), v(1), v(2)];
		const slots = fitShape(voxels, 7);
		expect(slots.slice(0, 3).map((s) => [s.x, s.scale])).toEqual([
			[0, 1],
			[1, 1],
			[2, 1]
		]);
		for (const extra of slots.slice(3)) {
			expect(extra.scale).toBe(0);
			expect([0, 1, 2]).toContain(extra.x);
		}
	});

	test('com falta, amostra de forma determinística e todos visíveis', () => {
		const voxels = Array.from({ length: 10 }, (_, i) => v(i));
		const a = fitShape(voxels, 4);
		expect(a).toEqual(fitShape(voxels, 4));
		expect(a.every((s) => s.scale === 1)).toBe(true);
		expect(new Set(a.map((s) => s.x)).size).toBe(4);
	});

	test('no orçamento de celular o olho mantém pupila e brilho', () => {
		const parts = new Set(fitShape(SHAPES.eye.voxels, 320).map((s) => s.part));
		expect(parts.has('pupil')).toBe(true);
		expect(parts.has('glint')).toBe(true);
		expect(parts.has('sclera')).toBe(true);
	});

	test('converte a cor para r,g,b em 0..1', () => {
		const [white] = fitShape([v(0, '#ffffff')], 1);
		expect([white.r, white.g, white.b]).toEqual([1, 1, 1]);
		const [red] = fitShape([v(0, '#ff0000')], 1);
		expect([red.r, red.g, red.b]).toEqual([1, 0, 0]);
	});

	test('carrega o efeito animado do voxel', () => {
		const fx = { kind: 'steam', phase: 0.5 } as const;
		const [slot] = fitShape([{ ...v(0), fx }], 1);
		expect(slot.fx).toEqual(fx);
	});

	test('forma vazia não lança: slots invisíveis na origem', () => {
		const slots = fitShape([], 4);
		expect(slots).toHaveLength(4);
		expect(slots.every((s) => s.scale === 0 && s.x === 0 && s.y === 0 && s.z === 0)).toBe(true);
	});
});

describe('scatterSlots', () => {
	test('espalha count slots visíveis dentro do raio', () => {
		const slots = scatterSlots(50, 14, mulberry32(7));
		expect(slots).toHaveLength(50);
		for (const s of slots) {
			expect(Math.hypot(s.x, s.y, s.z)).toBeLessThanOrEqual(14);
			expect(s.scale).toBe(1);
		}
	});

	test('mesmo seed, mesmo resultado', () => {
		expect(scatterSlots(20, 5, mulberry32(3))).toEqual(scatterSlots(20, 5, mulberry32(3)));
	});
});
