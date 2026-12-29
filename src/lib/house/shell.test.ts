import { describe, expect, test } from 'vitest';
import { PLASTER, RED_500, RED_700, WOOD_DARK } from './colors';
import {
	doorBetween,
	DOOR_H,
	OPENINGS,
	PARAPET_H,
	room,
	ROOMS,
	SLOTS,
	WALL_H,
	WALL_T,
	type Room,
	type Side
} from './plan';
import { frontDoorLeaf, ROOF_BASE, roofs, shellBoxes, slab, type Box } from './shell';

const boxes = shellBoxes();
/** Rodapé e batente são enfeite: não contam como parede. */
const isTrim = (b: Box) => b.h <= 0.1 + 1e-9 || Math.min(b.w, b.d) <= 0.06 + 1e-9;
const solid = boxes.filter((b) => !isTrim(b));
const inside = (b: Box, x: number, y: number, z: number) =>
	Math.abs(x - b.x) <= b.w / 2 + 1e-9 &&
	Math.abs(y - b.y) <= b.h / 2 + 1e-9 &&
	Math.abs(z - b.z) <= b.d / 2 + 1e-9;
const at = (x: number, y: number, z: number, list = solid) =>
	list.filter((b) => inside(b, x, y, z));

const SIDES: Side[] = ['n', 's', 'w', 'e'];
const closed = ROOMS.filter((r) => !r.open);

/** Ponto a `along` da parede, `depth` para dentro do cômodo (negativo = para fora). */
function point(r: Room, side: Side, along: number, depth: number) {
	if (side === 'n') return { x: along, z: r.z0 + depth };
	if (side === 's') return { x: along, z: r.z1 - depth };
	if (side === 'w') return { x: r.x0 + depth, z: along };
	return { x: r.x1 - depth, z: along };
}
const range = (r: Room, side: Side) => (side === 'n' || side === 's' ? [r.x0, r.x1] : [r.z0, r.z1]);
const line = (r: Room, side: Side) => ({ n: r.z0, s: r.z1, w: r.x0, e: r.x1 })[side];
const isOpen = (r: Room, side: Side, along: number, y: number) =>
	OPENINGS.some(
		(o) =>
			o.rooms.includes(r.id) &&
			o.axis === (side === 'n' || side === 's' ? 'z' : 'x') &&
			o.line === line(r, side) &&
			Math.abs(along - o.center) < o.width / 2 &&
			y > o.y0 &&
			y < o.y1
	);
const isOutside = (x: number, z: number) =>
	!ROOMS.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);

/** Amostras a cada 0.1 m, deslocadas para não cair em cima da borda de um vão. */
function samples(r: Room, side: Side) {
	const [start, end] = range(r, side);
	const out: number[] = [];
	for (let a = start + 0.025; a < end; a += 0.1) out.push(a);
	return out;
}

