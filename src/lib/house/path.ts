// Caminho da câmera: a pose em cada parada e em qualquer ponto da rolagem entre elas.

import { STOPS, type Stop } from './content';
import { doorBetween, EYE_H, inward, room, slotCenter, slotDepth } from './plan';

/** vfov em graus */
export type View = { aspect: number; vfov: number };
/** yaw 0 olha para -z e cresce virando para a esquerda; é rotation.y da câmera com ordem 'YXZ', e pitch é rotation.x. */
export type Pose = { x: number; y: number; z: number; yaw: number; pitch: number };
type Point = { x: number; z: number };

export const DOOR_OPEN = 1.9;
/** Pontos extras de passagem, antes e depois da porta; chave `${deId}>${paraId}`. */
export const VIA: Record<string, { before?: Point[]; after?: Point[] }> = {
	// anda de lado até ficar de frente para a porta: de viés, a tela em pé só mostraria parede
	'entrada>sobre': { before: [{ x: 1.45, z: -2.5 }] },
	// recua para o meio da galeria: do quadro à porta é só um passo, e virar ali daria de cara com o canto
	'empresa-1>conselho': { before: [{ x: -4.5, z: -13.7 }] }
};

const FACADE = { z: 4.5, pitch: -0.05 };
/**
 * Recuo diante do painel, como múltiplo da distância em que ele encheria a tela na altura e na
 * largura. Na altura sobra bastante: a parede de texto aparece junto com os móveis e o teto.
 */
const STAND_BACK = { height: 1.8, width: 1.08 };
/** Nunca mais perto da parede que isto: de mais perto só se vê parede, e o cômodo some. */
const NEAREST = 3.2;
/** Quanto antes e depois do centro da porta a câmera se alinha com ela. */
const DOOR_REACH = 0.6;
/** Fração do trecho, em cada ponta, em que a vista fica firme para a parede ser lida. */
const PLATEAU = 0.1;
/** Quanto a câmera ainda anda em cada ponta firme, em metros: devagar, mas nunca parada. */
const CREEP = 0.1;
/** Quantas telas de rolagem um trecho pode ter; `LEG_SCREENS` diz quantas cada um tem. */
export const MAX_SCREENS = 3;
const SAMPLES_PER_SEGMENT = 64;
const SAME_POINT = 1e-4;
const SAME_ANGLE = 1e-3;
const SAME_SIDE = 1e-3;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const smooth = (value: number) => value * value * (3 - 2 * value);
const smoothstep = (from: number, to: number, value: number) =>
	value >= to ? 1 : smooth(clamp((value - from) / (to - from), 0, 1));
const degrees = (radians: number) => (radians * 180) / Math.PI;
const mix = (from: number, to: number, t: number) => from * (1 - t) + to * t;
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.z - a.z);
/** Yaw de quem olha na direção (dx, dz). */
const yawTo = (dx: number, dz: number) => Math.atan2(-dx, -dz);
/** O mesmo ângulo que `angle`, na volta mais próxima de `reference`. */
const nearest = (angle: number, reference: number) =>
	angle - 2 * Math.PI * Math.round((angle - reference) / (2 * Math.PI));

export function viewFor(aspect: number): View {
	return { aspect, vfov: aspect >= 1 ? 55 : 75 };
}

export function forward(p: Pose): { x: number; y: number; z: number } {
	return {
		x: -Math.sin(p.yaw) * Math.cos(p.pitch),
		y: Math.sin(p.pitch),
		z: -Math.cos(p.yaw) * Math.cos(p.pitch)
	};
}

function poseAt(stop: Stop, view: View): Pose {
	if (!stop.slot) {
		const x = doorBetween('fora', 'entrada')!.center;
		return { x, y: EYE_H, z: FACADE.z, yaw: 0, pitch: FACADE.pitch };
	}
	const { width, height, side } = stop.slot;
	const span = 2 * Math.tan((view.vfov * Math.PI) / 360);
	const fitH = height / span;
	const fitW = width / (span * view.aspect);
	const d = clamp(
		Math.max(STAND_BACK.height * fitH, STAND_BACK.width * fitW),
		NEAREST,
		slotDepth(stop.slot) - 0.6
	);
	const center = slotCenter(stop.slot);
	const normal = inward(side);
	return {
		x: center.x + normal.x * d,
		y: EYE_H,
		z: center.z + normal.z * d,
		yaw: yawTo(-normal.x, -normal.z),
		pitch: Math.atan2(center.y - EYE_H, d)
	};
}

