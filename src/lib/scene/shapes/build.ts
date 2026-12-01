import type { Voxel } from '../types';

/**
 * Peças para montar objetos de voxel apoiados no chão.
 * Coordenadas em células: a célula (0,0,0) ocupa de 0 a 1 em cada eixo, então
 * um objeto com y0 = 0 fica exatamente em cima do tapete da estação.
 */
type ColorAt = string | ((x: number, y: number, z: number) => string | null);

const cell = (x: number, y: number, z: number, color: string): Voxel => ({
	x: x + 0.5,
	y: y + 0.5,
	z: z + 0.5,
	color,
	part: 'body'
});

/** Caixa de w×h×d células a partir de (x0,y0,z0). Com `hollow`, só a casca. */
export function box(
	x0: number,
	y0: number,
	z0: number,
	w: number,
	h: number,
	d: number,
	color: ColorAt,
	hollow = false
): Voxel[] {
	const voxels: Voxel[] = [];
	for (let x = 0; x < w; x++) {
		for (let y = 0; y < h; y++) {
			for (let z = 0; z < d; z++) {
				const inside = x > 0 && x < w - 1 && y > 0 && y < h - 1 && z > 0 && z < d - 1;
				if (hollow && inside) continue;
				const picked = typeof color === 'string' ? color : color(x, y, z);
				if (picked) voxels.push(cell(x0 + x, y0 + y, z0 + z, picked));
			}
		}
	}
	return voxels;
}

/** Desenho 2D em pé (plano XY), com `depth` células de espessura. Linha 0 é o topo. */
export function sprite(
	x0: number,
	y0: number,
	z0: number,
	rows: string[],
	palette: Record<string, string>,
	depth = 1
): Voxel[] {
	const voxels: Voxel[] = [];
	rows.forEach((row, rowIndex) => {
		[...row].forEach((char, column) => {
			const color = palette[char];
			if (!color) return;
			for (let z = 0; z < depth; z++) {
				voxels.push(cell(x0 + column, y0 + rows.length - 1 - rowIndex, z0 + z, color));
			}
		});
	});
	return voxels;
}

/** Cilindro em pé, só a casca, centrado em (cx, cz). */
export function cylinder(
	cx: number,
	y0: number,
	cz: number,
	radius: number,
	height: number,
	color: (y: number) => string
): Voxel[] {
	const voxels: Voxel[] = [];
	const inDisc = (x: number, z: number) => x * x + z * z <= radius * radius + 0.5;
	for (let y = 0; y < height; y++) {
		for (let x = -radius; x <= radius; x++) {
			for (let z = -radius; z <= radius; z++) {
				if (!inDisc(x, z)) continue;
				const edge = !inDisc(x + 1, z) || !inDisc(x - 1, z) || !inDisc(x, z + 1) || !inDisc(x, z - 1);
				const cap = y === 0 || y === height - 1;
				if (edge || cap) voxels.push(cell(cx + x - 0.5, y0 + y, cz + z - 0.5, color(y)));
			}
		}
	}
	return voxels;
}
