import type { Shape } from '../types';
import { box, cylinder, sprite } from './build';
import { CREAM, RED_300, RED_500, RED_700 } from './colors';

const CLOUD = ['...###....', '.#######..', '##########', '##########', '.########.'];

/** Banco de dados, serviços empilhados e nuvem: seção "Skills". */
export const stack: Shape = {
	id: 'stack',
	voxels: [
		// banco de dados: cilindro com anéis
		...cylinder(-8, 0, 0, 3, 7, (y) => (y % 3 === 2 ? RED_300 : CREAM)),
		// serviços: três blocos empilhados, com "luzes" na frente
		...box(-2, 0, -2, 5, 6, 5, (x, y, z) => {
			if (z === 4 && x === 1 && y % 2 === 0) return RED_500;
			return y % 2 === 0 ? CREAM : RED_700;
		}, true),
		// nuvem flutuando
		...sprite(5, 7, -1, CLOUD, { '#': CREAM }, 3)
	]
};
