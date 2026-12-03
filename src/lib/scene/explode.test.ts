import { describe, expect, test } from 'vitest';
import { burstFor, EXPLODE_MS, withinRadius } from './explode';
import { SHAPES } from './shapes/index';
import { fitShape, mulberry32 } from './slots';

const slots = fitShape(SHAPES.eye.voxels, SHAPES.eye.voxels.length);
const bursts = burstFor(slots, mulberry32(11));

describe('explosão do olho', () => {
	test('o olho se reconstrói 3 segundos depois do clique', () => {
		expect(EXPLODE_MS).toBe(3000);
	});

	test('os cubos saem do centro para fora, com um empurrão para cima', () => {
		const right = bursts.filter((_, i) => slots[i].x > 6);
		const left = bursts.filter((_, i) => slots[i].x < -6);
		expect(right.filter((b) => b.vx > 0).length / right.length).toBeGreaterThan(0.85);
		expect(left.filter((b) => b.vx < 0).length / left.length).toBeGreaterThan(0.85);
		expect(bursts.every((b) => b.vz > 0)).toBe(true);
		expect(bursts.some((b) => b.spin !== 0)).toBe(true);
	});

	test('é determinística', () => {
		expect(burstFor(slots, mulberry32(11))).toEqual(bursts);
	});
});

describe('clique na pupila', () => {
	test('conta dentro do círculo e não conta fora', () => {
		expect(withinRadius(100, 100, 100, 100, 20)).toBe(true);
		expect(withinRadius(114, 114, 100, 100, 20)).toBe(true);
		expect(withinRadius(115, 115, 100, 100, 20)).toBe(false);
		expect(withinRadius(130, 100, 100, 100, 20)).toBe(false);
	});

	test('raio inválido nunca conta', () => {
		expect(withinRadius(100, 100, 100, 100, 0)).toBe(false);
		expect(withinRadius(100, 100, 100, 100, Number.NaN)).toBe(false);
	});
});
