import type { Shape } from '../types';
import { box, PROP_UNIT, sprite, withFx } from './build';
import { CREAM, CREAM_SHADE, RED_300, RED_400, RED_500 } from './colors';

const W = 26;
const H = 18;

/** Frente do envelope: borda, aba em V com sombra e um selo no fecho. */
function front(x: number, y: number, z: number): string | null {
	const row = H - 1 - y; // 0 = topo
	const fold = Math.min(x, W - 1 - x) * 0.75; // a aba desce em V até o centro
	const onFold = Math.abs(row - fold) < 0.6 && row <= 10;
	if (z < 2) return x === 0 || x === W - 1 || y === 0 || y === H - 1 ? RED_400 : CREAM_SHADE; // costas e miolo
	if (x === 0 || x === W - 1 || y === 0 || y === H - 1) return RED_300;
	if (Math.abs(x - 12.5) < 1.6 && Math.abs(row - 9.5) < 1.6) return RED_500; // selo
	if (onFold) return RED_300;
	if (row < fold) return CREAM_SHADE; // aba, um tom abaixo
	return CREAM;
}

/** Envelope flutuando ao lado do olho, com um aviãozinho de papel: seção "Contato". */
export const envelope: Shape = {
	id: 'envelope',
	unit: PROP_UNIT,
	voxels: [
		// o envelope flutua devagar
		...withFx(
			[
				...box(10, 8, -4, W, H, 3, front, true),
				// aba levantada, dando relevo
				...box(11, 21, -1, W - 2, 3, 1, (x, y) => (Math.min(x, W - 3 - x) >= (2 - y) * 3 ? CREAM_SHADE : null))
			],
			() => ({ kind: 'float', phase: 0, amount: 0.7 })
		),
		// aviãozinho de papel, planando em outro ritmo
		...withFx(
			[
				...sprite(-40, 24, 2, ['......##', '...#####', '########', '..#####.', '....##..'], { '#': CREAM }, 2),
				...sprite(-37, 23, 4, ['.####.'], { '#': CREAM_SHADE }, 4)
			],
			() => ({ kind: 'float', phase: 0.35, amount: 1.6 })
		),
		// cartões na bancada
		...box(-12, 0, 8, 8, 1, 5, (x, _y, z) => (z === 1 && x > 0 && x < 5 ? RED_400 : CREAM)),
		...box(2, 0, 10, 8, 1, 5, (x, _y, z) => (z === 3 && x > 1 && x < 7 ? RED_300 : CREAM_SHADE))
	]
};
