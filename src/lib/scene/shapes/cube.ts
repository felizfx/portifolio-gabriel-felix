import type { Shape, Voxel } from '../types';
import { CREAM, RED_300 } from './colors';

const SIZE = 8;

/** Casca de um cubo SIZE³: só a superfície, com as arestas destacadas. */
function cubeShell(): Voxel[] {
	const voxels: Voxel[] = [];
	const last = SIZE - 1;
	const offset = last / 2;
	const onBorder = (n: number) => n === 0 || n === last;

	for (let x = 0; x < SIZE; x++) {
		for (let y = 0; y < SIZE; y++) {
			for (let z = 0; z < SIZE; z++) {
				const borders = Number(onBorder(x)) + Number(onBorder(y)) + Number(onBorder(z));
				if (borders === 0) continue;
				voxels.push({
					x: x - offset,
					y: y - offset,
					z: z - offset,
					color: borders >= 2 ? RED_300 : CREAM,
					part: 'body'
				});
			}
		}
	}
	return voxels;
}

export const cube: Shape = { id: 'cube', voxels: cubeShell() };
