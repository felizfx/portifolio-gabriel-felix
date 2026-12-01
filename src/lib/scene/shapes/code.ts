import type { Shape } from '../types';
import { CREAM } from './colors';
import { parseGrid } from './grid';

const WIDTH = 21;
const HEIGHT = 11;
const MID = (HEIGHT - 1) / 2;

/** Desenha `</>` com traço de 2 voxels. */
function codeRows(): string[] {
	return Array.from({ length: HEIGHT }, (_, row) => {
		const cells = Array<string>(WIDTH).fill('.');
		const fromMid = Math.abs(row - MID);
		const slash = 12 - Math.round((row * 4) / (HEIGHT - 1));
		for (const column of [fromMid, fromMid + 1, slash, slash + 1, WIDTH - 2 - fromMid, WIDTH - 1 - fromMid]) {
			cells[column] = 'c';
		}
		return cells.join('');
	});
}

export const code: Shape = {
	id: 'code',
	voxels: parseGrid(codeRows(), { c: { color: CREAM, part: 'body' } }, 3)
};
