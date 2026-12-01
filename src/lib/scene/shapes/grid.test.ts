import { describe, expect, test } from 'vitest';
import { parseGrid, type Palette } from './grid';

const pal: Palette = {
	a: { color: '#ff0000', part: 'body' },
	b: { color: '#00ff00', part: 'body' }
};

describe('parseGrid', () => {
	test('centra uma linha na origem com espaçamento 1', () => {
		const voxels = parseGrid(['ab'], pal);
		expect(voxels).toEqual([
			{ x: -0.5, y: 0, z: 0, color: '#ff0000', part: 'body' },
			{ x: 0.5, y: 0, z: 0, color: '#00ff00', part: 'body' }
		]);
	});

	test('a linha 0 é o topo e pontos são vazios', () => {
		const voxels = parseGrid(['a', '.', 'b'], pal);
		expect(voxels).toHaveLength(2);
		expect(voxels.find((v) => v.color === '#ff0000')?.y).toBe(1);
		expect(voxels.find((v) => v.color === '#00ff00')?.y).toBe(-1);
	});

	test('espaços também são vazios', () => {
		expect(parseGrid(['a a'], pal)).toHaveLength(2);
	});

	test('depth repete a grade em z, centrada', () => {
		const voxels = parseGrid(['a'], pal, 3);
		expect(voxels.map((v) => v.z).sort((p, q) => p - q)).toEqual([-1, 0, 1]);
	});

	test('caractere fora da paleta lança erro citando o caractere', () => {
		expect(() => parseGrid(['aXb'], pal)).toThrow(/X/);
	});
});
