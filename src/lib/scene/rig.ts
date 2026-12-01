import { STATIONS } from './stations';

/** Onde a câmera está (x,y,z) e para onde olha (tx,ty,tz). */
export type CameraPose = { x: number; y: number; z: number; tx: number; ty: number; tz: number };
export type MascotPose = { x: number; y: number; z: number; scale: number };

const CAMERA_ARC = 3;
const MASCOT_ARC = 3;

const clamp01 = (value: number) => (value > 0 ? (value < 1 ? value : 1) : 0);
const smooth = (value: number) => value * value * (3 - 2 * value);
const mix = (from: number, to: number, t: number) => from * (1 - t) + to * t;

/** Curva de Catmull-Rom: passa por p1 (t=0) e p2 (t=1), usando p0 e p3 para suavizar a chegada e a saída. */
function spline(p0: number, p1: number, p2: number, p3: number, t: number): number {
	const t2 = t * t;
	const t3 = t2 * t;
	return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
}

/**
 * Converte a posição contínua da rolagem (1.5 = meio do caminho entre as estações 1 e 2)
 * em: estação de partida e fração do trecho já percorrida. O movimento é proporcional à
 * rolagem o tempo todo — sem paradas nem arrancadas.
 */
function leg(position: number): { from: number; t: number } {
	const last = STATIONS.length - 1;
	const safe = Number.isFinite(position) ? Math.min(last, Math.max(0, position)) : 0;
	const from = Math.min(last - 1, Math.floor(safe));
	return { from, t: safe - from };
}

type Axis = 'x' | 'y' | 'z';
const station = (index: number) => STATIONS[Math.min(STATIONS.length - 1, Math.max(0, index))];

/** Valor de um ponto (câmera ou alvo) ao longo da curva que liga as estações. */
function along(from: number, t: number, part: 'camera' | 'target', axis: Axis): number {
	const at = (index: number) => station(index).center[axis] + station(index)[part][axis];
	return spline(at(from - 1), at(from), at(from + 1), at(from + 2), t);
}

export function cameraPose(position: number, out: CameraPose): CameraPose {
	const { from, t } = leg(position);
	out.x = along(from, t, 'camera', 'x');
	out.y = along(from, t, 'camera', 'y') + CAMERA_ARC * 4 * t * (1 - t);
	out.z = along(from, t, 'camera', 'z');
	out.tx = along(from, t, 'target', 'x');
	out.ty = along(from, t, 'target', 'y');
	out.tz = along(from, t, 'target', 'z');
	return out;
}

/** O olho voa em arco de uma estação para a outra, mudando de tamanho no caminho. */
export function mascotPose(position: number, out: MascotPose): MascotPose {
	const { from, t } = leg(position);
	const a = STATIONS[from];
	const b = STATIONS[from + 1];
	out.x = mix(a.center.x + a.mascot.x, b.center.x + b.mascot.x, t);
	out.y = mix(a.center.y + a.mascot.y, b.center.y + b.mascot.y, t) + MASCOT_ARC * 4 * t * (1 - t);
	out.z = mix(a.center.z + a.mascot.z, b.center.z + b.mascot.z, t);
	out.scale = mix(a.mascotScale, b.mascotScale, smooth(t));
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
