import { describe, expect, test } from 'vitest';
import type { Pose } from './morph';
import { SAND_MS, sandGrains, sandPose } from './sand';
import { SHAPES } from './shapes/index';
import { fitShape, mulberry32 } from './slots';

const slots = fitShape(SHAPES.eye.voxels, SHAPES.eye.voxels.length);
const grains = sandGrains(slots, mulberry32(7));
const pose = (): Pose => ({ x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, scale: 0, rotX: 0, rotY: 0 });
const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

describe('construção em areia', () => {
	test('há um grão por cubo', () => {
		expect(grains).toHaveLength(slots.length);
	});

	test('no começo não há nada na tela', () => {
		expect(slots.every((slot, i) => sandPose(slot, grains[i], 0, pose()).scale === 0)).toBe(true);
	});

	test('os cubos aparecem aos poucos, não todos de uma vez', () => {
		const visibleAt = (ms: number) => slots.filter((slot, i) => sandPose(slot, grains[i], ms, pose()).scale > 0).length;
		const quarter = visibleAt(SAND_MS * 0.25);
		const half = visibleAt(SAND_MS * 0.5);
		const threeQuarters = visibleAt(SAND_MS * 0.75);
		expect(quarter).toBeGreaterThan(slots.length * 0.1);
		expect(quarter).toBeLessThan(slots.length * 0.5);
		expect(half).toBeGreaterThan(quarter);
		expect(threeQuarters).toBeGreaterThan(half);
	});

	test('o olho é construído de baixo para cima', () => {
		const delayOf = (pick: (y: number) => boolean) => mean(grains.filter((_, i) => pick(slots[i].y)).map((g) => g.delay));
		expect(delayOf((y) => y <= -5)).toBeLessThan(delayOf((y) => Math.abs(y) <= 1));
		expect(delayOf((y) => Math.abs(y) <= 1)).toBeLessThan(delayOf((y) => y >= 5));
	});

	test('cada grão cai de cima até o seu lugar, sem voltar a subir', () => {
		const i = slots.findIndex((slot) => slot.y === 0 && slot.x === 0);
		const grain = grains[i];
		let previousY = Infinity;
		for (let step = 1; step <= 10; step++) {
			const now = sandPose(slots[i], grain, grain.delay + (grain.duration * step) / 10, pose());
			expect(now.y).toBeLessThanOrEqual(previousY);
			expect(now.y).toBeGreaterThanOrEqual(slots[i].y);
			previousY = now.y;
		}
		const start = sandPose(slots[i], grain, grain.delay + 1, pose());
		expect(start.y).toBeGreaterThan(slots[i].y + 5);
	});

	test('ao pousar, o cubo fica exatamente no lugar, no tamanho cheio e sem giro', () => {
		slots.forEach((slot, i) => {
			const landed = sandPose(slot, grains[i], SAND_MS, pose());
			expect([landed.x, landed.y, landed.z, landed.scale, landed.rotX, landed.rotY]).toEqual([slot.x, slot.y, slot.z, slot.scale, 0, 0]);
		});
	});

	test('a cor do cubo é a dele desde o primeiro instante', () => {
		const falling = sandPose(slots[0], grains[0], grains[0].delay + 10, pose());
		expect([falling.r, falling.g, falling.b]).toEqual([slots[0].r, slots[0].g, slots[0].b]);
	});

	test('é determinística e não se perde com tempo inválido', () => {
		expect(sandGrains(slots, mulberry32(7))).toEqual(grains);
		expect(sandPose(slots[0], grains[0], Number.NaN, pose()).scale).toBe(0);
		expect(sandPose(slots[0], grains[0], -50, pose()).scale).toBe(0);
	});

	test('escreve em out e devolve o mesmo objeto', () => {
		const out = pose();
		expect(sandPose(slots[0], grains[0], 500, out)).toBe(out);
	});
});
