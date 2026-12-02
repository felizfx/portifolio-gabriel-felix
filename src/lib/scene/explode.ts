import type { Pose } from './morph';
import type { Slot } from './types';

/**
 * Surpresa escondida: clicar na pupila explode o olho. Os cubos são arremessados a partir
 * do centro, caem com a gravidade e somem; passado EXPLODE_MS o olho é reconstruído.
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
const GRAVITY = 34;
/** Os cubos começam a encolher aqui e somem por completo no fim do intervalo. */
const FADE_FROM_S = 1.1;
const FADE_FOR_S = 0.8;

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

/** Onde está um cubo `elapsedMs` depois do clique. */
export function explodePose(slot: Slot, burst: Burst, elapsedMs: number, out: Pose): Pose {
	const t = elapsedMs > 0 ? elapsedMs / 1000 : 0;
	out.r = slot.r;
	out.g = slot.g;
	out.b = slot.b;
	out.x = slot.x + burst.vx * t;
	out.y = slot.y + burst.vy * t - 0.5 * GRAVITY * t * t;
	out.z = slot.z + burst.vz * t;
	out.rotX = burst.spin * t;
	out.rotY = burst.spin * 0.6 * t;
	const fade = Math.min(1, Math.max(0, (t - FADE_FROM_S) / FADE_FOR_S));
	out.scale = slot.scale * (1 - fade);
	return out;
}

/** O ponto (x, y) está dentro do círculo de centro (cx, cy) e raio r? */
export function withinRadius(x: number, y: number, cx: number, cy: number, radius: number): boolean {
	if (!(radius > 0)) return false;
	return Math.hypot(x - cx, y - cy) <= radius;
}