/** A porta entre as duas paradas: um ponto de cada lado, na ordem da passagem, e o olhar de quem passa. */
function crossing(from: Stop, to: Stop): { enter: Point; leave: Point; yaw: number } | null {
	if (from.room === to.room) return null;
	const door = doorBetween(from.room, to.room);
	if (!door) throw new Error(`não há porta entre as paradas ${from.id} e ${to.id}`);
	// de que lado da parede fica o cômodo de chegada; se for a rua, é o oposto do de saída
	const sideOf = (id: Stop['room']) => {
		if (id === 'fora') return 0;
		const r = room(id);
		return Math.sign((door.axis === 'z' ? r.z0 + r.z1 : r.x0 + r.x1) / 2 - door.line);
	};
	const way = sideOf(to.room) || -sideOf(from.room);
	const at = (reach: number) => {
		const across = door.line + way * reach;
		return door.axis === 'z' ? { x: door.center, z: across } : { x: across, z: door.center };
	};
	return {
		enter: at(-DOOR_REACH),
		leave: at(DOOR_REACH),
		yaw: door.axis === 'z' ? yawTo(0, way) : yawTo(way, 0)
	};
}

/**
 * Quanto virar, pelo caminho mais curto, para ir do yaw `from` ao `to`. Numa meia-volta os dois lados
 * empatam: vira para o lado em que está o próximo ponto do caminho e, se o caminho inteiro segue
 * reto, para a esquerda. Nunca é o arredondamento que decide.
 */
function turnBetween(from: number, to: number, at: Point, ahead: Point[]): number {
	const turn = nearest(to, from) - from;
	if (Math.PI - Math.abs(turn) > SAME_ANGLE) return turn;
	const toTheRight = (p: Point) => (p.x - at.x) * Math.cos(from) - (p.z - at.z) * Math.sin(from);
	const aside = ahead.map(toTheRight).find((offset) => Math.abs(offset) > SAME_SIDE) ?? 0;
	return aside > 0 ? -Math.PI : Math.PI;
}

/** Catmull-Rom centrípeta entre p1 (t=0) e p2 (t=1); pontos vizinhos nunca coincidem. */
function spline(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
	const k1 = Math.sqrt(distance(p0, p1));
	const k2 = k1 + Math.sqrt(distance(p1, p2));
	const k3 = k2 + Math.sqrt(distance(p2, p3));
	const k = mix(k1, k2, t);
	const between = (a: Point, b: Point, ka: number, kb: number): Point => {
		const f = (k - ka) / (kb - ka);
		return { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f) };
	};
	const a1 = between(p0, p1, 0, k1);
	const a2 = between(p1, p2, k1, k2);
	const a3 = between(p2, p3, k2, k3);
	return between(between(a1, a2, 0, k2), between(a2, a3, k1, k3), k1, k2);
}

/** A curva em amostras: onde passa e a que distância do começo. */
type Curve = {
	points: Point[];
	lengths: number[];
	/** a que distância do começo fica cada ponto da rota */
	stations: number[];
};

function sampleCurve(route: Point[]): Curve {
	const points = [route[0]];
	const lengths = [0];
	const stations = [0];
	const knots = route.filter((p, i) => i === 0 || distance(route[i - 1], p) > SAME_POINT);
	const mirrored = (p: Point, around: Point) => ({ x: 2 * around.x - p.x, z: 2 * around.z - p.z });
	for (let i = 1, knot = 0; i < route.length; i++) {
		if (route[i] === knots[knot + 1]) {
			const [p1, p2] = [knots[knot], knots[knot + 1]];
			const p0 = knots[knot - 1] ?? mirrored(p2, p1);
			const p3 = knots[knot + 2] ?? mirrored(p1, p2);
			for (let k = 1; k <= SAMPLES_PER_SEGMENT; k++) {
				const point = spline(p0, p1, p2, p3, k / SAMPLES_PER_SEGMENT);
				lengths.push(lengths[lengths.length - 1] + distance(points[points.length - 1], point));
				points.push(point);
			}
			knot++;
		}
		stations.push(lengths[lengths.length - 1]);
	}
	return { points, lengths, stations };
}

