import type { Shape } from '../types';
import { box, sprite } from './build';
import { CREAM, RED_300, RED_700, RED_900 } from './colors';

/** `</>` na tela: c = creme, r = destaque. */
const SCREEN = [
	'bbbbbbbbbbbbbbbb',
	'b..............b',
	'b..............b',
	'b...c...r.c....b',
	'b..c....r..c...b',
	'b.c....r....c..b',
	'b..c..r....c...b',
	'b...c.r...c....b',
	'b..............b',
	'bbbbbbbbbbbbbbbb'
];

/** Notebook aberto: seção "Sobre". */
export const laptop: Shape = {
	id: 'laptop',
	voxels: [
		// base com teclado e trackpad
		...box(-8, 0, -5, 16, 1, 10, (x, _y, z) => {
			if (x >= 2 && x < 14 && z >= 1 && z < 5) return (x + z) % 2 === 0 ? RED_700 : RED_900;
			if (x >= 6 && x < 10 && z >= 6 && z < 9) return RED_300;
			return CREAM;
		}),
		// tela em pé, no fundo
		...sprite(-8, 1, -5, SCREEN, { b: CREAM, '.': RED_900, c: CREAM, r: RED_300 })
	]
};
