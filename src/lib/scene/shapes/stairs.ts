import type { Shape } from '../types';
import { box, PROP_UNIT, sprite, withFx } from './build';
import { CREAM, CREAM_SHADE, RED_300, RED_400, RED_500, RED_600, RED_700 } from './colors';

/** Face de bloco com fiadas, como tijolos, e a borda de cima mais clara. */
const bricks = (light: string, dark: string, top: string, height: number) => (x: number, y: number, z: number) => {
	if (y === height - 1) return top;
	const mortar = y % 3 === 2 || (x + (Math.floor(y / 3) % 2) * 2) % 4 === 0;
	return mortar && (z === 11 || z === 0 || x === 0 || x === 15) ? dark : light;
};

/**
 * Dois degraus: o da esquerda é o começo (PicPay), o da direita, mais alto, o atual (Benup).
 * O olho pousa sobre o degrau atual; a bandeira marca o degrau já vencido.
 */
export const stairs: Shape = {
	id: 'stairs',
	unit: PROP_UNIT,
	voxels: [
		...box(-16, 0, -6, 16, 6, 12, bricks(RED_300, RED_400, RED_300, 6), true),
		...box(0, 0, -6, 16, 12, 12, bricks(CREAM, CREAM_SHADE, CREAM, 12), true),
		// bandeira no primeiro degrau
		...box(-11, 6, -1, 1, 9, 1, CREAM),
		...withFx(sprite(-10, 11, -1, ['ffff.', 'fffff', 'ffff.', 'ff...'], { f: RED_500 }), (voxel) => ({
			kind: 'wave',
			reach: voxel.x + 10.5 // distância até o mastro
		})),
		// pedras do caminho até a escada
		...box(-24, 0, -2, 4, 1, 4, RED_600),
		...box(-31, 0, 1, 4, 1, 4, RED_700),
		...box(-38, 0, -3, 4, 1, 4, RED_600),
		// próximo degrau, ainda em construção
		...box(19, 0, -4, 3, 3, 3, CREAM_SHADE),
		...box(23, 0, 1, 3, 2, 3, CREAM),
		...box(20, 0, 3, 2, 2, 2, RED_300)
	]
};
