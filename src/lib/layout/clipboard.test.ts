import { expect, test, vi } from 'vitest';
import { copyText } from './clipboard';

test('copia o texto e devolve true', async () => {
	const writeText = vi.fn().mockResolvedValue(undefined);
	expect(await copyText('a@b.c', { writeText })).toBe(true);
	expect(writeText).toHaveBeenCalledWith('a@b.c');
});

test('devolve false quando o navegador recusa', async () => {
	expect(await copyText('a@b.c', { writeText: () => Promise.reject(new Error('negado')) })).toBe(false);
});

test('devolve false quando a API lança na hora', async () => {
	expect(
		await copyText('a@b.c', {
			writeText: () => {
				throw new Error('indisponível');
			}
		})
	).toBe(false);
});

test('devolve false quando não existe área de transferência', async () => {
	expect(await copyText('a@b.c', undefined)).toBe(false);
});
