import { describe, expect, test } from 'vitest';
import { BLINK_MS, blinkClosed, isDoubleBlink, lidCovers, nextBlinkDelay } from './blink';

describe('agenda de piscadas', () => {
	test('o intervalo fica entre 3 e 6 segundos', () => {
		expect(nextBlinkDelay(() => 0)).toBe(3000);
		expect(nextBlinkDelay(() => 0.999999)).toBeLessThan(6000);
		expect(nextBlinkDelay(() => 0.5)).toBe(4500);
	});

	test('pisca duas vezes em 20% dos casos', () => {
		expect(isDoubleBlink(() => 0.19)).toBe(true);
		expect(isDoubleBlink(() => 0.2)).toBe(false);
	});
});

describe('blinkClosed', () => {
	test('abre, fecha no meio e abre de novo', () => {
		expect(blinkClosed(0)).toBe(0);
		expect(blinkClosed(BLINK_MS / 2)).toBe(1);
		expect(blinkClosed(BLINK_MS)).toBe(0);
		expect(blinkClosed(BLINK_MS / 4)).toBeGreaterThan(0);
		expect(blinkClosed(BLINK_MS / 4)).toBeLessThan(1);
	});

	test('fora da piscada o olho está aberto', () => {
		expect(blinkClosed(-5)).toBe(0);
		expect(blinkClosed(BLINK_MS + 1)).toBe(0);
		expect(blinkClosed(Number.NaN)).toBe(0);
	});
});

describe('lidCovers', () => {
	const rows = [-4, -3, -2, -1, 0, 1, 2, 3, 4];

	test('aberto não cobre nada', () => {
		expect(rows.some((y) => lidCovers(y, 4, 0))).toBe(false);
	});

	test('fechado cobre tudo', () => {
		expect(rows.every((y) => lidCovers(y, 4, 1))).toBe(true);
	});

	test('as pálpebras fecham de cima e de baixo para o meio', () => {
		expect(lidCovers(3.5, 4, 0.5)).toBe(true);
		expect(lidCovers(-3.5, 4, 0.5)).toBe(true);
		expect(lidCovers(0, 4, 0.5)).toBe(false);
	});
});
