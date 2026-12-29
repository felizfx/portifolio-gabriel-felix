/** Os móveis da casa como caixas coloridas, encostados nas paredes e nos cantos, fora do caminho. */

import {
	CREAM,
	CREAM_BLUSH,
	CREAM_SHADE,
	INK,
	OCHRE,
	RED_300,
	RED_400,
	RED_500,
	RED_600,
	RED_700,
	RED_800,
	TERRACOTTA,
	TILE,
	WHITE,
	WOOD,
	WOOD_DARK
} from './colors';
import type { RoomId } from './plan';
import type { Box } from './shell';

export type Piece = Box & { room: RoomId; name: string };

type Range = [number, number];

/** Uma caixa descrita pelos trechos que ocupa em x, na altura e em z. */
function part(room: RoomId, name: string, x: Range, y: Range, z: Range, color: string): Piece {
	return {
		room,
		name,
		x: (x[0] + x[1]) / 2,
		y: (y[0] + y[1]) / 2,
		z: (z[0] + z[1]) / 2,
		w: x[1] - x[0],
		h: y[1] - y[0],
		d: z[1] - z[0],
		color
	};
}

/** Borda e miolo, rentes ao chão. */
function rug(room: RoomId, x: Range, z: Range, border: string, middle: string): Piece[] {
	const inset = ([a, b]: Range): Range => [a + 0.15, b - 0.15];
	return [
		part(room, 'tapete/borda', x, [0, 0.015], z, border),
		part(room, 'tapete/miolo', inset(x), [0.015, 0.022], inset(z), middle)
	];
}

/** Quatro pés quadrados nos cantos do retângulo. */
function legs(
	room: RoomId,
	name: string,
	x: Range,
	z: Range,
	height: number,
	color: string
): Piece[] {
	const T = 0.06;
	const ends = ([a, b]: Range): Range[] => [
		[a, a + T],
		[b - T, b]
	];
	return ends(x).flatMap((lx) => ends(z).map((lz) => part(room, name, lx, [0, height], lz, color)));
}

/** Vaso de barro com três tufos de folhagem; `top` é a altura total. */
function plant(room: RoomId, name: string, x: number, z: number, top: number): Piece[] {
	const around = (r: number): [Range, Range] => [
		[x - r, x + r],
		[z - r, z + r]
	];
	const block = (partName: string, r: number, y: Range, color: string) => {
		const [px, pz] = around(r);
		return part(room, `${name}/${partName}`, px, y, pz, color);
	};
	return [
		block('pote', 0.15, [0, top * 0.35], TERRACOTTA),
		block('caule', 0.03, [top * 0.35, top * 0.55], WOOD_DARK),
		block('folhas', 0.22, [top * 0.55, top * 0.75], OCHRE),
		block('folhas', 0.17, [top * 0.75, top * 0.9], RED_400),
		block('folhas', 0.1, [top * 0.9, top], OCHRE)
	];
}

/** Armário de cozinha encostado na parede sul: corpo, portas e tampo a 0.9 m. */
function counter(name: string, x: Range): Piece[] {
	const half = (x[0] + x[1]) / 2;
	return [
		part('cozinha', `${name}/corpo`, x, [0, 0.86], [-5.15, -4.6], WOOD),
		part('cozinha', `${name}/porta`, [x[0] + 0.05, half - 0.02], [0.1, 0.8], [-5.17, -5.15], TILE),
		part('cozinha', `${name}/porta`, [half + 0.02, x[1] - 0.05], [0.1, 0.8], [-5.17, -5.15], TILE),
		part('cozinha', `${name}/tampo`, x, [0.86, 0.9], [-5.2, -4.6], CREAM_SHADE)
	];
}

/** Banqueta de cozinha, com o assento a 0.5 m. */
function stool(x: number, z: number): Piece[] {
	const xs: Range = [x - 0.17, x + 0.17];
	const zs: Range = [z - 0.17, z + 0.17];
	return [
		...legs('cozinha', 'banqueta/pe', xs, zs, 0.46, WOOD_DARK),
		part('cozinha', 'banqueta/assento', xs, [0.46, 0.5], zs, RED_600)
	];
}

