import { expect, test } from 'vitest';
import { centeredScrollLeft } from './nav-scroll';

test('rola a barra para o link ficar no meio', () => {
	// barra de 200px; link de 60px começando em 300px → meio do link em 330 → rolar até 230
	expect(centeredScrollLeft(300, 60, 200)).toBe(230);
});

test('nunca rola para antes do início', () => {
	expect(centeredScrollLeft(10, 60, 200)).toBe(0);
});
