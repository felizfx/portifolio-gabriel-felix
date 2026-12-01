import type { Shape } from '../types';
import { CREAM, RED_300 } from './colors';
import { parseGrid, recenter } from './grid';

/** Dois degraus subindo para a direita: l = primeiro (PicPay), u = atual (Benup). */
const STAIRS_ROWS = [
	'........uuuuuuuu',
	'........uuuuuuuu',
	'........uuuuuuuu',
	'lllllllluuuuuuuu',
	'lllllllluuuuuuuu',
	'lllllllluuuuuuuu'
];

export const stairs: Shape = {
	id: 'stairs',
	voxels: recenter(
		parseGrid(
			STAIRS_ROWS,
			{ l: { color: RED_300, part: 'body' }, u: { color: CREAM, part: 'body' } },
			4
		)
	)
};
