import { expect, test } from 'vitest';
import { maxPixelRatio, supportsWebGL } from './quality';

test('limite de pixel ratio é menor no celular', () => {
	expect(maxPixelRatio(390)).toBe(1.5);
	expect(maxPixelRatio(1440)).toBe(2);
});

test('sem document, supportsWebGL devolve false sem lançar', () => {
	expect(supportsWebGL()).toBe(false);
});
