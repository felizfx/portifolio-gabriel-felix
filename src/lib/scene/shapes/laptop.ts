import type { Shape } from '../types';
import { box, cylinder, PROP_UNIT } from './build';
import { CREAM, CREAM_SHADE, RED_300, RED_400, RED_500, RED_700, RED_800, RED_900, WHITE } from './colors';

const W = 32;
const SCREEN_H = 20;

/** Linhas de "código" no editor: [linha a partir do topo, recuo, [comprimento, cor][]]. */
const CODE: [number, number, [number, string][]][] = [
	[5, 3, [[4, RED_300], [6, CREAM], [3, RED_400]]],
	[7, 5, [[7, CREAM], [2, RED_300], [5, CREAM_SHADE]]],
	[9, 5, [[3, RED_400], [9, CREAM]]],
	[11, 7, [[5, CREAM_SHADE], [4, RED_300]]],
	[13, 5, [[2, RED_300], [6, CREAM], [4, RED_400]]],
	[15, 3, [[5, CREAM]]]
];

function screenColor(x: number, y: number): string {
	const row = SCREEN_H - 1 - y; // 0 = topo
	if (x === 0 || x === W - 1 || row === 0 || row === SCREEN_H - 1) return CREAM; // moldura
	if (row <= 2) {
		// barra de título com três botões
		if (row === 2) return RED_800;
		if (x === 2) return RED_300;
		if (x === 4) return CREAM_SHADE;
		if (x === 6) return RED_500;
		return RED_800;
	}
	if (x <= 2) return RED_800; // margem dos números de linha
	for (const [line, indent, segments] of CODE) {
		if (row !== line) continue;
		let cursor = indent;
		for (const [length, color] of segments) {
			if (x >= cursor && x < cursor + length) return color;
			cursor += length + 1;
		}
	}
	if (row === 15 && x === 9) return WHITE; // cursor piscando
	return RED_900;
}

/** Notebook com editor de código aberto, caneca e livros: seção "Sobre". */
export const laptop: Shape = {
	id: 'laptop',
	unit: PROP_UNIT,
	voxels: [
		// base: teclado e trackpad
		...box(-16, 0, -10, W, 1, 20, (x, _y, z) => {
			if (x >= 3 && x < 29 && z >= 2 && z < 11) return x % 2 === 1 && z % 2 === 0 ? RED_700 : RED_900;
			if (x >= 11 && x < 21 && z >= 13 && z < 18) return CREAM_SHADE;
			return CREAM;
		}),
		// tela, com as costas da tampa atrás
		...box(-16, 1, -10, W, SCREEN_H, 1, (x, y) => screenColor(x, y)),
		...box(-16, 1, -11, W, SCREEN_H, 1, (x, y) => (Math.hypot(x - 15.5, y - 10) < 2.6 ? RED_500 : CREAM_SHADE)),
		// caneca
		...cylinder(25, 0, 3, 2, 6, (y) => (y === 5 ? CREAM : RED_400)),
		...box(27, 2, 2, 2, 3, 1, (x, y) => (x === 0 && y === 1 ? null : RED_400)),
		// pilha de livros
		...box(-34, 0, 0, 12, 2, 8, (x) => (x > 9 ? CREAM : RED_500), true),
		...box(-33, 2, 1, 12, 2, 8, (x) => (x > 9 ? CREAM_SHADE : CREAM), true),
		...box(-34, 4, 0, 11, 2, 8, (x) => (x > 8 ? CREAM : RED_700), true)
	]
};
