import { describe, expect, test } from 'vitest';
import {
	doorBetween,
	inward,
	OPENINGS,
	room,
	ROOMS,
	slot,
	slotCenter,
	slotDepth,
	SLOTS,
	walkable,
	WALL_H,
	WALL_T,
	type Opening,
	type Room,
	type RoomId,
	type Side
} from './plan';

/** A parede de um cômodo: em que eixo/linha está e de onde até onde vai. */
function wallOf(r: Room, side: Side) {
	if (side === 'n') return { axis: 'z', line: r.z0, start: r.x0, end: r.x1 };
	if (side === 's') return { axis: 'z', line: r.z1, start: r.x0, end: r.x1 };
	if (side === 'w') return { axis: 'x', line: r.x0, start: r.z0, end: r.z1 };
	return { axis: 'x', line: r.x1, start: r.z0, end: r.z1 };
}

const SIDES: Side[] = ['n', 's', 'w', 'e'];
const onWall = (o: Opening, r: Room, side: Side) => {
	const w = wallOf(r, side);
	return (
		o.axis === w.axis &&
		o.line === w.line &&
		o.center - o.width / 2 >= w.start &&
		o.center + o.width / 2 <= w.end
	);
};

describe('planta', () => {
	test('os cômodos não se sobrepõem', () => {
		for (const [i, a] of ROOMS.entries()) {
			for (const b of ROOMS.slice(i + 1)) {
				const x = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
				const z = Math.max(0, Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0));
				expect(x * z, `${a.id} × ${b.id}`).toBe(0);
			}
		}
	});

	test('toda porta fica numa parede compartilhada pelos dois cômodos, a 0.3 ou mais das pontas', () => {
		for (const door of OPENINGS.filter((o) => o.kind === 'door')) {
			for (const id of door.rooms) {
				if (id === 'fora') continue;
				const r = room(id);
				const side = SIDES.find((s) => onWall(door, r, s));
				expect(side, `${door.id} em ${id}`).toBeDefined();
				const w = wallOf(r, side!);
				expect(door.center - door.width / 2 - w.start).toBeGreaterThanOrEqual(0.3 - 1e-9);
				expect(w.end - (door.center + door.width / 2)).toBeGreaterThanOrEqual(0.3 - 1e-9);
			}
		}
	});

	test('toda janela fica num lado externo do seu cômodo', () => {
		for (const window of OPENINGS.filter((o) => o.kind === 'window')) {
			const [id, outside] = window.rooms;
			expect(outside).toBe('fora');
			const r = room(id);
			expect(
				SIDES.some((s) => onWall(window, r, s)),
				window.id
			).toBe(true);
			// logo do outro lado da parede não há cômodo nenhum
			const across = window.axis === 'x' ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2;
			const beyond = window.line + Math.sign(window.line - across) * 0.05;
			const x = window.axis === 'x' ? beyond : window.center;
			const z = window.axis === 'x' ? window.center : beyond;
			expect(ROOMS.some((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1)).toBe(false);
		}
	});

	test('dá para ir da rua até a varanda passando por todos os cômodos', () => {
		const path: (RoomId | 'fora')[] = [
			'fora',
			'entrada',
			'sala',
			'cozinha',
			'galeria',
			'escritorio',
			'varanda'
		];
		for (let i = 1; i < path.length; i++) {
			const door = doorBetween(path[i - 1], path[i]);
			expect(door?.kind, `${path[i - 1]} → ${path[i]}`).toBe('door');
			expect(doorBetween(path[i], path[i - 1])).toBe(door);
		}
		expect(doorBetween('entrada', 'varanda')).toBeNull();
	});

	test('nenhuma vaga de painel encosta em porta ou janela da mesma parede (folga 0.25) nem sai da parede', () => {
		for (const s of SLOTS) {
			const r = room(s.room);
			const w = wallOf(r, s.side);
			const from = s.center - s.width / 2;
			const to = s.center + s.width / 2;
			expect(from, s.id).toBeGreaterThanOrEqual(w.start + WALL_T);
			expect(to, s.id).toBeLessThanOrEqual(w.end - WALL_T);
			for (const o of OPENINGS.filter((o) => o.rooms.includes(s.room) && onWall(o, r, s.side))) {
				const gap = Math.max(o.center - o.width / 2 - to, from - (o.center + o.width / 2));
				expect(gap, `${s.id} × ${o.id}`).toBeGreaterThanOrEqual(0.25);
			}
		}
	});

	test('toda vaga cabe na altura: y − height/2 ≥ 0.25 e y + height/2 ≤ WALL_H − 0.15', () => {
		for (const s of SLOTS) {
			expect(s.y - s.height / 2, s.id).toBeGreaterThanOrEqual(0.25);
			expect(s.y + s.height / 2, s.id).toBeLessThanOrEqual(WALL_H - 0.15 + 1e-9);
		}
	});

	test('toda vaga tem largura ≤ 2.2 (cabe na tela de um celular em pé)', () => {
		for (const s of SLOTS) expect(s.width, s.id).toBeLessThanOrEqual(2.2);
	});

	test('slotCenter fica na face interna da parede e inward aponta para dentro', () => {
		const c = slotCenter(slot('sala-sobre'));
		expect(c).toEqual({ x: 0, y: 1.75, z: -10.4 });
		expect(inward('n')).toEqual({ x: 0, z: 1 });
		expect(inward('s')).toEqual({ x: 0, z: -1 });
		expect(inward('w')).toEqual({ x: 1, z: 0 });
		expect(inward('e')).toEqual({ x: -1, z: 0 });
		expect(slotCenter(slot('sala-fatos'))).toEqual({ x: 2.9, y: 1.6, z: -7.5 });
	});

	test('slotDepth é o tamanho do cômodo na direção em que a vaga olha', () => {
		expect(slotDepth(slot('sala-sobre'))).toBe(6);
		expect(slotDepth(slot('cozinha-curriculo'))).toBe(5);
		expect(slotDepth(slot('varanda-contato'))).toBe(6);
	});

	test('slot lança se a vaga não existe', () => {
		expect(() => slot('porao')).toThrow('porao');
	});

	test('walkable: centro da sala sim, dentro da parede não, meio da porta sim, quina do batente não', () => {
		expect(walkable(0, -7.5, 0.25)).toBe(true);
		expect(walkable(0, -4.5, 0.25)).toBe(false);
		expect(walkable(1.6, -4.5, 0.25)).toBe(true);
		expect(walkable(1.6 + 0.5, -4.5, 0.25)).toBe(false);
		expect(walkable(-0.6, 3, 0.25)).toBe(true);
	});

	test('walkable: a calçada respeita a margem e a fachada', () => {
		expect(walkable(0.8, 0.05, 0.25)).toBe(false); // dentro da parede da frente, ao lado da porta
		expect(walkable(-0.6, 3, 0.25)).toBe(true);
	});

	test('walkable: dá para entrar reto pela porta da frente, da calçada até dentro', () => {
		for (let i = 0; i <= 80; i++) {
			const z = 3 - i * 0.05;
			expect(walkable(-0.6, z, 0.25), `z=${z.toFixed(2)}`).toBe(true);
		}
	});
});