const entrada: Piece[] = [
	...rug('entrada', [-1.35, 0.05], [-2.2, -0.45], RED_700, RED_300),

	part('entrada', 'cabideiro/base', [-2.3, -1.9], [0, 0.05], [-0.65, -0.25], WOOD_DARK),
	part('entrada', 'cabideiro/haste', [-2.13, -2.07], [0.05, 1.75], [-0.48, -0.42], WOOD_DARK),
	part('entrada', 'cabideiro/gancho', [-2.28, -1.92], [1.6, 1.64], [-0.47, -0.43], WOOD),
	part('entrada', 'cabideiro/gancho', [-2.12, -2.08], [1.52, 1.56], [-0.63, -0.27], WOOD),
	part('entrada', 'cabideiro/casaco', [-2.35, -2.15], [0.8, 1.6], [-0.6, -0.3], RED_600),
	part('entrada', 'cabideiro/chapeu', [-2.2, -2.0], [1.75, 1.87], [-0.55, -0.35], INK),

	...legs('entrada', 'aparador/pe', [2.02, 2.4], [-2.5, -1.1], 0.74, WOOD_DARK),
	part('entrada', 'aparador/gaveteiro', [2.04, 2.4], [0.58, 0.74], [-2.48, -1.12], WOOD),
	part('entrada', 'aparador/tampo', [2.0, 2.4], [0.74, 0.8], [-2.55, -1.05], WOOD_DARK),
	part('entrada', 'aparador/puxador', [2.02, 2.04], [0.64, 0.68], [-1.9, -1.7], OCHRE),
	part('entrada', 'aparador/vaso', [2.12, 2.3], [0.8, 1.08], [-2.35, -2.17], TERRACOTTA),
	part('entrada', 'aparador/bandeja', [2.08, 2.32], [0.8, 0.83], [-1.55, -1.2], CREAM),
	part('entrada', 'espelho/moldura', [2.37, 2.4], [1.05, 1.95], [-2.25, -1.35], OCHRE),
	part('entrada', 'espelho/vidro', [2.355, 2.37], [1.11, 1.89], [-2.19, -1.41], CREAM),

	// banco sob o nome: baixo, para a parede do texto ficar livre
	...legs('entrada', 'banco/pe', [-1.6, 0.2], [-4.38, -4.0], 0.4, WOOD_DARK),
	part('entrada', 'banco/assento', [-1.6, 0.2], [0.4, 0.46], [-4.38, -4.0], WOOD),
	part('entrada', 'banco/almofada', [-1.5, -0.8], [0.46, 0.54], [-4.35, -4.03], RED_400),
	part('entrada', 'banco/sapato', [-0.45, -0.33], [0, 0.1], [-4.32, -4.06], INK),
	part('entrada', 'banco/sapato', [-0.27, -0.15], [0, 0.1], [-4.32, -4.06], INK),

	...plant('entrada', 'planta', -2.15, -4.15, 1.3)
];

