import { describe, expect, test } from 'vitest';
import { GAZE_MAX, gazeOffset, idleGaze, pointerToNdc } from './gaze';

describe('gazeOffset', () => {
	test('ponteiro no centro: olhar no centro', () => {
		expect(gazeOffset(0, 0)).toEqual({ dx: 0, dy: 0 });
	});

	test('ponteiro na borda direita: deslocamento máximo', () => {
		expect(gazeOffset(1, 0).dx).toBeCloseTo(GAZE_MAX, 10);
		expect(gazeOffset(0, -1).dy).toBeCloseTo(-GAZE_MAX, 10);
	});

	test('nunca passa do máximo, mesmo com entrada fora de -1..1', () => {
		for (const [x, y] of [[5, 5], [1, 1], [-9, 0.3]]) {
			const { dx, dy } = gazeOffset(x, y);
			expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(GAZE_MAX + 1e-9);
		}
	});

	test('entrada inválida vira centro', () => {
		expect(gazeOffset(Number.NaN, 0)).toEqual({ dx: 0, dy: 0 });
		expect(gazeOffset(0, Number.POSITIVE_INFINITY)).toEqual({ dx: 0, dy: 0 });
	});
});

describe('idleGaze', () => {
	test('fica dentro do limite e se move suavemente', () => {
		for (let i = 0; i < 100; i++) {
			const t = i * 137;
			const now = idleGaze(t);
			const next = idleGaze(t + 16);
			expect(Math.hypot(now.dx, now.dy)).toBeLessThanOrEqual(GAZE_MAX);
			expect(Math.hypot(next.dx - now.dx, next.dy - now.dy)).toBeLessThan(0.1);
		}
	});

	test('de fato passeia', () => {
		const a = idleGaze(0);
		const b = idleGaze(2500);
		expect(Math.hypot(a.dx - b.dx, a.dy - b.dy)).toBeGreaterThan(0.1);
	});
});

describe('pointerToNdc', () => {
	test('converte a posição do ponteiro para as coordenadas da câmera, sem descontos', () => {
		expect(pointerToNdc(500, 400, 1000, 800)).toEqual({ x: 0, y: 0 });
		expect(pointerToNdc(0, 0, 1000, 800)).toEqual({ x: -1, y: 1 });
		expect(pointerToNdc(1000, 800, 1000, 800)).toEqual({ x: 1, y: -1 });
	});

	test('com o ponteiro em cima do olho, a diferença é zero: ele olha para a frente', () => {
		// o olho aparece em 70% da largura; o ponteiro está exatamente ali
		const eyeNdcX = 0.4;
		const pointer = pointerToNdc(700, 400, 1000, 800);
		expect(pointer.x - eyeNdcX).toBeCloseTo(0, 10);
	});

	test('janela sem tamanho não gera número inválido', () => {
		expect(pointerToNdc(10, 10, 0, 0)).toEqual({ x: 0, y: 0 });
	});
});
