/**
 * O lado de fora da casa como caixas: soleira, calçada, vasos, arbustos, árvores, cerca e nuvens.
 * Nada fica no caminho da câmera nem na frente do céu que se vê pelas janelas.
 */

import {
	CREAM,
	CREAM_BLUSH,
	CREAM_SHADE,
	INK,
	OCHRE,
	RED_300,
	RED_400,
	RED_600,
	RED_700,
	TERRACOTTA,
	TILE,
	WOOD,
	WOOD_DARK
} from './colors';
import { doorBetween, WALL_T } from './plan';
import type { Box } from './shell';

type Range = [number, number];

function block(x: Range, y: Range, z: Range, color: string, glow = false): Box {
	const box: Box = {
		x: (x[0] + x[1]) / 2,
		y: (y[0] + y[1]) / 2,
		z: (z[0] + z[1]) / 2,
		w: x[1] - x[0],
		h: y[1] - y[0],
		d: z[1] - z[0],
		color
	};
	return glow ? { ...box, glow } : box;
}

const around = (center: number, half: number): Range => [center - half, center + half];

/**
 * Árvore de outono: tronco e uma copa de cinco blocos desencontrados (nenhuma face de um bloco
 * coincide com a de outro, senão as duas brigam na tela); `height` é a altura total.
 */
function tree(x: number, z: number, height: number): Box[] {
	const trunk = height * 0.4;
	const r = height * 0.2;
	const clump = (dx: number, dz: number, half: number, y: Range, color: string) =>
		block(
			around(x + dx * r, half * r),
			[trunk + y[0] * r, trunk + y[1] * r],
			around(z + dz * r, half * r),
			color
		);
	return [
		block(around(x, 0.15), [0, trunk + r * 0.4], around(z, 0.15), WOOD_DARK),
		clump(0, 0, 1.15, [0.2, 1.7], OCHRE),
		clump(0.8, 0.5, 0.8, [0.5, 2.0], TERRACOTTA),
		clump(-0.85, -0.3, 0.75, [0, 1.4], TERRACOTTA),
		clump(-0.2, 0.62, 0.6, [1.2, 2.3], RED_400),
		clump(0.1, -0.3, 0.75, [1.6, 3.0], OCHRE)
	];
}

/** Arbusto baixo, de dois blocos. */
function shrub(x: number, z: number, height: number, color: string): Box[] {
	return [
		block(around(x, height * 0.6), [0, height * 0.7], around(z, height * 0.45), color),
		block(around(x + 0.05, height * 0.38), [height * 0.7, height], around(z, height * 0.3), OCHRE)
	];
}

/** Vaso de barro com folhagem, ao lado da porta. */
function planter(x: number, z: number): Box[] {
	return [
		block(around(x, 0.2), [0, 0.42], around(z, 0.2), TERRACOTTA),
		block(around(x, 0.26), [0.42, 0.72], around(z, 0.26), OCHRE),
		block(around(x, 0.18), [0.72, 0.98], around(z, 0.18), RED_400)
	];
}

const door = doorBetween('fora', 'entrada')!;
const face = door.line + WALL_T;

const entry: Box[] = [
	// soleira e capacho
	block(around(door.center + 0.05, 1.35), [0, 0.04], [face, face + 1.1], TILE),
	block(around(door.center, 0.5), [0.04, 0.05], [face + 0.2, face + 0.8], RED_700),
	block(around(door.center, 0.4), [0.05, 0.056], [face + 0.3, face + 0.7], RED_400),
	...planter(door.center - 1.0, face + 0.35),
	...planter(door.center + 1.0, face + 0.35),
	// lanterna na parede, do lado da maçaneta
	block(around(door.center - 0.95, 0.1), [1.98, 2.02], [face, face + 0.2], INK),
	block(around(door.center - 0.95, 0.08), [1.74, 1.98], [face + 0.03, face + 0.19], CREAM, true),
	block(around(door.center - 0.95, 0.1), [1.7, 1.74], [face, face + 0.2], INK)
];

