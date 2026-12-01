export type VoxelPart = 'frame' | 'sclera' | 'iris' | 'pupil' | 'glint' | 'body';

export type Voxel = { x: number; y: number; z: number; color: string; part: VoxelPart };

export type ShapeId = 'eye' | 'laptop' | 'stairs' | 'stack' | 'envelope';

export type Shape = { id: ShapeId; voxels: Voxel[] };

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
};
