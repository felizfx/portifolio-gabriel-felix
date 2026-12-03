/**
 * Física dos cubos do olho depois da explosão: eles caem, quicam no chão, batem nos objetos
 * da cena e param onde caírem. O cenário é um mapa de alturas: para cada ponto (x, z), a
 * altura do que existe ali (chão, bancada ou o topo de um objeto).
 */
export type Debris = {
	x: number;
	y: number;
	z: number;
	vx: number;
	vy: number;
	vz: number;
	rotX: number;
	rotY: number;
	/** giro no ar, em radianos por segundo */
	spin: number;
	/** metade do lado do cubo */
	half: number;
	resting: boolean;
};

/** Altura do cenário no ponto (x, z). */
export type Terrain = (x: number, z: number) => number;

/** Quanto da velocidade sobra depois de quicar no chão e de bater numa lateral. */
const BOUNCE = 0.42;
const WALL_BOUNCE = 0.35;
/** A cada quique o cubo perde parte da velocidade horizontal. */
const FRICTION = 0.62;
/** Os cubos encolhem no fim da explosão, para dar lugar à reconstrução. */
const SHRINK_MS = 450;
const QUARTER = Math.PI / 2;

/** Avança um cubo em `dt` segundos. `gravity` em unidades por segundo ao quadrado. */
export function stepDebris(d: Debris, dt: number, gravity: number, terrain: Terrain): void {
	if (d.resting || !(dt > 0)) return;
	d.vy -= gravity * dt;
	let x = d.x + d.vx * dt;
	let z = d.z + d.vz * dt;
	let y = d.y + d.vy * dt;
	const feet = d.y - d.half;

	// lateral: o que vem pela frente é mais alto que um degrau e o cubo não passa por cima
	let floor = terrain(x, z);
	if (floor > feet + d.half && y - d.half < floor) {
		d.vx = -d.vx * WALL_BOUNCE;
		d.vz = -d.vz * WALL_BOUNCE;
		x = d.x;
		z = d.z;
		floor = terrain(x, z);
	}

	if (y - d.half <= floor) {
		y = floor + d.half;
		const speed = Math.hypot(d.vx, d.vz);
		// devagar o bastante: para, deitado reto no chão
		if (Math.abs(d.vy) < gravity * 0.09 && speed < gravity * 0.05) {
			d.vx = d.vy = d.vz = 0;
			d.rotX = Math.round(d.rotX / QUARTER) * QUARTER;
			d.rotY = Math.round(d.rotY / QUARTER) * QUARTER;
			d.resting = true;
		} else {
			d.vy = Math.abs(d.vy) < gravity * 0.09 ? 0 : -d.vy * BOUNCE;
			d.vx *= FRICTION;
			d.vz *= FRICTION;
			d.spin *= FRICTION;
		}
	}

	d.x = x;
	d.y = y;
	d.z = z;
	if (!d.resting) {
		d.rotX += d.spin * dt;
		d.rotY += d.spin * 0.6 * dt;
	}
}

/** Tamanho relativo dos cubos: inteiros no chão, encolhendo até sumir no fim do intervalo. */
export function debrisScale(elapsedMs: number, totalMs: number): number {
	const left = totalMs - elapsedMs;
	if (left >= SHRINK_MS) return 1;
	return left > 0 ? left / SHRINK_MS : 0;
}

/**
 * Monta o mapa de alturas a partir dos voxels dos objetos (posição do centro e tamanho, no
 * mundo). Cada coluna de 1×1 guarda o topo do voxel mais alto; fora delas vale `ground`.
 */
export function heightField(voxels: { x: number; y: number; z: number; size: number }[], ground: Terrain): Terrain {
	const columns = new Map<number, number>();
	const key = (x: number, z: number) => Math.floor(x) * 4096 + Math.floor(z);
	for (const voxel of voxels) {
		const k = key(voxel.x, voxel.z);
		const top = voxel.y + voxel.size / 2;
		const known = columns.get(k);
		if (known === undefined || top > known) columns.set(k, top);
	}
	return (x, z) => {
		const base = ground(x, z);
		const top = columns.get(key(x, z));
		return top !== undefined && top > base ? top : base;
	};
}
