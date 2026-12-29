/**
 * Sombras de contato: a mancha escura no chão sob cada móvel. As lâmpadas da casa não projetam
 * sombra (só o sol projeta), e sem essa mancha os móveis parecem flutuar.
 */

import type { Box } from './shell';

/** Retângulo no chão sob um móvel; `y` é a altura do que há embaixo dele (chão, tapete, soleira). */
export type Footprint = { x0: number; x1: number; z0: number; z1: number; y: number };

/** Tapetes, capachos e lajotas não fazem sombra: são baixos e largos (a base do abajur é só baixa). */
const FLAT = { height: 0.06, width: 0.6 };
/** Só o que está perto do chão conta para a mancha: a cúpula do abajur não alarga a da base. */
const LOW = 0.5;
/** Peças a menos disto uma da outra são o mesmo móvel. */
const TOUCH = 0.01;

const bottom = (b: Box) => b.y - b.h / 2;
const top = (b: Box) => b.y + b.h / 2;

function touching(a: Box, b: Box): boolean {
	return (
		Math.abs(a.x - b.x) <= (a.w + b.w) / 2 + TOUCH &&
		Math.abs(a.y - b.y) <= (a.h + b.h) / 2 + TOUCH &&
		Math.abs(a.z - b.z) <= (a.d + b.d) / 2 + TOUCH
	);
}

/** Junta as caixas que se encostam em móveis (componentes conexos). */
function furnitureOf(boxes: Box[]): Box[][] {
	const group = boxes.map((_, i) => i);
	const find = (i: number): number => (group[i] === i ? i : (group[i] = find(group[i])));
	for (let i = 0; i < boxes.length; i++) {
		for (let j = i + 1; j < boxes.length; j++) {
			if (touching(boxes[i], boxes[j])) group[find(i)] = find(j);
		}
	}
	const pieces = new Map<number, Box[]>();
	boxes.forEach((box, i) => {
		const key = find(i);
		pieces.set(key, [...(pieces.get(key) ?? []), box]);
	});
	return [...pieces.values()];
}

/** A área do chão sob cada móvel apoiado nele; os presos só à parede ou ao teto não entram. */
export function footprints(boxes: Box[]): Footprint[] {
	const isFlat = (b: Box) => top(b) <= FLAT.height && Math.max(b.w, b.d) > FLAT.width;
	const flat = boxes.filter(isFlat);
	const standing = boxes.filter((b) => !isFlat(b));
	return furnitureOf(standing).flatMap((piece) => {
		const low = piece.filter((b) => bottom(b) <= LOW);
		const floor = Math.min(...piece.map(bottom));
		if (floor > FLAT.height) return [];
		const area = {
			x0: Math.min(...low.map((b) => b.x - b.w / 2)),
			x1: Math.max(...low.map((b) => b.x + b.w / 2)),
			z0: Math.min(...low.map((b) => b.z - b.d / 2)),
			z1: Math.max(...low.map((b) => b.z + b.d / 2))
		};
		const under = flat.filter(
			(b) =>
				b.x - b.w / 2 < area.x1 &&
				b.x + b.w / 2 > area.x0 &&
				b.z - b.d / 2 < area.z1 &&
				b.z + b.d / 2 > area.z0
		);
		return [{ ...area, y: Math.max(0, ...under.map(top)) }];
	});
}
