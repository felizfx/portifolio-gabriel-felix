import type { Shape, Voxel } from '../types';
import { box, cylinder, PROP_UNIT, withFx } from './build';
import { CREAM, CREAM_SHADE, RED_300, RED_400, RED_500, RED_700, RED_800, RED_900 } from './colors';

const W = 32;
const SCREEN_H = 20;

/** Linhas de "código" no editor: [linha a partir do topo, recuo, [comprimento, cor][]]. */
const CODE: [number, number, [number, string][]][] = [
	[4, 3, [[5, RED_300], [7, CREAM], [3, RED_400]]],
	[6, 5, [[6, CREAM], [2, RED_300], [6, CREAM_SHADE]]],
	[8, 5, [[3, RED_400], [10, CREAM]]],
	[10, 7, [[5, CREAM_SHADE], [4, RED_300], [4, CREAM]]],
	[12, 7, [[8, CREAM], [3, RED_400]]],
	[14, 5, [[2, RED_300], [7, CREAM], [4, RED_400]]],
	[16, 3, [[4, CREAM], [2, RED_300]]]
];

/** Cada "caractere" do código: posição na tela, cor e a ordem em que é digitado. */
const GLYPHS = new Map<string, { color: string; order: number }>();
for (const [line, indent, segments] of CODE) {
	let cursor = indent;
	for (const [length, color] of segments) {
		for (let x = cursor; x < cursor + length; x++) GLYPHS.set(`${x},${line}`, { color, order: GLYPHS.size });
		cursor += length + 1;
	}
}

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
	return GLYPHS.get(`${x},${row}`)?.color ?? RED_900;
}

/** A tela: o código vai sendo digitado, caractere por caractere. */
function screen(): Voxel[] {
	return withFx(box(-16, 1, -10, W, SCREEN_H, 1, (x, y) => screenColor(x, y)), (voxel) => {
		const x = voxel.x - 0.5 + 16;
		const row = SCREEN_H - 1 - (voxel.y - 0.5 - 1);
		const glyph = GLYPHS.get(`${x},${row}`);
		return glyph ? { kind: 'type', order: glyph.order, total: GLYPHS.size, off: RED_900 } : undefined;
	});
}

/** Notebook com código sendo digitado, caneca fumegando e livros: seção "Sobre". */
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
		...screen(),
		...box(-16, 1, -11, W, SCREEN_H, 1, (x, y) => (Math.hypot(x - 15.5, y - 10) < 2.6 ? RED_500 : CREAM_SHADE)),
		// caneca
		...cylinder(25, 0, 5, 2, 6, (y) => (y === 5 ? CREAM : RED_400)),
		...box(27, 2, 4, 2, 3, 1, (x, y) => (x === 0 && y === 1 ? null : RED_400)),
		// vapor do café
		...withFx(
			[...box(24, 6, 4, 1, 1, 1, CREAM), ...box(25, 6, 5, 1, 1, 1, CREAM), ...box(24, 6, 5, 1, 1, 1, CREAM_SHADE), ...box(25, 6, 4, 1, 1, 1, CREAM)],
			(_voxel, index) => ({ kind: 'steam', phase: index / 4 })
		),
		// pilha de livros
		...box(20, 0, -12, 12, 2, 8, (x) => (x > 9 ? CREAM : RED_500), true),
		...box(21, 2, -11, 12, 2, 8, (x) => (x > 9 ? CREAM_SHADE : CREAM), true),
		...box(20, 4, -12, 11, 2, 8, (x) => (x > 8 ? CREAM : RED_700), true)
	]
};
