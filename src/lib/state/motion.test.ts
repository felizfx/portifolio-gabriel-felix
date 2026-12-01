import { afterEach, describe, expect, test, vi } from 'vitest';
import { motion, resolveMotion, toggleMotion } from './motion.svelte';

describe('resolveMotion', () => {
	test.each([
		['on', true, true],
		['off', false, false],
		[null, true, false],
		[null, false, true],
		['lixo', false, true]
	])('salvo=%j, prefere reduzir=%j → %j', (stored, prefersReduced, expected) => {
		expect(resolveMotion(stored, prefersReduced)).toBe(expected);
	});
});

describe('toggleMotion', () => {
	afterEach(() => vi.unstubAllGlobals());

	test('inverte e grava a escolha', () => {
		const setItem = vi.fn();
		vi.stubGlobal('localStorage', { setItem, getItem: () => null });
		const before = motion.enabled;
		toggleMotion();
		expect(motion.enabled).toBe(!before);
		expect(setItem).toHaveBeenCalledWith('motion', before ? 'off' : 'on');
	});

	test('continua funcionando quando o localStorage lança erro', () => {
		vi.stubGlobal('localStorage', {
			setItem: () => {
				throw new Error('bloqueado');
			},
			getItem: () => {
				throw new Error('bloqueado');
			}
		});
		const before = motion.enabled;
		expect(() => toggleMotion()).not.toThrow();
		expect(motion.enabled).toBe(!before);
	});

	test('continua funcionando sem localStorage', () => {
		const before = motion.enabled;
		expect(() => toggleMotion()).not.toThrow();
		expect(motion.enabled).toBe(!before);
	});
});
