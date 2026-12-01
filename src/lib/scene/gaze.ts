/** Quanto a íris pode se deslocar do centro, em voxels. */
export const GAZE_MAX = 2.2;

export type Gaze = { dx: number; dy: number };

/** Deslocamento da íris para um ponteiro normalizado em -1..1 (x para a direita, y para cima). */
export function gazeOffset(pointerX: number, pointerY: number): Gaze {
	if (!Number.isFinite(pointerX) || !Number.isFinite(pointerY)) return { dx: 0, dy: 0 };
	const length = Math.hypot(pointerX, pointerY);
	const shrink = length > 1 ? 1 / length : 1;
	return { dx: pointerX * shrink * GAZE_MAX, dy: pointerY * shrink * GAZE_MAX };
}

/** Olhar passeando devagar, para quando não há ponteiro (toque, teclado). */
export function idleGaze(timeMs: number): Gaze {
	return {
		dx: GAZE_MAX * 0.7 * Math.sin(timeMs / 1700),
		dy: GAZE_MAX * 0.4 * Math.sin(timeMs / 2300 + 1)
	};
}

/**
 * Posição do ponteiro nas mesmas coordenadas em que a câmera projeta a cena (-1..1, y para cima).
 * Não desconta o enquadramento deslocado: a projeção do olho já inclui esse deslocamento.
 */
export function pointerToNdc(clientX: number, clientY: number, width: number, height: number): { x: number; y: number } {
	if (!(width > 0) || !(height > 0)) return { x: 0, y: 0 };
	return { x: (clientX / width) * 2 - 1, y: 1 - (clientY / height) * 2 };
}
