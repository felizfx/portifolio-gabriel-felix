import type { Shape } from '../types';
import { box, sprite } from './build';
import { CREAM, RED_300, RED_500 } from './colors';

/**
 * Dois degraus: o da esquerda é o começo (PicPay), o da direita, mais alto, o atual (Benup).
 * O olho pousa sobre o degrau atual; a bandeirinha marca o degrau já vencido.
 */
export const stairs: Shape = {
	id: 'stairs',
	voxels: [
		...box(-8, 0, -3, 8, 3, 6, RED_300, true),
		...box(0, 0, -3, 8, 6, 6, CREAM, true),
		...box(-5, 3, 0, 1, 5, 1, CREAM),
		...sprite(-4, 6, 0, ['ff.', 'fff'], { f: RED_500 })
	]
};
