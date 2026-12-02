import type { Pose } from './morph';
import type { Slot } from './types';

/**
 * Construção "em areia": os cubos caem como grãos, um pouco de cada vez, e a forma vai
 * aparecendo de baixo para cima. Cada cubo tem o seu grão, que diz quando ele começa a
 * cair, de onde vem e quanto tempo leva.
 */
export type Grain = {
	/** quando o cubo começa a cair, em ms desde o início */
	delay: number;
	/** quanto tempo a queda leva */
	duration: number;
	/** de quantas células acima do lugar final ele parte */
	height: number;
	/** desvio lateral na partida; some até o pouso */
	driftX: number;
	driftZ: number;
	/** giro na partida; some até o pouso */
	spin: number;
};

/** Duração total da construção. */
export const SAND_MS = 4200;
const FALL_MS = 620;
/** Espalhamento no tempo: sem ele o olho subiria em fileiras certinhas, com ele parece areia. */
const JITTER_MS = 520;
const BUILD_MS = SAND_MS - FALL_MS - JITTER_MS;

export function sandGrains(slots: Slot[], rng: () => number): Grain[] {
	const ys = slots.map((slot) => slot.y);
	const zs = slots.map((slot) => slot.z);
	const minY = Math.min(...ys);
	const spanY = Math.max(...ys) - minY || 1;
	const minZ = Math.min(...zs);
	const spanZ = Math.max(...zs) - minZ || 1;

	return slots.map((slot) => {
		// de baixo para cima; em cada altura, o fundo primeiro e a frente por último
		const order = 0.88 * ((slot.y - minY) / spanY) + 0.12 * ((slot.z - minZ) / spanZ);
		return {
			delay: order * BUILD_MS + rng() * JITTER_MS,
			duration: FALL_MS,
			height: 12 + rng() * 10,
			driftX: (rng() - 0.5) * 3,
			driftZ: (rng() - 0.5) * 3,
			spin: (rng() - 0.5) * Math.PI * 3
		};
	});
}

/** Onde está um cubo `elapsedMs` depois de a construção começar. Antes da vez dele, fica invisível. */
export function sandPose(slot: Slot, grain: Grain, elapsedMs: number, out: Pose): Pose {
	out.r = slot.r;
	out.g = slot.g;
	out.b = slot.b;
	out.x = slot.x;
	out.y = slot.y;
	out.z = slot.z;
	out.rotX = 0;
	out.rotY = 0;

	const since = elapsedMs - grain.delay;
	if (!(since > 0)) {
		out.scale = 0;
		return out;
	}
	if (since >= grain.duration) {
		out.scale = slot.scale;
		return out;
	}

	const t = since / grain.duration;
	const left = 1 - t * t; // queda acelerada, como sob gravidade
	const settle = 1 - t;
	out.x = slot.x + grain.driftX * settle;
	out.y = slot.y + grain.height * left;
	out.z = slot.z + grain.driftZ * settle;
	out.rotX = grain.spin * settle;
	out.rotY = grain.spin * 0.7 * settle;
	// o grão surge pequeno e cresce até o tamanho do cubo
	out.scale = slot.scale * (0.45 + 0.55 * Math.min(1, t * 2.5));
	return out;
}
