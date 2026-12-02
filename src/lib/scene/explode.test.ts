import { describe, expect, test } from 'vitest';
import { burstFor, EXPLODE_MS, explodePose, withinRadius } from './explode';
import type { Pose } from './morph';
import { SHAPES } from './shapes/index';
import { fitShape, mulberry32 } from './slots';

const slots = fitShape(SHAPES.eye.voxels, SHAPES.eye.voxels.length);
const bursts = burstFor(slots, mulberry32(11));
const pose = (): Pose => ({ x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, scale: 0, rotX: 0, rotY: 0 });
const far = (p: Pose, i: number) => Math.hypot(p.x - slots[i].x, p.y - slots[i].y, p.z - slots[i].z);

describe('explosão do olho', () => {
	test('o olho se reconstrói 3 segundos depois do clique', () => {
		expect(EXPLODE_MS).toBe(3000);
	});

	test('no instante do clique os cubos ainda estão no lugar', () => {
		slots.slice(0, 50).forEach((slot, i) => {
			const now = explodePose(slot, bursts[i], 0, pose());
			expect([now.x, now.y, now.z, now.scale]).toEqual([slot.x, slot.y, slot.z, slot.scale]);
		});
	});

	test('logo depois os cubos são arremessados para longe, girando', () => {
		const flying = slots.map((slot, i) => explodePose(slot, bursts[i], 400, pose()));
		const moved = flying.filter((p, i) => far(p, i) > 3).length;
		expect(moved).toBeGreaterThan(slots.length * 0.9);
		expect(flying.some((p) => p.rotX !== 0)).toBe(true);
	});

	test('os cubos se espalham para todos os lados, a partir do centro', () => {
		const at = slots.map((slot, i) => explodePose(slot, bursts[i], 300, pose()));
		const wentRight = (pick: (x: number) => boolean) => {
			const group = at.filter((_, i) => pick(slots[i].x));
			return group.filter((p, k) => p.x > slots.filter((s) => pick(s.x))[k].x).length / group.length;
		};
		expect(wentRight((x) => x > 6)).toBeGreaterThan(0.85);
		expect(wentRight((x) => x < -6)).toBeLessThan(0.15);
	});

	test('eles caem com a gravidade e somem antes da reconstrução', () => {
		const i = slots.findIndex((slot) => slot.x === 0 && slot.y === 0);
		expect(explodePose(slots[i], bursts[i], 1400, pose()).y).toBeLessThan(explodePose(slots[i], bursts[i], 500, pose()).y);
		expect(slots.every((slot, k) => explodePose(slot, bursts[k], 2200, pose()).scale === 0)).toBe(true);
		expect(slots.every((slot, k) => explodePose(slot, bursts[k], EXPLODE_MS, pose()).scale === 0)).toBe(true);
	});

	test('é determinística e não se perde com tempo inválido', () => {
		expect(burstFor(slots, mulberry32(11))).toEqual(bursts);
		const now = explodePose(slots[0], bursts[0], Number.NaN, pose());
		expect([now.x, now.y, now.z]).toEqual([slots[0].x, slots[0].y, slots[0].z]);
	});

	test('escreve em out e devolve o mesmo objeto', () => {
		const out = pose();
		expect(explodePose(slots[0], bursts[0], 500, out)).toBe(out);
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
