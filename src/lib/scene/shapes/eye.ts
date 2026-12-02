import type { Shape, Voxel, VoxelPart } from '../types';
import { CREAM, CREAM_BLUSH, CREAM_SHADE, INK, RED_400, RED_500, RED_600, RED_700, RED_800, WHITE } from './colors';

/**
 * O olho. É desenhado por fórmulas (não por grade de texto) para ter mais resolução,
 * sombreamento e volume: pálpebras grossas, esclera abaulada e recuada, íris em relevo.
 * Para mudar o desenho, mexa nas constantes e nas funções de cor abaixo.
 */
const HALF_W = 15; // o desenho vai de -15 a 15 (31 células)
const HALF_H = 9; // e de -9 a 9 (19 células)

/** Largura do olho no mundo, igual à da primeira versão (21 unidades). */
const WORLD_WIDTH = 21;
const UNIT = WORLD_WIDTH / (HALF_W * 2 + 1);

/** Metade da altura da abertura, em células. Usado pela piscada. */
export const EYE_HALF_HEIGHT = 6;

/** A esclera vai até a altura 4; a íris fica logo à frente dela, e a borda das pálpebras à frente da íris. */
export const IRIS_Z = 5;
const LID_HEIGHT = 6;

const IRIS_RADIUS = 5.3;
export const PUPIL_RADIUS = 2.3;

/** Contorno externo: um retângulo bem arredondado. */
const inOutline = (x: number, y: number) =>
	Math.abs(x / (HALF_W + 0.5)) ** 2.6 + Math.abs(y / (HALF_H + 0.5)) ** 2.6 <= 1;

/** Meia altura da abertura (formato de amêndoa) na coluna x; negativo = fechado. */
function openHalf(x: number): number {
	const reach = 12.6;
	if (Math.abs(x) >= reach) return -1;
	return (EYE_HALF_HEIGHT + 0.4) * Math.cos((x / reach) * (Math.PI / 2)) ** 0.75;
}
const inOpening = (x: number, y: number) => Math.abs(y) <= openHalf(x);

export type EyeCell = { x: number; y: number; color: string; part: VoxelPart };

function frameColor(x: number, y: number): string {
	const touchesOpening = inOpening(x + 1, y) || inOpening(x - 1, y) || inOpening(x, y + 1) || inOpening(x, y - 1);
	if (touchesOpening) return y > 0 ? RED_700 : RED_600; // delineado em cima, mais suave embaixo
	if (y >= 5) return RED_400; // luz na pálpebra de cima
	if (y <= -6) return RED_600; // sombra embaixo
	return RED_500;
}

function scleraColor(x: number, y: number): string {
	if (openHalf(x) - y < 1.7) return CREAM_SHADE; // sombra da pálpebra de cima
	if (Math.abs(x) > 9.5) return CREAM_BLUSH; // cantos rosados
	return CREAM;
}

/** Íris sobre a esclera: null fora dela. */
function irisCell(x: number, y: number): EyeCell | null {
	const r = Math.hypot(x, y);
	if (r > IRIS_RADIUS) return null;
	if ((x === -2 && (y === 2 || y === 1)) || (x === -1 && y === 2)) return { x, y, color: WHITE, part: 'glint' };
	if (x === 2 && y === -2) return { x, y, color: CREAM_SHADE, part: 'glint' };
	if (r <= PUPIL_RADIUS) return { x, y, color: INK, part: 'pupil' };
	if (r > 4.4) return { x, y, color: RED_800, part: 'iris' };
	if (r > 3.2) return { x, y, color: RED_700, part: 'iris' };
	return { x, y, color: RED_500, part: 'iris' };
}

/** Altura (z) da superfície da frente em cada célula. */
function baseHeight(x: number, y: number): number {
	if (inOpening(x, y)) {
		// esclera: calota, mais alta no centro
		return 1 + Math.round(3 * Math.sqrt(Math.max(0, 1 - (x / 14) ** 2 - (y / 8) ** 2)));
	}
	// pálpebras: a borda junto à abertura é a parte mais alta do olho — fica à frente da íris,
	// que passa por baixo dela ao olhar para os lados (nada de cortar cubos). Depois afina em degraus.
	const edge = Math.abs(x / (HALF_W + 0.5)) ** 2.6 + Math.abs(y / (HALF_H + 0.5)) ** 2.6;
	const nearOpening = inOpening(x, y - Math.sign(y)) || inOpening(x - Math.sign(x), y);
	if (nearOpening) return LID_HEIGHT;
	const secondRing = inOpening(x, y - 2 * Math.sign(y)) || inOpening(x - 2 * Math.sign(x), y);
	return secondRing ? LID_HEIGHT - 1 : edge < 0.6 ? LID_HEIGHT - 2 : LID_HEIGHT - 3;
}

function build(): { voxels: Voxel[]; cells: EyeCell[] } {
	const base: EyeCell[] = [];
	const iris: EyeCell[] = [];
	for (let y = HALF_H; y >= -HALF_H; y--) {
		for (let x = -HALF_W; x <= HALF_W; x++) {
			if (!inOutline(x, y)) continue;
			if (inOpening(x, y)) {
				base.push({ x, y, color: scleraColor(x, y), part: 'sclera' });
				const over = irisCell(x, y);
				if (over) iris.push(over);
			} else {
				base.push({ x, y, color: frameColor(x, y), part: 'frame' });
			}
		}
	}

	const heightAt = new Map(base.map((cell) => [`${cell.x},${cell.y}`, baseHeight(cell.x, cell.y)]));
	const height = (x: number, y: number) => heightAt.get(`${x},${y}`) ?? 0;

	const front: Voxel[] = [];
	const back: Voxel[] = [];
	for (const cell of base) {
		const top = height(cell.x, cell.y);
		// só os cubos visíveis: do vizinho mais baixo até o topo
		const lowest = Math.min(top, height(cell.x + 1, cell.y), height(cell.x - 1, cell.y), height(cell.x, cell.y + 1), height(cell.x, cell.y - 1));
		for (let z = top; z >= Math.max(1, lowest); z--) front.push({ ...cell, z });
		back.push({ x: cell.x, y: cell.y, z: 0, color: RED_600, part: 'frame' });
	}
	// Íris e pupila formam um disco plano à frente do ponto mais alto da esclera. Tem que ser um
	// plano só: se acompanhasse a curva, as bordas afundariam nos cubos vizinhos ao olhar para o lado.
	const raised: Voxel[] = iris.map((cell) => ({ ...cell, z: IRIS_Z }));

	const irisAt = new Map(iris.map((cell) => [`${cell.x},${cell.y}`, cell]));
	const cells = base.map((cell) => irisAt.get(`${cell.x},${cell.y}`) ?? cell);

	// ordem: íris, frente, costas
	return { voxels: [...raised, ...front, ...back], cells };
}

const built = build();

/** Desenho 2D do olho (uma célula por pixel), para o olho estático sem WebGL e o favicon. */
export const EYE_CELLS: EyeCell[] = built.cells;
export const EYE_SIZE = { width: HALF_W * 2 + 1, height: HALF_H * 2 + 1 };

export const eye: Shape = { id: 'eye', unit: UNIT, voxels: built.voxels };
