import { describe, expect, test } from 'vitest';
import { SHAPES } from './index';
import { MAT } from '../stations';
import type { ShapeId, Voxel } from '../types';

const ids = Object.keys(SHAPES) as ShapeId[];
const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
const span = (values: number[]) => Math.max(...values) - Math.min(...values) + 1;

describe.each(ids)('forma %s', (id) => {
	const voxels = SHAPES[id].voxels;

	test('tem entre 100 e 700 voxels', () => {
		expect(voxels.length).toBeGreaterThanOrEqual(100);
		expect(voxels.length).toBeLessThanOrEqual(700);
	});

	test('não tem dois voxels na mesma posição', () => {
		const keys = new Set(voxels.map((v) => `${v.x},${v.y},${v.z}`));
		expect(keys.size).toBe(voxels.length);
	});
});

describe('olho', () => {
	const voxels = SHAPES.eye.voxels;
	const byPart = (part: Voxel['part']) => voxels.filter((v) => v.part === part);

	test('tem todas as partes', () => {
		for (const part of ['frame', 'sclera', 'iris', 'pupil', 'glint'] as const) {
			expect(byPart(part).length, part).toBeGreaterThan(0);
		}
	});

	test('o brilho tem de 1 a 4 voxels', () => {
		const glint = byPart('glint').filter((v) => v.z === Math.max(...voxels.map((w) => w.z)));
		expect(glint.length).toBeGreaterThanOrEqual(1);
		expect(glint.length).toBeLessThanOrEqual(4);
	});

	test('é mais largo que alto', () => {
		expect(span(voxels.map((v) => v.x))).toBeGreaterThan(span(voxels.map((v) => v.y)));
	});

	test('é simétrico no eixo vertical, fora o brilho', () => {
		const at = new Map(voxels.map((v) => [`${v.x},${v.y},${v.z}`, v.part]));
		for (const v of voxels) {
			if (v.part === 'glint') continue;
			const mirrored = at.get(`${-v.x},${v.y},${v.z}`);
			expect(mirrored === v.part || mirrored === 'glint', JSON.stringify(v)).toBe(true);
		}
	});

	test('a esclera continua por baixo da íris, que fica em relevo na frente', () => {
		const irisZ = new Set(voxels.filter((v) => ['iris', 'pupil', 'glint'].includes(v.part)).map((v) => v.z));
		expect(irisZ.size).toBe(1);
		const [raised] = [...irisZ];
		const others = voxels.filter((v) => !['iris', 'pupil', 'glint'].includes(v.part));
		expect(Math.max(...others.map((v) => v.z))).toBeLessThan(raised);
		// sob o centro da íris há esclera nas duas camadas: mover a íris não abre buraco
		expect(others.filter((v) => v.x === 0 && v.y === 0 && v.part === 'sclera')).toHaveLength(2);
	});

	test('a íris vem primeiro na lista, depois a face da frente (prioridade no corte de cubos)', () => {
		expect(['iris', 'pupil', 'glint']).toContain(voxels[0].part);
		const firstBack = voxels.findIndex((v) => v.z < 0);
		const lastFront = voxels.findLastIndex((v) => v.z > 0);
		expect(firstBack).toBeGreaterThan(lastFront);
	});

	test('usa as cores do design', () => {
		const color = (part: Voxel['part']) => new Set(byPart(part).map((v) => v.color));
		expect(color('frame')).toEqual(new Set(['#992e2e']));
		expect(color('sclera')).toEqual(new Set(['#fbeee0']));
		expect(color('iris')).toEqual(new Set(['#661e1e']));
		expect(color('pupil')).toEqual(new Set(['#0d0a0a']));
		expect(color('glint')).toEqual(new Set(['#ffffff']));
	});
});

test('o olho está centrado na origem', () => {
	const voxels = SHAPES.eye.voxels;
	expect(Math.abs(mean(voxels.map((v) => v.x)))).toBeLessThan(0.6);
	expect(Math.abs(mean(voxels.map((v) => v.y)))).toBeLessThan(0.6);
});

describe.each(['laptop', 'stairs', 'stack', 'envelope'] as const)('objeto %s', (id) => {
	const voxels = SHAPES[id].voxels;

	test('é todo feito de "body"', () => {
		expect(voxels.every((v) => v.part === 'body')).toBe(true);
	});

	test('fica apoiado no chão ou acima dele', () => {
		expect(Math.min(...voxels.map((v) => v.y))).toBeGreaterThanOrEqual(0.5);
	});

	test('cabe em cima do tapete da estação', () => {
		expect(Math.max(...voxels.map((v) => Math.abs(v.x)))).toBeLessThanOrEqual(MAT.width / 2 - 1);
		expect(Math.max(...voxels.map((v) => Math.abs(v.z)))).toBeLessThanOrEqual(MAT.depth / 2 - 1);
	});
});

test('o notebook mostra </> na tela', () => {
	const screen = SHAPES.laptop.voxels.filter((v) => v.y > 2);
	expect(new Set(screen.map((v) => v.color)).size).toBeGreaterThanOrEqual(3);
});

test('a escada tem dois degraus, o atual mais alto e à direita', () => {
	const voxels = SHAPES.stairs.voxels;
	const top = (side: (x: number) => boolean) => Math.max(...voxels.filter((v) => side(v.x) && Math.abs(v.z) > 2).map((v) => v.y));
	expect(top((x) => x > 0)).toBeGreaterThan(top((x) => x < 0));
});
