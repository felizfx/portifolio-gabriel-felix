import { describe, expect, test } from 'vitest';
import { morphSlot, SCATTER_RADIUS, type Pose } from './morph';
import type { Slot } from './types';

const a: Slot = { x: 1, y: 2, z: 3, r: 1, g: 0, b: 0, scale: 1, part: 'body' };
const b: Slot = { x: -4, y: 0, z: 1, r: 0, g: 1, b: 0.5, scale: 0, part: 'body' };
const pose = (): Pose => ({ x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, scale: 0, rotX: 0, rotY: 0 });
const asSlot = (s: Slot) => ({ x: s.x, y: s.y, z: s.z, r: s.r, g: s.g, b: s.b, scale: s.scale, rotX: 0, rotY: 0 });

describe('morphSlot', () => {
	test('em t=0 é exatamente a forma de origem, sem giro', () => {
		const out = morphSlot(a, b, 0, 5, pose());
		for (const [key, value] of Object.entries(asSlot(a))) expect(out[key as keyof Pose]).toBeCloseTo(value, 10);
	});

	test('em t=1 é exatamente a forma de destino, sem giro', () => {
		const out = morphSlot(a, b, 1, 5, pose());
		for (const [key, value] of Object.entries(asSlot(b))) expect(out[key as keyof Pose]).toBeCloseTo(value, 10);
	});

	test.each([
		[-1, 0],
		[2, 1],
		[Number.NaN, 0]
	])('t=%d é tratado como %d', (t, clamped) => {
		expect(morphSlot(a, b, t, 5, pose())).toEqual(morphSlot(a, b, clamped, 5, pose()));
	});

	test('no meio do caminho o cubo se dispersa e gira', () => {
		const out = morphSlot(a, a, 0.5, 5, pose());
		const distance = Math.hypot(out.x - a.x, out.y - a.y, out.z - a.z);
		expect(distance).toBeGreaterThan(0.5);
		expect(distance).toBeLessThanOrEqual(SCATTER_RADIUS);
		expect(Math.abs(out.rotX) + Math.abs(out.rotY)).toBeGreaterThan(0);
	});

	test('é determinístico, e cubos diferentes se dispersam diferente', () => {
		const one = morphSlot(a, b, 0.4, 5, pose());
		expect(morphSlot(a, b, 0.4, 5, pose())).toEqual(one);
		const other = morphSlot(a, b, 0.4, 6, pose());
		expect([other.x, other.y, other.z]).not.toEqual([one.x, one.y, one.z]);
	});

	test('escreve em out e devolve o mesmo objeto', () => {
		const out = pose();
		expect(morphSlot(a, b, 0.3, 1, out)).toBe(out);
	});
});