describe('casca', () => {
	test('há parede em todo ponto do contorno que não é vão, e nenhum vão está tapado', () => {
		for (const r of closed) {
			for (const side of SIDES) {
				for (const along of samples(r, side)) {
					for (const y of [0.5, 1.5, 2.5]) {
						const p = point(r, side, along, 0.05);
						expect(at(p.x, y, p.z).length > 0, `${r.id} ${side} ${along.toFixed(3)} y=${y}`).toBe(
							!isOpen(r, side, along, y)
						);
					}
				}
			}
		}
	});

	test('os lados de fora têm uma segunda laje vermelha escura, com os mesmos vãos', () => {
		for (const r of closed) {
			for (const side of SIDES) {
				for (const along of samples(r, side)) {
					const p = point(r, side, along, -0.05);
					if (!isOutside(p.x, p.z)) continue;
					for (const y of [0.5, 1.5, 2.5]) {
						const found = at(p.x, y, p.z);
						const label = `${r.id} ${side} ${along.toFixed(3)} y=${y}`;
						expect(found.length > 0, label).toBe(!isOpen(r, side, along, y));
						for (const b of found) expect(b.color, label).toBe(RED_700);
					}
				}
			}
		}
	});

	test('a parede de destaque de cada cômodo é vermelha e as outras são creme', () => {
		for (const r of closed) {
			for (const side of SIDES) {
				const [start, end] = range(r, side);
				const p = point(r, side, (start + end) / 2, 0.05);
				const found = at(p.x, 2.5, p.z);
				expect(
					found.map((b) => b.color),
					`${r.id} ${side}`
				).toEqual([side === r.accent ? RED_500 : PLASTER]);
			}
		}
	});

	test('a varanda não tem teto e tem parapeito a norte e a leste', () => {
		const v = room('varanda');
		const cx = (v.x0 + v.x1) / 2;
		const cz = (v.z0 + v.z1) / 2;
		expect(at(cx, WALL_H + 0.05, cz, boxes)).toEqual([]);
		for (const side of ['n', 'e'] as Side[]) {
			const [start, end] = range(v, side);
			const p = point(v, side, (start + end) / 2, 0.05);
			expect(at(p.x, PARAPET_H - 0.05, p.z)).toHaveLength(1);
			expect(at(p.x, PARAPET_H + 0.05, p.z)).toEqual([]);
		}
		expect(at(v.x0 + 0.05, 2.5, cz).map((b) => b.color)).toEqual([RED_500]);
	});

	test('todo cômodo fechado tem teto', () => {
		for (const r of closed) {
			const found = at((r.x0 + r.x1) / 2, WALL_H + 0.05, (r.z0 + r.z1) / 2);
			expect(
				found.map((b) => b.color),
				r.id
			).toEqual([PLASTER]);
		}
	});

	test('rodapé e batente são de madeira escura e não atravessam as portas', () => {
		const trim = boxes.filter(isTrim);
		expect(trim.length).toBeGreaterThan(0);
		for (const b of trim) expect(b.color).toBe(WOOD_DARK);
		for (const door of OPENINGS.filter((o) => o.kind === 'door')) {
			for (const offset of [-door.width / 2 + 0.01, 0, door.width / 2 - 0.01]) {
				for (const depth of [-0.11, -0.05, 0.05, 0.11]) {
					for (const y of [0.05, 1.5, door.y1 - 0.01]) {
						const along = door.center + offset;
						const x = door.axis === 'z' ? along : door.line + depth;
						const z = door.axis === 'z' ? door.line + depth : along;
						expect(at(x, y, z, boxes), `${door.id} ${along} y=${y}`).toEqual([]);
					}
				}
			}
		}
	});

	test('cada porta tem batente dos dois lados do vão e travessa por cima, nas duas faces', () => {
		const trim = boxes.filter(isTrim);
		for (const door of OPENINGS.filter((o) => o.kind === 'door')) {
			const [a, b] = [door.center - door.width / 2, door.center + door.width / 2];
			// ponto a `along` ao longo da parede e `across` atravessado nela, como [x, z]
			const spot = (along: number, across: number): [number, number] =>
				door.axis === 'z' ? [along, across] : [across, along];
			for (const face of [-1, 1]) {
				// deste lado não há parede se ele der para a varanda; senão, o batente salta além da face
				const [nearX, nearZ] = spot(door.center, door.line + face * 0.05);
				const open = ROOMS.some(
					(r) => r.open && nearX > r.x0 && nearX < r.x1 && nearZ > r.z0 && nearZ < r.z1
				);
				const depth = door.line + face * (open ? 0.01 : WALL_T + 0.01);
				const probe = (along: number, y: number) => {
					const [x, z] = spot(along, depth);
					const found = at(x, y, z, trim);
					const label = `${door.id} face=${face} ${along.toFixed(3)} y=${y}`;
					expect(
						found.map((box) => box.color),
						label
					).toContain(WOOD_DARK);
				};
				for (const y of [0.05, 1.5, door.y1 - 0.05]) {
					probe(a - 0.03, y);
					probe(b + 0.03, y);
				}
				for (const along of [a - 0.03, door.center, b + 0.03]) probe(along, door.y1 + 0.03);
			}
		}
	});

	test('a face de dentro das paredes tem rodapé, menos onde há porta', () => {
		let checked = 0;
		for (const r of closed) {
			for (const side of SIDES) {
				const [start, end] = range(r, side);
				for (const along of samples(r, side)) {
					// fora das quinas, onde o rodapé da outra parede também passaria
					if (along < start + 0.15 || along > end - 0.15) continue;
					const nearDoor = OPENINGS.some(
						(o) =>
							o.kind === 'door' &&
							o.rooms.includes(r.id) &&
							o.axis === (side === 'n' || side === 's' ? 'z' : 'x') &&
							o.line === line(r, side) &&
							Math.abs(along - o.center) < o.width / 2 + 0.07
					);
					if (nearDoor) continue;
					const p = point(r, side, along, WALL_T + 0.01);
					const found = at(p.x, 0.05, p.z, boxes);
					expect(
						found.map((b) => b.color),
						`${r.id} ${side} ${along.toFixed(3)}`
					).toEqual([WOOD_DARK]);
					checked++;
				}
			}
		}
		expect(checked).toBeGreaterThan(100);
	});

	test('um vão que passa da ponta da laje é recortado no trecho que cai dentro dela', () => {
		const opening = {
			...OPENINGS.find((o) => o.kind === 'window')!,
			center: 0,
			width: 1,
			y0: 1,
			y1: 2
		};
		// a laje vai de 0 a 2 e o vão de -0.5 a 0.5: sobram parede cheia, peitoril e verga
		const pieces = slab('z', [0, 2], [0, WALL_T], [opening], PLASTER);
		for (const y of [0.5, 2.5]) expect(at(0.25, y, 0.05, pieces)).toHaveLength(1);
		expect(at(0.25, 1.5, 0.05, pieces)).toEqual([]);
		expect(at(1, 1.5, 0.05, pieces)).toHaveLength(1);
		// nada sai da laje
		for (const b of pieces) {
			expect(b.x - b.w / 2).toBeGreaterThanOrEqual(-1e-9);
			expect(b.x + b.w / 2).toBeLessThanOrEqual(2 + 1e-9);
		}
		// vão que só encosta na ponta não gera lasca
		expect(slab('z', [0.5, 2], [0, WALL_T], [opening], PLASTER)).toHaveLength(1);
	});

	test('nenhuma caixa tem dimensão nula ou negativa', () => {
		for (const b of boxes) expect(Math.min(b.w, b.h, b.d)).toBeGreaterThan(0.001);
	});

	test('por fora, a parede vermelha escura sobe até a base do telhado e cobre a borda do teto', () => {
		for (const r of closed) {
			for (const side of SIDES) {
				for (const along of samples(r, side)) {
					const p = point(r, side, along, -0.05);
					if (!isOutside(p.x, p.z)) continue;
					const found = at(p.x, ROOF_BASE - 0.02, p.z);
					const label = `${r.id} ${side} ${along.toFixed(3)}`;
					expect(found.length, label).toBeGreaterThan(0);
					for (const b of found) expect(b.color, label).toBe(RED_700);
				}
			}
		}
	});

	test('toda janela tem caixilho e peitoril, e o vidro fica livre', () => {
		for (const o of OPENINGS.filter((o) => o.kind === 'window')) {
			const spot = (along: number, y: number, across = 0) =>
				o.axis === 'z'
					? at(along, y, o.line + across, boxes)
					: at(o.line + across, y, along, boxes);
			const [a, b] = [o.center - o.width / 2, o.center + o.width / 2];
			const middle = (o.y0 + o.y1) / 2;
			// a moldura acompanha as quatro bordas do vão
			expect(spot(a + 0.01, middle), o.id).toHaveLength(1);
			expect(spot(b - 0.01, middle), o.id).toHaveLength(1);
			expect(spot(o.center + 0.2, o.y0 + 0.01), o.id).toHaveLength(1);
			expect(spot(o.center + 0.2, o.y1 - 0.01), o.id).toHaveLength(1);
			// no meio de cada um dos quatro vidros não há nada
			for (const along of [(a + o.center) / 2, (b + o.center) / 2]) {
				for (const y of [o.y0 + 0.25, o.y1 - 0.15]) expect(spot(along, y), o.id).toEqual([]);
			}
			// o peitoril salta para dentro do cômodo, logo abaixo do vão
			const r = room(o.rooms[0]);
			const inside = Math.sign((o.axis === 'z' ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2) - o.line);
			expect(spot(o.center, o.y0 - 0.01, inside * (WALL_T + 0.03)), o.id).toHaveLength(1);
		}
	});

	test('as vigas ficam sob o teto de cada cômodo fechado, acima das portas e de todo painel', () => {
		const beams = boxes.filter(
			(b) => b.color === WOOD_DARK && Math.abs(b.y + b.h / 2 - WALL_H) < 1e-9 && b.h > 0.1
		);
		const highestPanel = Math.max(...SLOTS.map((s) => s.y + s.height / 2));
		for (const r of closed) {
			const mine = beams.filter((b) => b.z > r.z0 && b.z < r.z1 && b.x > r.x0 && b.x < r.x1);
			expect(mine.length, r.id).toBeGreaterThan(0);
			for (const b of mine) {
				expect(b.y - b.h / 2, r.id).toBeGreaterThan(DOOR_H);
				expect(b.y - b.h / 2, r.id).toBeGreaterThanOrEqual(highestPanel);
				// de parede a parede, sem entrar nelas
				expect(b.x - b.w / 2, r.id).toBeCloseTo(r.x0 + WALL_T, 9);
				expect(b.x + b.w / 2, r.id).toBeCloseTo(r.x1 - WALL_T, 9);
			}
		}
		const v = room('varanda');
		expect(beams.filter((b) => b.z > v.z0 && b.z < v.z1)).toEqual([]);
	});
});

