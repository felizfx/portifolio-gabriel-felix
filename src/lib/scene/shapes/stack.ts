import type { Shape } from '../types';
import { blob, box, cylinder, PROP_UNIT, withFx } from './build';
import { CREAM, CREAM_SHADE, RED_300, RED_400, RED_500, RED_700, RED_800, RED_900, WHITE } from './colors';

/** Frente do rack: prateleiras com ventilação e luzes. */
function rackColor(x: number, y: number, z: number): string {
	const front = z === 9;
	if (y % 4 === 0) return CREAM_SHADE; // divisória entre prateleiras
	if (!front) return x === 0 || x === 9 ? CREAM_SHADE : CREAM;
	if (y % 4 === 2 && x === 1) return WHITE; // luz acesa
	if (y % 4 === 2 && x === 2) return RED_400;
	if (x >= 4 && x <= 8) return y % 4 === 2 ? RED_700 : RED_900; // ventilação
	return CREAM;
}

/** Banco de dados, rack de serviços e nuvem: seção "Skills". */
export const stack: Shape = {
	id: 'stack',
	unit: PROP_UNIT,
	voxels: [
		// banco de dados: cilindro em três "discos"
		...cylinder(-17, 0, 0, 6, 14, (y) => (y % 5 === 4 ? RED_500 : y % 5 === 3 ? RED_300 : CREAM)),
		// rack, com as luzes piscando fora de sincronia
		...withFx(box(-4, 0, -5, 10, 15, 10, rackColor, true), (voxel) => {
			if (voxel.color === WHITE) return { kind: 'blink', phase: (voxel.y * 0.13) % 1, off: RED_800 };
			if (voxel.color === RED_400) return { kind: 'blink', phase: (voxel.y * 0.29 + 0.5) % 1, off: RED_800 };
			return undefined;
		}),
		// nuvem flutuando, com a barriga sombreada
		...withFx(
			blob(20, 20, 0, [[0, 0, 0, 4.6], [-5, -1, 0, 3.3], [5, -1, 0, 3.6], [2, 2.5, 0, 3.4]], -3, (y) =>
				y <= -2 ? CREAM_SHADE : CREAM
			),
			() => ({ kind: 'float', phase: 0, amount: 0.9 })
		),
		// pacotes soltos pela bancada
		...box(10, 0, 5, 3, 3, 3, RED_300, true),
		...box(14, 0, 8, 2, 2, 2, CREAM),
		...box(-28, 0, 6, 3, 2, 3, RED_400, true)
	]
};
