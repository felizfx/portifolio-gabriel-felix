import { describe, expect, test } from 'vitest';
import { SECTION_SHAPES, SHAPES } from './index';
import type { ShapeId, Voxel } from '../types';

const ids = Object.keys(SHAPES) as ShapeId[];
const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
const span = (values: number[]) => Math.max(...values) - Math.min(...values) + 1;

describe.each(ids)('forma %s', (id) => {
	const voxels = SHAPES[id].voxels;

	test('tem entre 150 e 640 voxels', () => {
		expect(voxels.length).toBeGreaterThanOrEqual(150);
		expect(voxels.length).toBeLessThanOrEqual(640);
	});

	test('está centrada na origem', () => {
		expect(Math.abs(mean(voxels.map((v) => v.x)))).toBeLessThan(0.6);
		expect(Math.abs(mean(voxels.map((v) => v.y)))).toBeLessThan(0.6);
	});

	test('cabe em 24 × 16 × 8', () => {
		expect(span(voxels.map((v) => v.x))).toBeLessThanOrEqual(24);
		expect(span(voxels.map((v) => v.y))).toBeLessThanOrEqual(16);
		expect(span(voxels.map((v) => v.z))).toBeLessThanOrEqual(8);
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

	test('usa as cores do design', () => {
		const color = (part: Voxel['part']) => new Set(byPart(part).map((v) => v.color));
		expect(color('frame')).toEqual(new Set(['#992e2e']));
		expect(color('sclera')).toEqual(new Set(['#fbeee0']));
		expect(color('iris')).toEqual(new Set(['#661e1e']));
		expect(color('pupil')).toEqual(new Set(['#0d0a0a']));
		expect(color('glint')).toEqual(new Set(['#ffffff']));
	});
});

test.each(['code', 'stairs', 'cube'] as const)('%s é toda feita de "body"', (id) => {
	expect(SHAPES[id].voxels.every((v) => v.part === 'body')).toBe(true);
});

test('a ordem das formas por seção é olho, código, escada, cubo, olho', () => {
	expect(SECTION_SHAPES).toEqual(['eye', 'code', 'stairs', 'cube', 'eye']);
});
