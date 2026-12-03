import type { ShapeId } from './types';

export type Vec3 = { x: number; y: number; z: number };

/**
 * Uma estação por seção da página. A câmera voa de uma para a outra conforme a rolagem,
 * e o olho (mascote) vai junto. Posições de câmera, alvo e mascote são relativas a `center`.
 */
export type Station = {
	/** centro do tapete, no chão */
	center: Vec3;
	/** onde a câmera fica */
	camera: Vec3;
	/** para onde a câmera olha */
	target: Vec3;
	/** onde o olho flutua */
	mascot: Vec3;
	/** tamanho do olho (1 = 21 voxels de largura) */
	mascotScale: number;
	/** objeto montado sobre o tapete */
	prop: Exclude<ShapeId, 'eye'> | null;
};

/** Tapete sob cada estação. */
export const MAT = { width: 52, depth: 30, height: 0.6 };

const SPACING = 64;
const at = (index: number, z = 0): Vec3 => ({ x: index * SPACING, y: 0, z });

export const STATIONS: Station[] = [
	{
		// Início: o olho, grande e de frente
		center: at(0),
		camera: { x: 0, y: 13, z: 52 },
		target: { x: 0, y: 8, z: 0 },
		mascot: { x: 0, y: 9, z: 0 },
		mascotScale: 1,
		prop: null
	},
	{
		// Sobre: notebook, visto de cima pela esquerda
		center: at(1, -8),
		camera: { x: -8, y: 24, z: 46 },
		target: { x: 1, y: 5, z: 0 },
		mascot: { x: 7, y: 14, z: -3 },
		mascotScale: 0.4,
		prop: 'laptop'
	},
	{
		// Trajetória: escada, vista pela direita; o olho pousa no degrau atual
		center: at(2, 6),
		camera: { x: 6, y: 15, z: 37 },
		target: { x: 0, y: 5, z: 0 },
		mascot: { x: 4, y: 10.5, z: 0 },
		mascotScale: 0.4,
		prop: 'stairs'
	},
	{
		// Conselho: o olho no centro, de frente, com os membros girando em volta dele
		center: at(3),
		camera: { x: 0, y: 10, z: 50 },
		target: { x: 0, y: 9, z: 0 },
		mascot: { x: 0, y: 9, z: 0 },
		mascotScale: 0.42,
		prop: null
	},
	{
		// Skills: banco, serviços e nuvem, bem de cima
		center: at(4, -6),
		camera: { x: -5, y: 32, z: 40 },
		target: { x: 2, y: 5, z: 0 },
		mascot: { x: 0.5, y: 13, z: -5 },
		mascotScale: 0.4,
		prop: 'stack'
	},
	{
		// Contato: o olho volta a ficar grande, ao lado do envelope
		center: at(5),
		camera: { x: 7, y: 12, z: 58 },
		target: { x: 7, y: 8, z: 0 },
		mascot: { x: -3.5, y: 9, z: 0 },
		mascotScale: 0.6,
		prop: 'envelope'
	}
];

/** Índice da estação do conselho, onde o enquadramento centraliza o olho. */
export const COUNCIL_STATION = 3;
