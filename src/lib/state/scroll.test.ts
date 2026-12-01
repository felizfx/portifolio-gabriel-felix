import { describe, expect, test } from 'vitest';
import { activeSection, pageProgress, sectionProgress } from './scroll';

const tops = [0, 1000, 2000];

describe('sectionProgress', () => {
	test.each([
		[0, { index: 0, t: 0 }],
		[500, { index: 0, t: 0.5 }],
		[1000, { index: 1, t: 0 }],
		[1500, { index: 1, t: 0.5 }]
	])('scrollY=%d', (scrollY, expected) => {
		expect(sectionProgress(scrollY, tops)).toEqual(expected);
	});

	test('além da última seção fica no fim do último trecho', () => {
		expect(sectionProgress(2000, tops)).toEqual({ index: 1, t: 1 });
		expect(sectionProgress(9999, tops)).toEqual({ index: 1, t: 1 });
	});

	test('rolagem negativa (elástico do Safari) fica no início', () => {
		expect(sectionProgress(-80, tops)).toEqual({ index: 0, t: 0 });
	});

	test.each([[[0]], [[]], [[500, 500]]])('topos degenerados %j não geram NaN', (degenerate) => {
		const result = sectionProgress(300, degenerate);
		expect(Number.isFinite(result.t)).toBe(true);
		expect(result.index).toBe(0);
	});

	test('scrollY inválido fica no início', () => {
		expect(sectionProgress(Number.NaN, tops)).toEqual({ index: 0, t: 0 });
	});
});

describe('activeSection', () => {
	test.each([
		[0, 0],
		[700, 1],
		[99999, 2],
		[-50, 0]
	])('scrollY=%d → seção %d', (scrollY, expected) => {
		expect(activeSection(scrollY, tops, 800)).toBe(expected);
	});

	test('sem seções devolve 0', () => {
		expect(activeSection(100, [], 800)).toBe(0);
	});
});

describe('pageProgress', () => {
	test.each([
		[0, 3000, 1000, 0],
		[1000, 3000, 1000, 0.5],
		[2000, 3000, 1000, 1],
		[5000, 3000, 1000, 1],
		[-100, 3000, 1000, 0],
		[0, 800, 800, 0]
	])('scrollY=%d altura=%d viewport=%d → %d', (scrollY, height, viewport, expected) => {
		expect(pageProgress(scrollY, height, viewport)).toBe(expected);
	});
});