const sala: Piece[] = [
	// sofá sob o "sobre": o encosto para antes da borda de baixo do painel (0.9)
	part('sala', 'sofa/base', [-1.1, 1.1], [0.08, 0.3], [-10.4, -9.5], RED_700),
	...legs('sala', 'sofa/pe', [-1.1, 1.1], [-10.4, -9.5], 0.08, INK),
	part('sala', 'sofa/assento', [-0.92, -0.01], [0.3, 0.45], [-10.14, -9.48], RED_400),
	part('sala', 'sofa/assento', [0.01, 0.92], [0.3, 0.45], [-10.14, -9.48], RED_400),
	part('sala', 'sofa/encosto', [-0.92, 0.92], [0.3, 0.84], [-10.4, -10.14], RED_600),
	part('sala', 'sofa/braco', [-1.1, -0.92], [0.3, 0.62], [-10.4, -9.5], RED_600),
	part('sala', 'sofa/braco', [0.92, 1.1], [0.3, 0.62], [-10.4, -9.5], RED_600),
	part('sala', 'sofa/almofada', [-0.85, -0.45], [0.45, 0.75], [-10.14, -10.0], CREAM_BLUSH),
	part('sala', 'sofa/almofada', [0.45, 0.85], [0.45, 0.75], [-10.14, -10.0], OCHRE),

	...rug('sala', [-1.4, 1.4], [-9.4, -7.6], WOOD_DARK, CREAM_SHADE),

	...legs('sala', 'mesa-centro/pe', [-0.55, 0.55], [-9.1, -8.6], 0.38, WOOD_DARK),
	part('sala', 'mesa-centro/tampo', [-0.55, 0.55], [0.38, 0.43], [-9.1, -8.6], WOOD),
	part('sala', 'mesa-centro/livro', [-0.4, -0.1], [0.43, 0.48], [-9.0, -8.78], RED_500),
	part('sala', 'mesa-centro/xicara', [0.2, 0.29], [0.43, 0.52], [-8.85, -8.76], CREAM),

	part('sala', 'abajur/base', [-1.66, -1.34], [0, 0.04], [-10.32, -10.0], INK),
	part('sala', 'abajur/haste', [-1.52, -1.48], [0.04, 1.3], [-10.18, -10.14], INK),
	part('sala', 'abajur/cupula', [-1.7, -1.3], [1.3, 1.6], [-10.36, -9.96], CREAM_BLUSH),

	// estante na parede oeste, ao norte da porta da cozinha
	part('sala', 'estante/fundo', [-2.9, -2.87], [0, 1.9], [-10.1, -8.7], WOOD_DARK),
	part('sala', 'estante/lateral', [-2.87, -2.55], [0, 1.9], [-10.1, -10.05], WOOD),
	part('sala', 'estante/lateral', [-2.87, -2.55], [0, 1.9], [-8.75, -8.7], WOOD),
	...[0.05, 0.5, 0.95, 1.4, 1.85].map((y) =>
		part('sala', 'estante/prateleira', [-2.87, -2.55], [y, y + 0.05], [-10.05, -8.75], WOOD)
	),
	part('sala', 'estante/livros', [-2.85, -2.62], [0.1, 0.42], [-10.0, -9.4], RED_600),
	part('sala', 'estante/livros', [-2.85, -2.62], [0.55, 0.87], [-9.5, -8.85], OCHRE),
	part('sala', 'estante/livros', [-2.85, -2.62], [1.0, 1.34], [-9.95, -9.55], CREAM),
	part('sala', 'estante/livros', [-2.85, -2.62], [1.0, 1.28], [-9.53, -9.2], RED_400),
	part('sala', 'estante/enfeite', [-2.82, -2.64], [1.45, 1.7], [-9.2, -9.0], TERRACOTTA),

	// tv na parede oeste, ao sul da porta
	part('sala', 'tv/rack', [-2.9, -2.45], [0.08, 0.45], [-6.35, -4.85], WOOD),
	...legs('sala', 'tv/pe', [-2.9, -2.45], [-6.35, -4.85], 0.08, INK),
	part('sala', 'tv/suporte', [-2.76, -2.58], [0.45, 0.5], [-5.8, -5.4], INK),
	part('sala', 'tv/moldura', [-2.72, -2.66], [0.5, 1.28], [-6.25, -4.95], INK),
	part('sala', 'tv/tela', [-2.66, -2.65], [0.54, 1.24], [-6.21, -4.99], RED_800),

	// poltrona entre a janela do norte e o sofá
	part('sala', 'poltrona/base', [2.05, 2.8], [0.08, 0.42], [-9.8, -9.0], OCHRE),
	...legs('sala', 'poltrona/pe', [2.05, 2.8], [-9.8, -9.0], 0.08, INK),
	part('sala', 'poltrona/encosto', [2.62, 2.8], [0.42, 0.85], [-9.8, -9.0], OCHRE),
	part('sala', 'poltrona/braco', [2.05, 2.62], [0.42, 0.62], [-9.8, -9.64], TERRACOTTA),
	part('sala', 'poltrona/braco', [2.05, 2.62], [0.42, 0.62], [-9.16, -9.0], TERRACOTTA),

	...plant('sala', 'planta', 2.6, -10.17, 0.85),

	// aparador baixo entre as janelas, sob os fatos: nada nele passa da borda de baixo do painel (1.05)
	...legs('sala', 'buffet/pe', [2.48, 2.9], [-8.35, -6.65], 0.14, INK),
	part('sala', 'buffet/corpo', [2.48, 2.9], [0.14, 0.64], [-8.35, -6.65], WOOD),
	part('sala', 'buffet/porta', [2.46, 2.48], [0.19, 0.59], [-8.3, -7.53], WOOD_DARK),
	part('sala', 'buffet/porta', [2.46, 2.48], [0.19, 0.59], [-7.47, -6.7], WOOD_DARK),
	part('sala', 'buffet/livro', [2.55, 2.8], [0.64, 0.69], [-8.15, -7.8], RED_500),
	part('sala', 'buffet/livro', [2.58, 2.78], [0.69, 0.73], [-8.1, -7.82], CREAM),
	part('sala', 'buffet/vaso', [2.6, 2.78], [0.64, 0.92], [-7.05, -6.87], TERRACOTTA),

	// cortinas de cada lado das duas janelas, em três dobras
	...[-6.2, -4.87, -10.4, -9.07].flatMap((z) =>
		[0, 1, 2].map((fold) =>
			part(
				'sala',
				'cortina/dobra',
				[fold === 1 ? 2.82 : 2.85, 2.9],
				[0.3, 2.28],
				[z + fold * 0.09, z + (fold + 1) * 0.09],
				fold === 1 ? RED_600 : RED_700
			)
		)
	)
];

