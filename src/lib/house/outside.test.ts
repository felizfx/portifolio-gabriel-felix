import { describe, expect, test } from 'vitest';
import { OUTSIDE, YARD } from './outside';
import { tourPose, viewFor } from './path';
import { ROOMS, WALL_T } from './plan';
import type { Box } from './shell';

const ASPECTS = [0.45, 0.6, 1, 16 / 9, 2.2];
const low = (b: Box) => ({ x: b.x - b.w / 2, y: b.y - b.h / 2, z: b.z - b.d / 2 });
const high = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, z: b.z + b.d / 2 });

describe('lado de fora', () => {
	test('nada do jardim entra na casa nem nas paredes dela', () => {
		const inside = OUTSIDE.filter((b) =>
			ROOMS.some(
				(r) =>
					low(b).x < r.x1 + WALL_T - 1e-9 &&
					high(b).x > r.x0 - WALL_T + 1e-9 &&
					low(b).z < r.z1 + WALL_T - 1e-9 &&
					high(b).z > r.z0 - WALL_T + 1e-9 &&
					low(b).y < 10
			)
		);
		expect(inside).toEqual([]);
	});

	test('tudo fica do chão para cima e tem volume', () => {
		for (const b of OUTSIDE) {
			expect(low(b).y).toBeGreaterThanOrEqual(0);
			expect(Math.min(b.w, b.h, b.d)).toBeGreaterThan(0);
		}
	});

	test.each(ASPECTS)(
		'aspecto %f: da calçada até a porta, nada mais alto que um degrau no caminho',
		(aspect) => {
			const view = viewFor(aspect);
			const solid = OUTSIDE.filter((b) => high(b).y > 0.1);
			const close = new Set<Box>();
			for (let i = 0; i <= 200; i++) {
				const { x, z } = tourPose(i / 200, view);
				for (const b of solid) {
					const dx = Math.max(low(b).x - x, 0, x - high(b).x);
					const dz = Math.max(low(b).z - z, 0, z - high(b).z);
					if (Math.hypot(dx, dz) < 0.4) close.add(b);
				}
			}
			expect([...close]).toEqual([]);
		}
	);

	test('o que ganha sombra de contato é só o que fica no chão perto da casa', () => {
		for (const b of YARD) {
			expect(OUTSIDE).toContain(b);
			expect(high(b).y).toBeLessThan(10);
			expect(Math.max(b.w, b.d)).toBeLessThan(4);
		}
		// só lanterna e nuvens acendem sozinhas
		expect(YARD.filter((b) => b.glow)).toHaveLength(1);
	});
});
