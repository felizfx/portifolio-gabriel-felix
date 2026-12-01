import type { Voxel, VoxelPart } from '../types';

export type Palette = Record<string, { color: string; part: VoxelPart }>;

const EMPTY = new Set([' ', '.']);

/**
 * Converte linhas de texto em voxels. Linha 0 é o topo; ' ' e '.' são vazios.
 * O resultado é centrado na origem (pela caixa da grade), com y para cima e espaçamento 1.
 * `depth` repete a grade em z; a camada da frente (maior z) vem primeiro na lista,
 * para que cortes por orçamento (ver fitShape) preservem a face visível.
 */
export function parseGrid(rows: string[], palette: Palette, depth = 1): Voxel[] {
	const width = Math.max(0, ...rows.map((row) => row.length));
	const offsetX = (width - 1) / 2;
	const offsetY = (rows.length - 1) / 2;
	const offsetZ = (depth - 1) / 2;
	const voxels: Voxel[] = [];

	for (let layer = depth - 1; layer >= 0; layer--) {
		rows.forEach((row, rowIndex) => {
			[...row].forEach((char, column) => {
				if (EMPTY.has(char)) return;
				const entry = palette[char];
				if (!entry) throw new Error(`Caractere "${char}" não está na paleta da grade`);
				voxels.push({
					x: column - offsetX,
					y: offsetY - rowIndex,
					z: layer - offsetZ,
					color: entry.color,
					part: entry.part
				});
			});
		});
	}
	return voxels;
}

/** Move os voxels para que o centro de massa fique na origem (formas assimétricas). */
export function recenter(voxels: Voxel[]): Voxel[] {
	if (voxels.length === 0) return voxels;
	const mean = (pick: (v: Voxel) => number) =>
		voxels.reduce((sum, v) => sum + pick(v), 0) / voxels.length;
	const cx = mean((v) => v.x);
	const cy = mean((v) => v.y);
	const cz = mean((v) => v.z);
	return voxels.map((v) => ({ ...v, x: v.x - cx, y: v.y - cy, z: v.z - cz }));
}
