import { describe, expect, test } from 'vitest';
import { STOPS } from './content';
import { lampBoxes, LAMPS } from './lamps';
import { stopPose, viewFor } from './path';
import { EYE_H, inward, room, ROOMS, slotCenter, WALL_H, type PanelSlot } from './plan';
import type { Box } from './shell';

const ASPECTS = [0.45, 0.6, 1, 16 / 9, 2.2];
const EPS = 1e-9;

const low = (b: Box) => ({ x: b.x - b.w / 2, y: b.y - b.h / 2, z: b.z - b.d / 2 });
const high = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, z: b.z + b.d / 2 });

/** Uma grade de 5 × 5 pontos cobrindo a vaga, na face da parede. */
function panelPoints(s: PanelSlot) {
	const center = slotCenter(s);
	const normal = inward(s.side);
	const along = { x: Math.abs(normal.z), z: Math.abs(normal.x) };
	const steps = [-1, -0.5, 0, 0.5, 1];
	return steps.flatMap((u) =>
		steps.map((v) => ({
			x: center.x + (along.x * u * s.width) / 2,
			y: center.y + (v * s.height) / 2,
			z: center.z + (along.z * u * s.width) / 2
		}))
	);
}

describe('luminárias', () => {
	test('cada cômodo tem uma luz, dentro dele: com o sol e a luz ambiente são 8', () => {
		expect(LAMPS.map((lamp) => lamp.room).sort()).toEqual(ROOMS.map((r) => r.id).sort());
		for (const lamp of LAMPS) {
			const r = room(lamp.room);
			expect(lamp.x, lamp.room).toBeGreaterThan(r.x0);
			expect(lamp.x, lamp.room).toBeLessThan(r.x1);
			expect(lamp.z, lamp.room).toBeGreaterThan(r.z0);
			expect(lamp.z, lamp.room).toBeLessThan(r.z1);
		}
		expect(LAMPS.length + 2).toBeLessThanOrEqual(8);
	});

	test('toda luminária fica acima da cabeça de quem passa e não atravessa o teto', () => {
		const boxes = lampBoxes();
		expect(boxes.length).toBeGreaterThanOrEqual(LAMPS.length * 2);
		for (const b of boxes) {
			expect(low(b).y).toBeGreaterThanOrEqual(EYE_H + 0.3);
			expect(high(b).y).toBeLessThanOrEqual(WALL_H + EPS);
			expect(Math.min(b.w, b.h, b.d)).toBeGreaterThan(0);
		}
	});

	test('toda luminária tem uma parte acesa, no ponto de luz do cômodo', () => {
		const glowing = lampBoxes().filter((b) => b.glow);
		expect(glowing).toHaveLength(LAMPS.length);
		for (const lamp of LAMPS) {
			const near = glowing.filter(
				(b) => Math.hypot(b.x - lamp.x, b.y - lamp.y, b.z - lamp.z) < 0.4
			);
			expect(near, lamp.room).toHaveLength(1);
		}
	});

	test.each(ASPECTS)(
		'aspecto %f: nenhuma luminária fica entre uma parada e o seu painel',
		(aspect) => {
			const view = viewFor(aspect);
			const boxes = lampBoxes();
			const hidden = new Set<string>();
			STOPS.forEach((stop, index) => {
				if (!stop.slot) return;
				const eye = stopPose(index, view);
				for (const target of panelPoints(stop.slot)) {
					for (let i = 1; i < 200; i++) {
						const t = i / 200;
						const x = eye.x + (target.x - eye.x) * t;
						const y = eye.y + (target.y - eye.y) * t;
						const z = eye.z + (target.z - eye.z) * t;
						const blocked = boxes.some((b) => {
							const [a, c] = [low(b), high(b)];
							return x > a.x && x < c.x && y > a.y && y < c.y && z > a.z && z < c.z;
						});
						if (blocked) hidden.add(stop.id);
					}
				}
			});
			expect([...hidden]).toEqual([]);
		}
	);
});