const cozinha: Piece[] = [
	// parede sul, da quina oeste até a porta: geladeira, fogão, pia sob a janela e bancada
	part('cozinha', 'geladeira/corpo', [-7.9, -7.2], [0, 1.8], [-5.27, -4.6], WHITE),
	part('cozinha', 'geladeira/fresta', [-7.9, -7.2], [1.22, 1.24], [-5.28, -5.27], INK),
	part('cozinha', 'geladeira/puxador', [-7.3, -7.26], [1.32, 1.62], [-5.31, -5.27], INK),
	part('cozinha', 'geladeira/puxador', [-7.3, -7.26], [0.7, 1.12], [-5.31, -5.27], INK),

	part('cozinha', 'fogao/corpo', [-7.15, -6.35], [0, 0.88], [-5.2, -4.6], CREAM),
	part('cozinha', 'fogao/forno', [-7.05, -6.45], [0.2, 0.65], [-5.22, -5.2], INK),
	part('cozinha', 'fogao/puxador', [-7.0, -6.5], [0.7, 0.73], [-5.24, -5.2], WOOD_DARK),
	part('cozinha', 'fogao/mesa', [-7.15, -6.35], [0.88, 0.91], [-5.2, -4.6], INK),
	part('cozinha', 'fogao/boca', [-7.05, -6.83], [0.91, 0.93], [-5.1, -4.88], RED_600),
	part('cozinha', 'fogao/boca', [-6.67, -6.45], [0.91, 0.93], [-5.1, -4.88], RED_600),
	part('cozinha', 'fogao/panela', [-6.68, -6.44], [0.93, 1.08], [-5.11, -4.87], RED_400),
	part('cozinha', 'coifa/capuz', [-7.15, -6.35], [1.65, 1.85], [-5.1, -4.6], CREAM_SHADE),
	part('cozinha', 'coifa/duto', [-6.9, -6.6], [1.85, 2.8], [-4.9, -4.6], CREAM_SHADE),

	...counter('pia', [-6.3, -4.7]),
	part('cozinha', 'pia/cuba', [-5.8, -5.2], [0.9, 0.915], [-5.1, -4.75], INK),
	part('cozinha', 'pia/torneira', [-5.53, -5.47], [0.9, 1.09], [-4.73, -4.67], CREAM),
	part('cozinha', 'pia/bica', [-5.53, -5.47], [1.05, 1.09], [-4.95, -4.73], CREAM),

	...counter('bancada', [-4.7, -3.1]),
	part('cozinha', 'bancada/pote', [-4.3, -4.12], [0.9, 1.16], [-4.85, -4.67], TERRACOTTA),
	part('cozinha', 'bancada/tabua', [-3.8, -3.4], [0.9, 0.93], [-5.05, -4.75], WOOD),
	part('cozinha', 'armario-alto/corpo', [-4.55, -3.1], [1.55, 2.3], [-4.95, -4.6], WOOD),
	part('cozinha', 'armario-alto/porta', [-4.5, -3.85], [1.6, 2.25], [-4.97, -4.95], TILE),
	part('cozinha', 'armario-alto/porta', [-3.8, -3.15], [1.6, 2.25], [-4.97, -4.95], TILE),

	// mesinha de café no canto nordeste
	part('cozinha', 'mesa-cafe/tampo', [-4.0, -3.1], [0.72, 0.76], [-9.9, -9.1], WOOD),
	...legs('cozinha', 'mesa-cafe/pe', [-4.0, -3.1], [-9.9, -9.1], 0.72, WOOD_DARK),
	part('cozinha', 'mesa-cafe/fruteira', [-3.7, -3.4], [0.76, 0.84], [-9.65, -9.35], OCHRE),
	...stool(-3.55, -10.17),
	...stool(-3.55, -8.8),

	...plant('cozinha', 'planta', -7.5, -10.05, 1.3)
];