/** Lajotas da calçada, da soleira até a rua. */
const sidewalk: Box[] = Array.from({ length: 8 }, (_, i) => {
	const from = face + 1.2 + i * 1.0;
	return block(around(door.center, 0.8), [0, 0.03], [from, from + 0.9], i % 2 ? TILE : CREAM_SHADE);
});

const garden: Box[] = [
	// canteiro sob a janela da cozinha
	...shrub(-7.2, -3.95, 0.7, RED_600),
	...shrub(-6.3, -3.9, 0.55, TERRACOTTA),
	...shrub(-4.3, -3.95, 0.6, RED_600),
	...shrub(-3.5, -3.9, 0.75, TERRACOTTA),
	// de cada lado do bloco da entrada
	...tree(5.2, -3.4, 4.6),
	...tree(-10.5, -2.6, 5),
	...shrub(2.15, 0.55, 0.55, RED_600),
	// a leste só arbustos: árvores ali tapariam o céu nas janelas da sala e do escritório
	...shrub(6.4, -6.6, 0.7, TERRACOTTA),
	...shrub(7.4, -11.4, 0.6, RED_600),
	// atrás da varanda
	...tree(9.5, -24, 5),
	...tree(2.2, -29, 5.6),
	...tree(-9, -26, 5.2),
	...tree(-14, -20, 5.4),
	...shrub(4.3, -18.4, 0.7, TERRACOTTA),
	...shrub(0.4, -21.3, 0.6, RED_600),
	// além da cerca
	...tree(24, -40, 6),
	...tree(-4, -44, 6.5),
	...tree(30, -14, 6),
	...tree(27, 4, 5.5)
];

/** Cerca de madeira: mourões a cada 2 m e duas réguas, ao longo de x (em z fixo) ou de z (em x fixo). */
function fence(axis: 'x' | 'z', at: number, from: number, to: number): Box[] {
	const along = (a: Range, y: Range, thick: number): Box =>
		axis === 'x' ? block(a, y, around(at, thick), WOOD) : block(around(at, thick), y, a, WOOD);
	const posts = Array.from({ length: Math.floor((to - from) / 2) + 1 }, (_, i) =>
		along(around(from + i * 2, 0.06), [0, 1.05], 0.06)
	);
	return [...posts, along([from, to], [0.38, 0.5], 0.025), along([from, to], [0.78, 0.9], 0.025)];
}

const LOT = { north: -33, east: 17, west: -19, south: 6 };
const fences: Box[] = [
	...fence('x', LOT.north, LOT.west, LOT.east),
	...fence('z', LOT.east, LOT.north, LOT.south),
	...fence('z', LOT.west, LOT.north, LOT.south)
];

/** Nuvem baixa de fim de tarde: clara em cima, rosada embaixo. Não recebe luz nem névoa. */
function cloud(x: number, y: number, z: number, length: number, alongX: boolean): Box[] {
	const [w, d] = alongX ? [length, length * 0.3] : [length * 0.3, length];
	const [lw, ld] = [w * 0.7, d * 0.7];
	return [
		block(around(x, w / 2), [y, y + length * 0.09], around(z, d / 2), CREAM_BLUSH, true),
		block(
			around(x + w * 0.1, lw / 2),
			[y - length * 0.05, y],
			around(z + d * 0.1, ld / 2),
			RED_300,
			true
		)
	];
}

// altas o bastante para aparecerem no céu, acima dos telhados, e não coladas neles
const sky: Box[] = [
	...cloud(60, 72, -260, 90, true),
	...cloud(-120, 82, -240, 70, true),
	...cloud(250, 59, -60, 80, false),
	...cloud(230, 90, 90, 100, false),
	...cloud(-90, 71, 230, 110, true),
	...cloud(-260, 66, -40, 80, false)
];

/** O que fica no chão perto da casa (e ganha sombra de contato, como os móveis). */
export const YARD: Box[] = [...entry, ...sidewalk, ...garden];
export const OUTSIDE: Box[] = [...YARD, ...fences, ...sky];
