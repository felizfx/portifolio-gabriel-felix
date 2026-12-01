/** Duração de uma piscada (fechar e abrir). */
export const BLINK_MS = 180;
const MIN_DELAY_MS = 3000;
const MAX_DELAY_MS = 6000;
const DOUBLE_BLINK_CHANCE = 0.2;

/** Tempo até a próxima piscada. */
export function nextBlinkDelay(rng: () => number): number {
	return MIN_DELAY_MS + rng() * (MAX_DELAY_MS - MIN_DELAY_MS);
}

export function isDoubleBlink(rng: () => number): boolean {
	return rng() < DOUBLE_BLINK_CHANCE;
}

/** Quanto o olho está fechado (0 aberto, 1 fechado) `elapsedMs` depois de a piscada começar. */
export function blinkClosed(elapsedMs: number): number {
	const progress = elapsedMs / BLINK_MS;
	if (!(progress >= 0 && progress <= 1)) return 0;
	const tri = 1 - Math.abs(2 * progress - 1);
	return tri * tri * (3 - 2 * tri);
}

/**
 * A linha `y` da abertura do olho está coberta pela pálpebra?
 * As pálpebras vêm de cima e de baixo e se encontram no meio.
 */
export function lidCovers(y: number, halfHeight: number, closed: number): boolean {
	if (!(closed > 0)) return false;
	const edge = (halfHeight + 0.5) * (1 - Math.min(1, closed));
	return Math.abs(y) + 0.5 > edge;
}