const galeria: Piece[] = [
	// banco de museu entre os dois quadros da parede oeste
	part('galeria', 'banco/assento', [-6.9, -6.4], [0.38, 0.45], [-14.25, -12.75], WOOD_DARK),
	part('galeria', 'banco/estofado', [-6.88, -6.42], [0.45, 0.49], [-14.23, -12.77], RED_600),
	...legs('galeria', 'banco/pe', [-6.9, -6.4], [-14.25, -12.75], 0.38, INK),

	// aparador na parede norte, com livros, um vaso e um abajur: é o que se vê ao sair para o escritório
	...legs('galeria', 'aparador/pe', [-6.5, -4.5], [-16.4, -15.98], 0.2, INK),
	part('galeria', 'aparador/corpo', [-6.5, -4.5], [0.2, 0.74], [-16.4, -15.98], WOOD),
	part('galeria', 'aparador/porta', [-6.42, -5.54], [0.26, 0.68], [-15.98, -15.96], WOOD_DARK),
	part('galeria', 'aparador/porta', [-5.46, -4.58], [0.26, 0.68], [-15.98, -15.96], WOOD_DARK),
	part('galeria', 'aparador/tampo', [-6.55, -4.45], [0.74, 0.78], [-16.4, -15.94], WOOD_DARK),
	part('galeria', 'aparador/livro', [-6.3, -5.95], [0.78, 0.83], [-16.3, -16.05], RED_500),
	part('galeria', 'aparador/livro', [-6.27, -5.98], [0.83, 0.87], [-16.28, -16.07], CREAM),
	part('galeria', 'aparador/vaso', [-5.6, -5.4], [0.78, 1.08], [-16.28, -16.08], TERRACOTTA),
	part('galeria', 'aparador/abajur-base', [-4.95, -4.81], [0.78, 1.06], [-16.25, -16.11], OCHRE),
	part('galeria', 'aparador/abajur-cupula', [-5.04, -4.72], [1.06, 1.3], [-16.34, -16.02], CREAM_BLUSH),
	...plant('galeria', 'planta', -7.55, -16.18, 1.5),

	...plant('galeria', 'planta', -7.55, -10.85, 1.3)
];

