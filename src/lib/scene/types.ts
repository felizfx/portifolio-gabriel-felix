import type { Fx } from './fx';

export type VoxelPart = 'frame' | 'sclera' | 'iris' | 'pupil' | 'glint' | 'body';

export type Voxel = { x: number; y: number; z: number; color: string; part: VoxelPart; fx?: Fx };

export type ShapeId = 'eye' | 'laptop' | 'stairs' | 'stack' | 'envelope';

/** `unit` é o tamanho, no mundo, de um voxel desta forma (menor = mais resolução). */
export type Shape = { id: ShapeId; unit: number; voxels: Voxel[] };

/** Um cubo dentro de uma forma, já pronto para o renderizador (cor em 0..1). */
export type Slot = {
	x: number;
	y: number;
	z: number;
	r: number;
	g: number;
	b: number;
	scale: number;
	part: VoxelPart;
	fx?: Fx;
};