/** O ponto a `walked` metros do começo da curva. */
function alongCurve({ points, lengths }: Curve, walked: number): Point {
	let low = 0;
	let high = lengths.length - 1;
	while (high - low > 1) {
		const middle = (low + high) >> 1;
		if (lengths[middle] <= walked) low = middle;
		else high = middle;
	}
	const gap = lengths[high] - lengths[low];
	const f = gap > 0 ? clamp((walked - lengths[low]) / gap, 0, 1) : 0;
	return { x: mix(points[low].x, points[high].x, f), z: mix(points[low].z, points[high].z, f) };
}

/** Um giro do olhar: começa em `start` e termina em `end`, em frações do trecho. */
type Turn = { start: number; end: number; yaw: number; pitch: number };
/**
 * O ritmo da caminhada: `length` metros ao todo, com a porta a `door` metros, alcançada em
 * `doorAt`. Trecho sem porta tem o meio do caminho no lugar dela.
 */
type Pace = { length: number; door: number; doorAt: number };
type Leg = {
	curve: Curve;
	pace: Pace;
	from: Pose;
	/** Os giros, na ordem; somados a `from`, dão a pose da parada seguinte. */
	turns: Turn[];
};
type Tour = { view: View; stops: Pose[]; legs: Leg[] };

/**
 * Quantos metros já foram andados em `t`: um passo lento e constante, que é só o que resta nas pontas
 * firmes, mais uma curva suave (Hermite monótona) que sai de uma ponta, passa pela porta e para na outra.
 */
function walkedAt(t: number, { length, door, doorAt }: Pace): number {
	const creep = Math.min(0.5, CREEP / PLATEAU / Math.max(length, SAME_POINT));
	const [t0, t1] = [PLATEAU, 1 - PLATEAU];
	const [h0, h1] = [doorAt - t0, t1 - doorAt];
	const [v0, v1] = [door / h0, (length - door) / h1];
	const v = v0 > 0 && v1 > 0 ? (3 * (h0 + h1)) / ((2 * h1 + h0) / v0 + (h1 + 2 * h0) / v1) : 0;
	let eased: number;
	if (t < doorAt) {
		const f = clamp((t - t0) / h0, 0, 1);
		eased = door * smooth(f) + h0 * v * f * f * (f - 1);
	} else {
		const f = clamp((t - doorAt) / h1, 0, 1);
		eased = door + (length - door) * smooth(f) + h1 * v * f * (1 - f) * (1 - f);
	}
	return creep * length * t + (1 - creep) * eased;
}

/** Em que fração do trecho a câmera chega a `distance` metros do começo. */
function timeAt(distance: number, pace: Pace): number {
	let [low, high] = [0, 1];
	for (let k = 0; k < 40; k++) {
		const middle = (low + high) / 2;
		if (walkedAt(middle, pace) < distance) low = middle;
		else high = middle;
	}
	return (low + high) / 2;
}

