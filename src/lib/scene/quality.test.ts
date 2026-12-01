import { expect, test } from 'vitest';
import { sceneQuality, supportsWebGL } from './quality';

test('no celular a cena é mais leve: sem sombras, cubos simples, menos partículas', () => {
	const phone = sceneQuality(390);
	const desktop = sceneQuality(1440);
	expect(phone).toEqual({ maxDpr: 1.5, shadows: false, bevel: false, particles: 150 });
	expect(desktop).toEqual({ maxDpr: 2, shadows: true, bevel: true, particles: 420 });
	expect(sceneQuality(767)).toEqual(phone);
	expect(sceneQuality(768)).toEqual(desktop);
});

test('sem document, supportsWebGL devolve false sem lançar', () => {
	expect(supportsWebGL()).toBe(false);
});
