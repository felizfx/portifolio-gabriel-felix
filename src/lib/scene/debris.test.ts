import { expect, test } from 'vitest';
import { debrisScale, heightField, stepDebris, type Debris } from './debris';

const piece = (over: Partial<Debris> = {}): Debris => ({
	x: 0, y: 10, z: 0, vx: 0, vy: 0, vz: 0, rotX: 0, rotY: 0, spin: 3, half: 0.5, resting: false, ...over
});
const flat = () => 0;
const run = (d: Debris, terrain: (x: number, z: number) => number, seconds: number, each?: (d: Debris) => void) => {
	for (let t = 0; t < seconds; t += 1 / 60) {
		stepDebris(d, 1 / 60, 30, terrain);
		each?.(d);
	}
	return d;
};

test('o cubo cai, nunca atravessa o chão e termina parado em cima dele', () => {
	let lowest = Infinity;
	const d = run(piece(), flat, 6, (p) => (lowest = Math.min(lowest, p.y)));
	expect(lowest).toBeGreaterThanOrEqual(0.5 - 1e-9);
	expect(d.resting).toBe(true);
	expect(d.y).toBeCloseTo(0.5);
	expect([d.vx, d.vy, d.vz]).toEqual([0, 0, 0]);
});

test('ele quica no chão, cada vez mais baixo', () => {
	const peaks: number[] = [];
	let previous = 10;
	let rising = false;
	run(piece(), flat, 6, (p) => {
		if (rising && p.y < previous) peaks.push(previous);
		rising = p.y > previous;
		previous = p.y;
	});
	expect(peaks.length).toBeGreaterThanOrEqual(1);
	expect(peaks[0]).toBeGreaterThan(1);
	expect(peaks[0]).toBeLessThan(10 * 0.5);
	for (let i = 1; i < peaks.length; i++) expect(peaks[i]).toBeLessThan(peaks[i - 1]);
});

test('o atrito no chão faz o cubo parar de deslizar', () => {
	const d = run(piece({ y: 2, vx: 8 }), flat, 8);
	expect(d.resting).toBe(true);
	expect(d.x).toBeGreaterThan(1);
	expect(d.x).toBeLessThan(40);
});

test('parado, o cubo deita reto no chão', () => {
	const d = run(piece({ rotX: 1.1, rotY: 0.4 }), flat, 6);
	expect(d.rotX % (Math.PI / 2)).toBeCloseTo(0);
});

test('cai em cima de um objeto e fica ali', () => {
	// uma mesa de altura 4 em volta da origem
	const table = (x: number, z: number) => (Math.abs(x) < 3 && Math.abs(z) < 3 ? 4 : 0);
	const d = run(piece(), table, 6);
	expect(d.resting).toBe(true);
	expect(d.y).toBeCloseTo(4.5);
});

test('bate na lateral de um objeto alto e volta, sem atravessar', () => {
	// uma parede alta a partir de x = 5
	const wall = (x: number) => (x >= 5 ? 20 : 0);
	let furthest = -Infinity;
	const d = run(piece({ y: 6, vx: 12 }), wall, 6, (p) => (furthest = Math.max(furthest, p.x)));
	expect(furthest).toBeLessThan(5);
	expect(d.x).toBeLessThan(5);
	expect(d.resting).toBe(true);
});

test('um passo de tempo inválido não estraga a posição', () => {
	const d = piece();
	stepDebris(d, Number.NaN, 30, flat);
	stepDebris(d, -1, 30, flat);
	expect([d.x, d.y, d.z]).toEqual([0, 10, 0]);
});

test('os cubos ficam inteiros no chão e encolhem no fim, antes da reconstrução', () => {
	expect(debrisScale(0, 3000)).toBe(1);
	expect(debrisScale(2400, 3000)).toBe(1);
	expect(debrisScale(2800, 3000)).toBeLessThan(1);
	expect(debrisScale(2800, 3000)).toBeGreaterThan(0);
	expect(debrisScale(3000, 3000)).toBe(0);
});

test('heightField: a altura do cenário é a do voxel mais alto de cada coluna', () => {
	const field = heightField(
		[
			{ x: 0.2, y: 1, z: 0.3, size: 0.5 },
			{ x: 0.4, y: 3, z: 0.1, size: 0.5 },
			{ x: 5.5, y: 2, z: 0.5, size: 1 }
		],
		() => -1
	);
	expect(field(0.5, 0.5)).toBeCloseTo(3.25); // topo do voxel mais alto da coluna
	expect(field(5.2, 0.9)).toBeCloseTo(2.5);
	expect(field(20, 20)).toBe(-1); // fora dos objetos vale o chão
});