function buildLeg(from: Pose, to: Pose, a: Stop, b: Stop): Leg {
	const door = crossing(a, b);
	const via = VIA[`${a.id}>${b.id}`];
	const before = via?.before ?? [];
	const after = via?.after ?? [];
	const route = [from, ...before, ...(door ? [door.enter, door.leave] : []), ...after, to];
	const curve = sampleCurve(route);
	const length = curve.lengths[curve.lengths.length - 1];
	if (!door) {
		const yaw = turnBetween(from.yaw, to.yaw, from, route.slice(1));
		return {
			curve,
			pace: { length, door: length / 2, doorAt: 0.5 },
			from,
			turns: [{ start: PLATEAU, end: 1 - PLATEAU, yaw, pitch: to.pitch - from.pitch }]
		};
	}
	const [entering, leaving] = [curve.stations[before.length + 1], curve.stations[before.length + 2]];
	const toDoor = turnBetween(from.yaw, door.yaw, from, [door.enter, door.leave, ...after, to]);
	const toWall = turnBetween(door.yaw, to.yaw, door.leave, [...after, to]);
	// cada lado da porta leva uma parte da rolagem conforme o que há para andar e virar nele
	const middle = (entering + leaving) / 2;
	const effort = (metres: number, turn: number) => metres / 5 + Math.abs(degrees(turn)) / 300;
	const [effortIn, effortOut] = [effort(middle, toDoor), effort(length - middle, toWall)];
	const doorAt = PLATEAU + ((1 - 2 * PLATEAU) * effortIn) / (effortIn + effortOut);
	const pace = { length, door: middle, doorAt };
	return {
		curve,
		pace,
		from,
		turns: [
			{ start: PLATEAU, end: timeAt(entering, pace), yaw: toDoor, pitch: -from.pitch },
			{ start: timeAt(leaving, pace), end: 1 - PLATEAU, yaw: toWall, pitch: to.pitch }
		]
	};
}

function buildTour(view: View): Tour {
	const stops = STOPS.map((stop) => poseAt(stop, view));
	const legs: Leg[] = [];
	for (let i = 0; i < stops.length - 1; i++) {
		const leg = buildLeg(stops[i], stops[i + 1], STOPS[i], STOPS[i + 1]);
		// o yaw das paradas acumula as voltas dadas, para o trecho seguinte começar onde este termina
		stops[i + 1].yaw = leg.turns.reduce((yaw, turn) => yaw + turn.yaw, stops[i].yaw);
		legs.push(leg);
	}
	return { view: { ...view }, stops, legs };
}

let cached: Tour | null = null;

/** O percurso para esta tela; só é refeito quando a tela muda. */
function tourFor(view: View): Tour {
	if (cached?.view.aspect !== view.aspect || cached.view.vfov !== view.vfov) {
		cached = buildTour(view);
	}
	return cached;
}

export function stopPose(index: number, view: View): Pose {
	return { ...tourFor(view).stops[index] };
}

export function tourPose(s: number, view: View): Pose {
	const { legs } = tourFor(view);
	const safe = Number.isNaN(s) ? 0 : clamp(s, 0, legs.length);
	const index = Math.min(legs.length - 1, Math.floor(safe));
	const { curve, pace, from, turns } = legs[index];
	const t = safe - index;
	const pose = { ...alongCurve(curve, walkedAt(t, pace)), y: EYE_H, yaw: from.yaw, pitch: from.pitch };
	for (const turn of turns) {
		const done = smoothstep(turn.start, turn.end, t);
		pose.yaw += turn.yaw * done;
		pose.pitch += turn.pitch * done;
	}
	return pose;
}

/**
 * Quantas telas de rolagem leva o trecho que sai de cada parada: quem anda e vira mais ganha mais
 * rolagem, para a casa passar sempre no mesmo passo. Não depende da tela da pessoa.
 */
export const LEG_SCREENS: number[] = [
	...buildTour(viewFor(1)).legs.map(({ pace, turns }) => {
		const turning = turns.reduce((sum, turn) => sum + Math.abs(degrees(turn.yaw)), 0);
		return Math.round(clamp(0.5 + pace.length / 5 + turning / 150, 1, MAX_SCREENS) * 100) / 100;
	}),
	1
];

/** 0 = fechada, `DOOR_OPEN` = toda aberta. */
export function frontDoorAngle(s: number): number {
	return DOOR_OPEN * smoothstep(0.05, 0.45, s);
}

/** Acima desta distância, em trechos, a câmera corta para o destino em vez de atravessar a casa voando. */
export const CUT_JUMP = 1.25;

/**
 * Aproxima o progresso mostrado do progresso da rolagem; no primeiro quadro já começa nele, e num
 * salto maior que `CUT_JUMP` vai direto.
 */
export function followProgress(current: number | null, target: number, dt: number): number {
	if (current === null || Math.abs(target - current) > CUT_JUMP) return target;
	return current + (target - current) * (1 - Math.exp(-5 * dt));
}
