import { STATIONS } from './stations';

/** Onde a câmera está (x,y,z) e para onde olha (tx,ty,tz). */
export type CameraPose = { x: number; y: number; z: number; tx: number; ty: number; tz: number };
export type MascotPose = { x: number; y: number; z: number; scale: number };

/** Fração do trecho em que a câmera fica parada em cada ponta, para o texto ser lido. */
const DWELL = 0.15;
const CAMERA_ARC = 5;
const MASCOT_ARC = 3;

const clamp01 = (value: number) => (value > 0 ? (value < 1 ? value : 1) : 0);
const smooth = (value: number) => value * value * (3 - 2 * value);
const mix = (from: number, to: number, e: number) => from * (1 - e) + to * e;

/**
 * Converte a posição contínua da rolagem (1.5 = meio do caminho entre as estações 1 e 2)
 * em: estação de partida, estação de chegada e o quanto do voo já aconteceu.
 */
function leg(position: number): { from: number; to: number; e: number } {
	const last = STATIONS.length - 1;
	const safe = Number.isFinite(position) ? Math.min(last, Math.max(0, position)) : 0;
	const from = Math.min(last - 1, Math.floor(safe));
	const t = safe - from;
	return { from, to: from + 1, e: smooth(clamp01((t - DWELL) / (1 - 2 * DWELL))) };
}

export function cameraPose(position: number, out: CameraPose): CameraPose {
	const { from, to, e } = leg(position);
	const a = STATIONS[from];
	const b = STATIONS[to];
	out.x = mix(a.center.x + a.camera.x, b.center.x + b.camera.x, e);
	out.y = mix(a.center.y + a.camera.y, b.center.y + b.camera.y, e) + CAMERA_ARC * 4 * e * (1 - e);
	out.z = mix(a.center.z + a.camera.z, b.center.z + b.camera.z, e);
	out.tx = mix(a.center.x + a.target.x, b.center.x + b.target.x, e);
	out.ty = mix(a.center.y + a.target.y, b.center.y + b.target.y, e);
	out.tz = mix(a.center.z + a.target.z, b.center.z + b.target.z, e);
	return out;
}

/** O olho voa em arco de uma estação para a outra, mudando de tamanho no caminho. */
export function mascotPose(position: number, out: MascotPose): MascotPose {
	const { from, to, e } = leg(position);
	const a = STATIONS[from];
	const b = STATIONS[to];
	out.x = mix(a.center.x + a.mascot.x, b.center.x + b.mascot.x, e);
	out.y = mix(a.center.y + a.mascot.y, b.center.y + b.mascot.y, e) + MASCOT_ARC * 4 * e * (1 - e);
	out.z = mix(a.center.z + a.mascot.z, b.center.z + b.mascot.z, e);
	out.scale = mix(a.mascotScale, b.mascotScale, e);
	return out;
}

/**
 * Quanto o objeto de uma estação está montado (0 = cubos soltos, 1 = pronto).
 * Ele se monta enquanto a câmera chega e se desfaz quando ela vai embora.
 */
export function assembly(position: number, stationIndex: number): number {
	if (!Number.isFinite(position)) return 0;
	const distance = Math.abs(position - stationIndex);
	return 1 - smooth(clamp01((distance - 0.3) / 0.5));
}