describe('telhado e porta da frente', () => {
	test('o telhado cobre todos os cômodos fechados e deixa a varanda a céu aberto', () => {
		const covers = (x: number, z: number) =>
			roofs().some((roof) => x >= roof.x0 && x <= roof.x1 && z >= roof.z0 && z <= roof.z1);
		for (const r of closed) {
			for (const x of [r.x0, r.x1]) {
				for (const z of [r.z0, r.z1]) expect(covers(x, z), r.id).toBe(true);
			}
		}
		const v = room('varanda');
		expect(covers((v.x0 + v.x1) / 2, (v.z0 + v.z1) / 2)).toBe(false);
		for (const roof of roofs()) {
			expect(roof.rise).toBeGreaterThan(0);
			expect(roof.tuck).toBeGreaterThanOrEqual(0);
		}
	});

	test('a empena da entrada dá para a rua e a cumeeira dela morre na água do telhado dos fundos', () => {
		const [front, rear] = roofs();
		const entrada = room('entrada');
		expect(front).toMatchObject({ ridge: 'z', z1: entrada.z1, x0: entrada.x0, x1: entrada.x1 });
		expect(rear.ridge).toBe('x');
		// a `tuck` metros para dentro, a água dos fundos já subiu até a altura da cumeeira da frente
		const slope = rear.rise / ((rear.z1 - rear.z0) / 2);
		expect(front.tuck * slope).toBeCloseTo(front.rise, 9);
	});

	test('a folha da porta da frente cabe no vão e gira no batente leste', () => {
		const door = doorBetween('fora', 'entrada')!;
		const { hinge, boxes: leaf } = frontDoorLeaf();
		expect(hinge).toEqual({ x: door.center + door.width / 2, z: door.line });
		const [slab] = leaf;
		// fechada, a folha tapa o vão quase todo, sem encostar no chão nem na travessa
		expect(slab.w).toBeGreaterThan(door.width - 0.03);
		expect(slab.h).toBeGreaterThan(door.y1 - 0.03);
		for (const b of leaf) {
			expect(b.x - b.w / 2).toBeGreaterThanOrEqual(-door.width);
			expect(b.x + b.w / 2).toBeLessThanOrEqual(0);
			expect(b.y - b.h / 2).toBeGreaterThan(0);
			expect(b.y + b.h / 2).toBeLessThan(door.y1);
			// mais fina que a parede: aberta ou fechada, não sai do batente
			expect(Math.abs(b.z) + b.d / 2).toBeLessThan(WALL_T);
		}
	});
});
