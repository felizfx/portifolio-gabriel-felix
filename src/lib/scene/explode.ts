import type { Slot } from './types';

/**
 * Surpresa escondida: clicar na pupila explode o olho. Os cubos são arremessados a partir
 * do centro e caem pelo cenário (a física fica em debris.ts); passado EXPLODE_MS o olho é reconstruído.
 */
export type Burst = {
	/** velocidade inicial, em células por segundo */
	vx: number;
	vy: number;
	vz: number;
	/** giro, em radianos por segundo */
	spin: number;
};

/** Tempo entre o clique e o começo da reconstrução. */
export const EXPLODE_MS = 3000;
/** Gravidade da explosão, em células do olho por segundo ao quadrado. */
export const EXPLODE_GRAVITY = 34;

export function burstFor(slots: Slot[], rng: () => number): Burst[] {
	return slots.map((slot) => {
		// direção: do centro do olho para fora, sempre um pouco para a frente e com acaso
		const dx = slot.x + (rng() - 0.5) * 2;
		const dy = slot.y + (rng() - 0.5) * 2;
		const dz = 3 + rng() * 6;
		const length = Math.hypot(dx, dy, dz) || 1;
		const speed = 16 + rng() * 26;
		return {
			vx: (dx / length) * speed,
			vy: (dy / length) * speed + 6, // um empurrão para cima deixa o arco mais bonito
			vz: (dz / length) * speed,
			spin: (rng() - 0.5) * 14
		};
	});
}

/** O ponto (x, y) está dentro do círculo de centro (cx, cy) e raio r? */
export function withinRadius(x: number, y: number, cx: number, cy: number, radius: number): boolean {
	if (!(radius > 0)) return false;
	return Math.hypot(x - cx, y - cy) <= radius;
}
