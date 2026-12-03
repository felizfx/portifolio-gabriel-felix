/** Matemática da órbita dos membros do conselho em volta do olho. */
export type Point = { x: number; y: number; z: number };

/** Ângulo do membro `index` de `count`, com a volta inteira girada de `spin`. */
export function memberAngle(index: number, count: number, spin: number): number {
	return spin + (index / count) * Math.PI * 2;
}

/**
 * Ponto da órbita, relativo ao centro. A órbita é um círculo deitado (plano XZ) inclinado de
 * `tilt` radianos para a câmera: na frente (z positivo) o membro passa por baixo do olho e,
 * atrás, por cima. Assim ninguém cruza na frente dele.
 */
export function orbitPoint(angle: number, radius: number, tilt: number, out: Point): Point {
	const depth = Math.sin(angle) * radius;
	out.x = Math.cos(angle) * radius;
	out.y = -depth * Math.sin(tilt);
	out.z = depth * Math.cos(tilt);
	return out;
}

/**
 * Quanto falta girar a volta (pelo caminho mais curto, entre -π e π) para o membro `index`
 * ficar na frente, embaixo do olho: é para lá que ele vem quando é escolhido.
 */
export function spinToFront(index: number, count: number, spin: number): number {
	const turn = Math.PI / 2 - memberAngle(index, count, spin);
	const full = Math.PI * 2;
	return ((((turn + Math.PI) % full) + full) % full) - Math.PI;
}
