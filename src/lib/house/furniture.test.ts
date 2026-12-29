import { describe, expect, test } from 'vitest';
import { STOPS } from './content';
import { FURNITURE, type Piece } from './furniture';
import { stopPose, tourPose, viewFor } from './path';
import {
	inward,
	OPENINGS,
	room,
	slotCenter,
	SLOTS,
	WALL_T,
	wallLine,
	type PanelSlot,
	type RoomId,
	type Side
} from './plan';

const ASPECTS = [0.45, 0.6, 1, 16 / 9, 2.2];
const EPS = 1e-9;

const low = (p: Piece) => ({
	x: p.x - p.w / 2,
	y: p.y - p.h / 2,
	z: p.z - p.d / 2
});
const high = (p: Piece) => ({
	x: p.x + p.w / 2,
	y: p.y + p.h / 2,
	z: p.z + p.d / 2
});
const inside = (p: Piece, x: number, y: number, z: number) => {
	const [a, b] = [low(p), high(p)];
	return x > a.x && x < b.x && y > a.y && y < b.y && z > a.z && z < b.z;
};

/** Se a caixa está na faixa de até `reach` metros da parede, cruzando o trecho `from..to` dela. */
function inFrontOf(p: Piece, id: RoomId, side: Side, from: number, to: number, reach: number) {
	const { axis, line } = wallLine(room(id), side);
	const [a, b] = [low(p), high(p)];
	const [along, across] =
		axis === 'z'
			? [
					[a.x, b.x],
					[a.z, b.z]
				]
			: [
					[a.z, b.z],
					[a.x, b.x]
				];
	const gap = Math.min(Math.abs(across[0] - line), Math.abs(across[1] - line)) - WALL_T;
	return p.room === id && gap < reach && along[0] < to - EPS && along[1] > from + EPS;
}

/** Centro e quatro cantos da vaga, um pouco para fora da parede. */
function panelPoints(s: PanelSlot) {
	const center = slotCenter(s);
	const normal = inward(s.side);
	const along = { x: Math.abs(normal.z), z: Math.abs(normal.x) };
	const corners = [-1, 1].flatMap((u) =>
		[-1, 1].map((v) => ({
			x: center.x + (along.x * u * s.width) / 2,
			y: center.y + (v * s.height) / 2,
			z: center.z + (along.z * u * s.width) / 2
		}))
	);
	return [center, ...corners];
}

describe('móveis', () => {
	test('cada cômodo tem os móveis combinados', () => {
		const expected: Record<RoomId, string[]> = {
			entrada: ['tapete', 'cabideiro', 'aparador'],
			sala: ['sofa', 'tapete', 'mesa-centro', 'abajur', 'estante', 'tv'],
			cozinha: ['bancada', 'fogao', 'geladeira', 'pia'],
			galeria: ['banco'],
			escritorio: ['mesa', 'cadeira', 'notebook'],
			varanda: ['banco', 'vaso']
		};
		for (const [id, names] of Object.entries(expected)) {
			const found = FURNITURE.filter((p) => p.room === id).map((p) => p.name.split('/')[0]);
			expect(found, id).toEqual(expect.arrayContaining(names));
		}
	});

	test('todo móvel fica dentro do seu cômodo, do chão para cima', () => {
		const outside = FURNITURE.filter((p) => {
			const r = room(p.room);
			const [a, b] = [low(p), high(p)];
			return (
				a.x < r.x0 + WALL_T - EPS ||
				b.x > r.x1 - WALL_T + EPS ||
				a.z < r.z0 + WALL_T - EPS ||
				b.z > r.z1 - WALL_T + EPS ||
				a.y < -EPS ||
				Math.min(p.w, p.h, p.d) <= 0
			);
		});
		expect(outside).toEqual([]);
	});

	test('nenhum móvel tapa um painel', () => {
		for (const s of SLOTS) {
			const [from, to] = [s.center - s.width / 2, s.center + s.width / 2];
			const covering = FURNITURE.filter(
				(p) => inFrontOf(p, s.room, s.side, from, to, 0.9) && high(p).y > s.y - s.height / 2 + EPS
			);
			expect(covering, s.id).toEqual([]);
		}
	});

	test('nenhum móvel passa do peitoril na frente de uma janela', () => {
		for (const o of OPENINGS.filter((o) => o.kind === 'window')) {
			const id = o.rooms[0] as RoomId;
			const side = (['n', 's', 'w', 'e'] as const).find((side) => {
				const wall = wallLine(room(id), side);
				return wall.axis === o.axis && wall.line === o.line;
			})!;
			const [from, to] = [o.center - o.width / 2, o.center + o.width / 2];
			const covering = FURNITURE.filter(
				(p) => inFrontOf(p, id, side, from, to, 0.6) && high(p).y > o.y0 + EPS
			);
			expect(covering, o.id).toEqual([]);
		}
	});

	test.each(ASPECTS)('aspecto %f: a câmera nunca passa a menos de 0.4 m de um móvel', (aspect) => {
		const view = viewFor(aspect);
		// tapetes ficam no chão e podem ser pisados
		const solid = FURNITURE.filter((p) => high(p).y > 0.05);
		const close = new Set<string>();
		for (let i = 0; i <= (STOPS.length - 1) * 200; i++) {
			const { x, z } = tourPose(i * 0.005, view);
			for (const p of solid) {
				const dx = Math.max(low(p).x - x, 0, x - high(p).x);
				const dz = Math.max(low(p).z - z, 0, z - high(p).z);
				if (Math.hypot(dx, dz) < 0.4) close.add(`${p.room} ${p.name}`);
			}
		}
		expect([...close]).toEqual([]);
	});

	test.each(ASPECTS)(
		'aspecto %f: de cada parada dá para ver o painel inteiro, sem móvel na frente',
		(aspect) => {
			const view = viewFor(aspect);
			const hidden = new Set<string>();
			STOPS.forEach((stop, index) => {
				if (!stop.slot) return;
				const eye = stopPose(index, view);
				for (const target of panelPoints(stop.slot)) {
					for (let i = 1; i <= 20; i++) {
						const t = i / 20;
						const x = eye.x + (target.x - eye.x) * t;
						const y = eye.y + (target.y - eye.y) * t;
						const z = eye.z + (target.z - eye.z) * t;
						for (const p of FURNITURE) {
							if (inside(p, x, y, z)) hidden.add(`${stop.id}: ${p.name}`);
						}
					}
				}
			});
			expect([...hidden]).toEqual([]);
		}
	);
});
