import { describe, expect, test } from 'vitest';
import { fxState, TYPE_HOLD_S, TYPE_SPEED, type Fx } from './fx';

describe('digitação (código na tela)', () => {
	const fx = (order: number): Fx => ({ kind: 'type', order, total: 40, off: '#000000' });

	test('os caracteres aparecem em ordem, um de cada vez', () => {
		expect(fxState(fx(0), 0.5 / TYPE_SPEED, false).light).toBe('cursor');
		expect(fxState(fx(0), 1.5 / TYPE_SPEED, false).light).toBe('on');
		expect(fxState(fx(10), 1.5 / TYPE_SPEED, false).light).toBe('off');
		expect(fxState(fx(10), 10.5 / TYPE_SPEED, false).light).toBe('cursor');
		expect(fxState(fx(10), 20 / TYPE_SPEED, false).light).toBe('on');
	});

	test('depois de escrever tudo, espera um pouco e recomeça', () => {
		const typed = 40 / TYPE_SPEED;
		expect(fxState(fx(39), typed + TYPE_HOLD_S / 2, false).light).toBe('on');
		expect(fxState(fx(39), typed + TYPE_HOLD_S + 0.5 / TYPE_SPEED, false).light).toBe('off');
		expect(fxState(fx(0), typed + TYPE_HOLD_S + 0.5 / TYPE_SPEED, false).light).toBe('cursor');
	});

	test('com animações pausadas o código aparece inteiro', () => {
		expect(fxState(fx(0), 0, true).light).toBe('on');
		expect(fxState(fx(39), 0, true).light).toBe('on');
	});
});

describe('luzes piscando', () => {
	const fx: Fx = { kind: 'blink', phase: 0, off: '#000000' };

	test('alternam entre acesa e apagada', () => {
		const states = new Set(Array.from({ length: 40 }, (_, i) => fxState(fx, i * 0.1, false).light));
		expect(states).toEqual(new Set(['on', 'off']));
	});

	test('luzes com fases diferentes não piscam juntas', () => {
		const other: Fx = { kind: 'blink', phase: 0.5, off: '#000000' };
		const differs = Array.from({ length: 40 }, (_, i) => i * 0.1).some(
			(t) => fxState(fx, t, false).light !== fxState(other, t, false).light
		);
		expect(differs).toBe(true);
	});

	test('pausadas, ficam acesas', () => {
		expect(fxState(fx, 123, true).light).toBe('on');
	});
});

describe('movimentos', () => {
	test('flutuar sobe e desce dentro do limite, e parado fica no lugar', () => {
		const fx: Fx = { kind: 'float', phase: 0, amount: 2 };
		const ys = Array.from({ length: 100 }, (_, i) => fxState(fx, i * 0.1, false).dy);
		expect(Math.max(...ys)).toBeGreaterThan(1);
		expect(Math.min(...ys)).toBeLessThan(-1);
		expect(Math.max(...ys.map(Math.abs))).toBeLessThanOrEqual(2);
		expect(fxState(fx, 5, true).dy).toBe(0);
	});

	test('a bandeira tremula mais na ponta do que junto ao mastro', () => {
		const amplitude = (reach: number) =>
			Math.max(...Array.from({ length: 100 }, (_, i) => Math.abs(fxState({ kind: 'wave', reach }, i * 0.05, false).dz)));
		expect(amplitude(0)).toBe(0);
		expect(amplitude(4)).toBeGreaterThan(amplitude(1));
	});

	test('o vapor sobe, some no alto e recomeça de baixo', () => {
		const fx: Fx = { kind: 'steam', phase: 0 };
		const a = fxState(fx, 0.2, false);
		const b = fxState(fx, 1.2, false);
		expect(b.dy).toBeGreaterThan(a.dy);
		const samples = Array.from({ length: 200 }, (_, i) => fxState(fx, i * 0.05, false));
		expect(Math.min(...samples.map((s) => s.scale))).toBeLessThan(0.1);
		expect(Math.max(...samples.map((s) => s.scale))).toBeGreaterThan(0.9);
		expect(Math.min(...samples.map((s) => s.dy))).toBeGreaterThanOrEqual(0);
	});

	test('nenhum efeito devolve número inválido', () => {
		const all: Fx[] = [
			{ kind: 'type', order: 1, total: 0, off: '#000000' },
			{ kind: 'blink', phase: 0, off: '#000000' },
			{ kind: 'float', phase: 0, amount: 1 },
			{ kind: 'wave', reach: 2 },
			{ kind: 'steam', phase: 0.3 }
		];
		for (const fx of all) {
			const state = fxState(fx, Number.NaN, false);
			for (const value of [state.dx, state.dy, state.dz, state.scale]) expect(Number.isFinite(value)).toBe(true);
		}
	});
});
