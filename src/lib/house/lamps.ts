/** As luminárias: o ponto de luz de cada cômodo e as caixas que o desenham. */

import { CREAM, CREAM_BLUSH, INK } from './colors';
import { room, WALL_H, type RoomId } from './plan';
import type { Box } from './shell';

/** `ceiling`: pendente no meio do cômodo. `wall`: arandela presa à parede sul do cômodo. */
export type Lamp = { room: RoomId; x: number; y: number; z: number; mount: 'ceiling' | 'wall' };

const SHADE = { side: 0.34, height: 0.24 };
const CORD = 0.03;
const SCONCE = { width: 0.2, height: 0.28, depth: 0.14 };
/** A luz fica logo abaixo da cúpula do pendente, e um pouco à frente da arandela. */
const BELOW_SHADE = 0.06;
const OFF_WALL = 0.3;

/** Pendente no centro do cômodo; `cord` é o comprimento do fio até a cúpula. */
function pendant(id: RoomId, cord: number): Lamp {
	const r = room(id);
	const y = WALL_H - cord - SHADE.height - BELOW_SHADE;
	return { room: id, x: (r.x0 + r.x1) / 2, y, z: (r.z0 + r.z1) / 2, mount: 'ceiling' };
}

// Na entrada, na cozinha e na galeria a câmera para de frente para a parede com a luz no caminho
// do olhar: ali o pendente fica rente ao teto, para não entrar na frente do painel.
// A varanda não tem teto: a luz dela é uma arandela na parede do escritório, ao lado da porta.
export const LAMPS: Lamp[] = [
	pendant('entrada', 0.08),
	pendant('sala', 0.3),
	pendant('cozinha', 0.08),
	pendant('galeria', 0.08),
	pendant('escritorio', 0.3),
	{ room: 'varanda', x: -1.0, y: 2.05, z: room('varanda').z1 - OFF_WALL, mount: 'wall' }
];

function part(x: number, y: [number, number], z: number, w: number, d: number, color: string): Box {
	return { x, y: (y[0] + y[1]) / 2, z, w, h: y[1] - y[0], d, color };
}

function lampBox(lamp: Lamp): Box[] {
	if (lamp.mount === 'wall') {
		const z = lamp.z + OFF_WALL - SCONCE.depth / 2;
		const [bottom, top] = [lamp.y - SCONCE.height / 2, lamp.y + SCONCE.height / 2];
		return [
			{ ...part(lamp.x, [bottom, top], z, SCONCE.width, SCONCE.depth, CREAM), glow: true },
			part(lamp.x, [top, top + 0.04], z, SCONCE.width + 0.06, SCONCE.depth, INK)
		];
	}
	const bottom = lamp.y + BELOW_SHADE;
	const top = bottom + SHADE.height;
	return [
		{ ...part(lamp.x, [bottom, top], lamp.z, SHADE.side, SHADE.side, CREAM_BLUSH), glow: true },
		part(lamp.x, [top, WALL_H], lamp.z, CORD, CORD, INK)
	];
}

export function lampBoxes(): Box[] {
	return LAMPS.flatMap(lampBox);
}
