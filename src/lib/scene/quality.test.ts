import { expect, test } from 'vitest';
import { maxPixelRatio, supportsWebGL, voxelBudget } from './quality';

test.each([
	[390, 320],
	[767, 320],
	[768, 640],
	[1440, 640]
])('orçamento de cubos para largura %d é %d', (width, expected) => {
	expect(voxelBudget(width)).toBe(expected);
});

test('limite de pixel ratio é menor no celular', () => {
	expect(maxPixelRatio(390)).toBe(1.5);
	expect(maxPixelRatio(1440)).toBe(2);
});

test('sem document, supportsWebGL devolve false sem lançar', () => {
	expect(supportsWebGL()).toBe(false);
});
