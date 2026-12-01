import type { Fx } from '../fx';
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

/**
 * Massa arredondada feita da união de esferas (nuvem), só a casca.
 * `balls` são [x, y, z, raio] relativos a (x0, y0, z0); `floor` achata a parte de baixo.
 */
export function blob(
	x0: number,
	y0: number,
	z0: number,
	balls: [number, number, number, number][],
	floor: number,
	color: (y: number) => string
): Voxel[] {
	const inside = (x: number, y: number, z: number) =>
		y >= floor && balls.some(([bx, by, bz, r]) => (x - bx) ** 2 + (y - by) ** 2 + (z - bz) ** 2 <= r * r);
	const reach = Math.ceil(Math.max(...balls.map(([bx, by, bz, r]) => Math.max(Math.abs(bx), Math.abs(by), Math.abs(bz)) + r)));
	const voxels: Voxel[] = [];
	for (let x = -reach; x <= reach; x++) {
		for (let y = -reach; y <= reach; y++) {
			for (let z = -reach; z <= reach; z++) {
				if (!inside(x, y, z)) continue;
				const surface =
					!inside(x + 1, y, z) || !inside(x - 1, y, z) || !inside(x, y + 1, z) ||
					!inside(x, y - 1, z) || !inside(x, y, z + 1) || !inside(x, y, z - 1);
				if (surface) voxels.push(cell(x0 + x, y0 + y, z0 + z, color(y)));
			}
		}
	}
	return voxels;
}

/** Resolução dos objetos: cada voxel mede meio "cubo" do mundo. */
export const PROP_UNIT = 0.5;

/** Dá um efeito animado aos voxels para os quais `pick` devolver um. */
export function withFx(voxels: Voxel[], pick: (voxel: Voxel, index: number) => Fx | undefined): Voxel[] {
	return voxels.map((voxel, index) => {
		const fx = pick(voxel, index);
		return fx ? { ...voxel, fx } : voxel;
	});
}