const escritorio: Piece[] = [
	...rug('escritorio', [1.0, 2.75], [-14.25, -12.45], RED_800, RED_600),

	// mesa sob o painel do veredito: a tela do notebook para antes da borda de baixo dele (1.0)
	part('escritorio', 'mesa/tampo', [2.2, 2.9], [0.71, 0.75], [-14.15, -12.55], WOOD),
	...legs('escritorio', 'mesa/pe', [2.2, 2.9], [-14.15, -12.55], 0.71, WOOD_DARK),
	part('escritorio', 'mesa/gaveteiro', [2.25, 2.85], [0.2, 0.71], [-14.09, -13.69], WOOD_DARK),
	part('escritorio', 'mesa/caneca', [2.45, 2.54], [0.75, 0.86], [-12.85, -12.76], RED_500),
	part('escritorio', 'mesa/papeis', [2.3, 2.6], [0.75, 0.77], [-13.95, -13.65], CREAM),
	part('escritorio', 'notebook/base', [2.35, 2.62], [0.75, 0.77], [-13.53, -13.17], INK),
	part('escritorio', 'notebook/tela', [2.62, 2.65], [0.75, 0.99], [-13.53, -13.17], INK),
	part('escritorio', 'notebook/brilho', [2.61, 2.62], [0.78, 0.96], [-13.5, -13.2], CREAM_BLUSH),

	...legs('escritorio', 'cadeira/pe', [1.72, 2.18], [-13.58, -13.12], 0.42, INK),
	part('escritorio', 'cadeira/assento', [1.72, 2.18], [0.42, 0.5], [-13.58, -13.12], RED_600),
	part('escritorio', 'cadeira/encosto', [1.72, 1.79], [0.5, 0.95], [-13.58, -13.12], RED_600),

	// as paredes são todas do Conselho: sobra só a planta baixa do canto, sob o painel da parede norte
	...plant('escritorio', 'planta', -2.65, -16.15, 0.55)
];

const varanda: Piece[] = [
	...rug('varanda', [-2.2, -0.6], [-19.0, -17.4], TERRACOTTA, CREAM_SHADE),

	// banco de jardim encostado no parapeito norte
	...legs('varanda', 'banco/pe', [-1.4, 0.2], [-19.85, -19.35], 0.4, WOOD_DARK),
	part('varanda', 'banco/assento', [-1.4, 0.2], [0.4, 0.46], [-19.85, -19.35], WOOD),
	part('varanda', 'banco/encosto', [-1.4, 0.2], [0.56, 0.85], [-19.88, -19.82], WOOD),
	part('varanda', 'banco/montante', [-1.35, -1.29], [0.46, 0.56], [-19.87, -19.82], WOOD_DARK),
	part('varanda', 'banco/montante', [0.09, 0.15], [0.46, 0.56], [-19.87, -19.82], WOOD_DARK),
	part('varanda', 'banco/almofada', [-1.25, -0.85], [0.46, 0.55], [-19.75, -19.45], RED_400),

	// mesinha no canto leste
	part('varanda', 'mesa-lateral/base', [2.15, 2.45], [0, 0.04], [-18.55, -18.25], INK),
	part('varanda', 'mesa-lateral/haste', [2.27, 2.33], [0.04, 0.6], [-18.43, -18.37], INK),
	part('varanda', 'mesa-lateral/tampo', [2.0, 2.6], [0.6, 0.64], [-18.7, -18.1], WOOD),
	part('varanda', 'mesa-lateral/xicara', [2.25, 2.34], [0.64, 0.73], [-18.45, -18.36], CREAM),

	...plant('varanda', 'vaso', -2.6, -19.6, 1.1),
	...plant('varanda', 'vaso', 2.55, -19.6, 1.3),
	...plant('varanda', 'vaso', -2.6, -16.85, 0.7)
];

export const FURNITURE: Piece[] = [
	...entrada,
	...sala,
	...cozinha,
	...galeria,
	...escritorio,
	...varanda
];
