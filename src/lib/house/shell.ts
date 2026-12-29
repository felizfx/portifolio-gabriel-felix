/**
 * A casca da casa como uma lista de caixas (paredes, teto com vigas, parapeitos, rodapés, batentes
 * e caixilhos), mais o telhado e a folha da porta da frente.
 */
import { CREAM, CREAM_SHADE, OCHRE, PLASTER, RED_500, RED_700, WOOD_DARK } from './colors';
import {
	doorBetween,
	OPENINGS,
	PARAPET_H,
	room,
	ROOMS,
	WALL_H,
	WALL_T,
	wallLine,
	type Opening,
	type Room,
	type Side
} from './plan';

/** Centro e tamanho; `w` em x, `h` em y, `d` em z. `glow`: acende sozinha (cúpula, tela, nuvem). */
export type Box = {
	x: number;
	y: number;
	z: number;
	w: number;
	h: number;
	d: number;
	color: string;
	glow?: boolean;
};

const SIDES: Side[] = ['n', 's', 'w', 'e'];
const OPPOSITE: Record<Side, Side> = { n: 's', s: 'n', w: 'e', e: 'w' };
const CEILING_H = 0.15;
const BASEBOARD_H = 0.1;
const BASEBOARD_T = 0.02;
const FRAME = 0.06;
/** Quanto o batente salta para fora de cada face da parede. */
const FRAME_LIP = 0.02;
/** E para dentro do vão: sem isso a face dele coincide com o corte da parede e as duas brigam. */
const FRAME_REVEAL = 0.004;
/** Até onde o batente entra na parede, a partir da borda do vão. */
const JAMB = FRAME - FRAME_REVEAL;
/** Caixilho das janelas: a moldura, as divisões do vidro e o peitoril que salta para dentro. */
const SASH = 0.05;
const SASH_DEPTH = 0.06;
const MULLION = 0.03;
const SILL = { height: 0.03, reach: 0.07, overhang: 0.05 };
const BEAM = { width: 0.12, height: 0.13, inset: 1 };
/** Onde o telhado se apoia: em cima da laje do teto. */
export const ROOF_BASE = WALL_H + CEILING_H;

type Range = [number, number];
type Wall = ReturnType<typeof wallLine>;

/** +1 se o lado de dentro fica no sentido positivo do eixo, -1 se no negativo. */
const inSign = (side: Side) => (side === 'n' || side === 'w' ? 1 : -1);

/** Caixa descrita em relação a uma parede: ao longo dela, atravessada e na altura. */
function box(axis: Wall['axis'], along: Range, across: Range, y: Range, color: string): Box {
	const a = (along[0] + along[1]) / 2;
	const c = (across[0] + across[1]) / 2;
	const length = along[1] - along[0];
	const depth = Math.abs(across[1] - across[0]);
	const middle = { y: (y[0] + y[1]) / 2, h: y[1] - y[0], color };
	return axis === 'z'
		? { x: a, z: c, w: length, d: depth, ...middle }
		: { x: c, z: a, w: depth, d: length, ...middle };
}

/** Vãos do cômodo naquele lado, em ordem ao longo da parede. */
function openingsOn(r: Room, side: Side): Opening[] {
	const { axis, line } = wallLine(r, side);
	return OPENINGS.filter((o) => o.rooms.includes(r.id) && o.axis === axis && o.line === line).sort(
		(a, b) => a.center - b.center
	);
}

/** O que sobra de `range` depois de tirar os buracos (em ordem crescente). */
function subtract([start, end]: Range, holes: Range[]): Range[] {
	const out: Range[] = [];
	let from = start;
	for (const [a, b] of holes) {
		if (b <= from || a >= end) continue;
		if (a > from) out.push([from, a]);
		from = b;
	}
	if (end > from) out.push([from, end]);
	return out;
}

const span = (o: Opening): Range => [o.center - o.width / 2, o.center + o.width / 2];

/**
 * Uma laje do chão até `top`, com os vãos (em ordem) recortados: verga por cima, peitoril por baixo.
 * De um vão que passa da ponta, vale o trecho que cai dentro de `along`.
 */
export function slab(
	axis: Wall['axis'],
	along: Range,
	across: Range,
	openings: Opening[],
	color: string,
	top = WALL_H
): Box[] {
	const holes = openings
		.map((o) => {
			const [a, b] = span(o);
			const range: Range = [Math.max(a, along[0]), Math.min(b, along[1])];
			return { range, y0: o.y0, y1: o.y1 };
		})
		// a folga evita lascas de vãos que só encostam na ponta
		.filter(({ range }) => range[1] - range[0] > 1e-6);
	const out = subtract(
		along,
		holes.map((hole) => hole.range)
	).map((piece) => box(axis, piece, across, [0, top], color));
	for (const { range, y0, y1 } of holes) {
		if (y0 > 0) out.push(box(axis, range, across, [0, y0], color));
		if (y1 < top) out.push(box(axis, range, across, [y1, top], color));
	}
	return out;
}

const occupied = (x: number, z: number) =>
	ROOMS.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);

/** Trechos de um lado que dão para a rua (nenhum outro cômodo encostado). */
function exteriorRanges(r: Room, side: Side): Range[] {
	const { line, start, end } = wallLine(r, side);
	const shared = ROOMS.filter((other) => other !== r)
		.map((other) => wallLine(other, OPPOSITE[side]))
		.filter((other) => other.line === line)
		.map((other): Range => [other.start, other.end])
		.sort((a, b) => a[0] - b[0]);
	return subtract([start, end], shared);
}

/** Nas quinas de fora, as lajes norte e sul avançam um WALL_T para fechar o canto. */
function closeCorners(r: Room, side: Side, [a, b]: Range): Range {
	if (side === 'w' || side === 'e') return [a, b];
	const { line } = wallLine(r, side);
	const free = (x: number) => !occupied(x, line - WALL_T / 2) && !occupied(x, line + WALL_T / 2);
	return [free(a - WALL_T / 2) ? a - WALL_T : a, free(b + WALL_T / 2) ? b + WALL_T : b];
}

function closedWalls(r: Room, side: Side): Box[] {
	const { axis, line, start, end } = wallLine(r, side);
	const sign = inSign(side);
	const openings = openingsOn(r, side);
	// as lajes oeste e leste param nas de norte e sul, para as quinas não se sobreporem
	const along: Range = axis === 'x' ? [start + WALL_T, end - WALL_T] : [start, end];
	const color = side === r.accent ? RED_500 : PLASTER;
	const inner = slab(axis, along, [line, line + sign * WALL_T], openings, color);
	// a laje de fora sobe até o topo do teto, para a borda creme dele não aparecer na fachada
	const outer = exteriorRanges(r, side).flatMap((range) =>
		slab(
			axis,
			closeCorners(r, side, range),
			[line - sign * WALL_T, line],
			openings,
			RED_700,
			ROOF_BASE
		)
	);
	return [...inner, ...outer];
}

function ceiling(r: Room): Box {
	return box('z', [r.x0, r.x1], [r.z0, r.z1], [WALL_H, WALL_H + CEILING_H], PLASTER);
}

/**
 * Duas vigas de madeira sob o teto, de parede a parede, cada uma a `BEAM.inset` de uma ponta do
 * cômodo: perto das paredes elas aparecem inteiras para quem olha do meio dele.
 */
function beams(r: Room): Box[] {
	return [r.z0 + BEAM.inset, r.z1 - BEAM.inset].map((z) =>
		box(
			'z',
			[r.x0 + WALL_T, r.x1 - WALL_T],
			[z - BEAM.width / 2, z + BEAM.width / 2],
			[WALL_H - BEAM.height, WALL_H],
			WOOD_DARK
		)
	);
}

/** Parede cheia a oeste e parapeitos a norte e a leste; ao sul é a parede do escritório. */
function balcony(r: Room): Box[] {
	const color = (side: Side) => (side === r.accent ? RED_500 : PLASTER);
	return [
		box('x', [r.z0, r.z1], [r.x0, r.x0 + WALL_T], [0, WALL_H], color('w')),
		box('x', [r.z0, r.z1], [r.x0 - WALL_T, r.x0], [0, WALL_H], RED_700),
		box('z', [r.x0 + WALL_T, r.x1], [r.z0, r.z0 + WALL_T], [0, PARAPET_H], color('n')),
		box('x', [r.z0 + WALL_T, r.z1], [r.x1 - WALL_T, r.x1], [0, PARAPET_H], color('e'))
	];
}

/** Rodapé na face interna da parede, parando antes do batente das portas. */
function baseboard(r: Room, side: Side): Box[] {
	const { axis, line, start, end } = wallLine(r, side);
	const sign = inSign(side);
	const face = line + sign * WALL_T;
	const inset = axis === 'x' ? WALL_T + BASEBOARD_T : WALL_T;
	const doors = openingsOn(r, side)
		.filter((o) => o.kind === 'door')
		.map((o): Range => [span(o)[0] - JAMB, span(o)[1] + JAMB]);
	return subtract([start + inset, end - inset], doors).map((piece) =>
		box(axis, piece, [face, face + sign * BASEBOARD_T], [0, BASEBOARD_H], WOOD_DARK)
	);
}

/** Batente: dois montantes e uma travessa em volta do vão, um pouco para fora das duas faces. */
function frame(door: Opening): Box[] {
	// para que lados da linha há parede: o lado de cada cômodo fechado e, se der para a rua, o oposto
	const signs = door.rooms.flatMap((id) => {
		if (id === 'fora') return [];
		const r = room(id);
		if (r.open) return [];
		const middle = door.axis === 'z' ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2;
		const sign = Math.sign(middle - door.line);
		return door.rooms.includes('fora') ? [sign, -sign] : [sign];
	});
	const across: Range = [
		door.line + Math.min(0, ...signs) * WALL_T - FRAME_LIP,
		door.line + Math.max(0, ...signs) * WALL_T + FRAME_LIP
	];
	const [a, b] = span(door);
	const top = door.y1 - FRAME_REVEAL;
	return [
		box(door.axis, [a - JAMB, a + FRAME_REVEAL], across, [0, top], WOOD_DARK),
		box(door.axis, [b - FRAME_REVEAL, b + JAMB], across, [0, top], WOOD_DARK),
		box(door.axis, [a - JAMB, b + JAMB], across, [top, top + FRAME], WOOD_DARK)
	];
}

/** Caixilho: moldura no meio da parede, uma cruz dividindo o vidro e o peitoril por dentro. */
function sash(o: Opening): Box[] {
	const r = room(o.rooms[0]);
	const middle = o.axis === 'z' ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2;
	const inside = Math.sign(middle - o.line);
	const [a, b] = span(o);
	const { y0, y1, axis, line } = o;
	const across: Range = [line - SASH_DEPTH / 2, line + SASH_DEPTH / 2];
	const thin: Range = [line - MULLION / 2, line + MULLION / 2];
	const center = (a + b) / 2;
	const transom = y0 + (y1 - y0) * 0.62;
	const bar = (along: Range, y: Range, depth = across) => box(axis, along, depth, y, WOOD_DARK);
	return [
		bar([a, a + SASH], [y0, y1]),
		bar([b - SASH, b], [y0, y1]),
		bar([a + SASH, b - SASH], [y0, y0 + SASH]),
		bar([a + SASH, b - SASH], [y1 - SASH, y1]),
		bar([center - MULLION / 2, center + MULLION / 2], [y0 + SASH, y1 - SASH], thin),
		bar([a + SASH, b - SASH], [transom - MULLION / 2, transom + MULLION / 2], thin),
		bar(
			[a - SILL.overhang, b + SILL.overhang],
			[y0 - SILL.height, y0],
			[line + inside * WALL_T, line + inside * (WALL_T + SILL.reach)]
		)
	];
}

export function shellBoxes(): Box[] {
	const rooms = ROOMS.flatMap((r) =>
		r.open
			? balcony(r)
			: [
					ceiling(r),
					...beams(r),
					...SIDES.flatMap((side) => [...closedWalls(r, side), ...baseboard(r, side)])
				]
	);
	const frames = OPENINGS.filter((o) => o.kind === 'door').flatMap(frame);
	const sashes = OPENINGS.filter((o) => o.kind === 'window').flatMap(sash);
	return [...rooms, ...frames, ...sashes];
}

/**
 * Telhado de duas águas sobre um retângulo de paredes: a cumeeira corre no eixo `ridge`, a `rise`
 * acima de ROOF_BASE. `tuck` é quanto ele entra por baixo do telhado vizinho no lado z0.
 */
export type Roof = {
	x0: number;
	x1: number;
	z0: number;
	z1: number;
	ridge: 'x' | 'z';
	rise: number;
	tuck: number;
};

/** O bloco da entrada, de empena para a rua, e o bloco dos fundos atrás dele. */
export function roofs(): Roof[] {
	const front = room('entrada');
	const back = ROOMS.filter((r) => !r.open && r !== front);
	const rear: Roof = {
		x0: Math.min(...back.map((r) => r.x0)),
		x1: Math.max(...back.map((r) => r.x1)),
		z0: Math.min(...back.map((r) => r.z0)),
		z1: Math.max(...back.map((r) => r.z1)),
		ridge: 'x',
		rise: 1.9,
		tuck: 0
	};
	const rise = 1.1;
	// a cumeeira da frente segue para trás até encontrar a água do telhado dos fundos
	const tuck = (rise / rear.rise) * ((rear.z1 - rear.z0) / 2);
	return [{ x0: front.x0, x1: front.x1, z0: front.z0, z1: front.z1, ridge: 'z', rise, tuck }, rear];
}

/**
 * A folha da porta da frente, em coordenadas da dobradiça (no batente leste, no meio da parede):
 * fechada, ela se estende para -x; aberta, gira em torno de y para dentro da entrada.
 */
export function frontDoorLeaf(): { hinge: { x: number; z: number }; boxes: Box[] } {
	const door = doorBetween('fora', 'entrada')!;
	const T = 0.045;
	const width = door.width - 0.01;
	const leaf: Range = [-width, 0];
	const panel: Range = [-width + 0.14, -0.14];
	const handle: Range = [-width + 0.06, -width + 0.1];
	// almofadas e maçaneta aparecem nas duas faces
	const faces = [-1, 1].flatMap((side) => {
		const raised = (reach: number): Range => [(side * T) / 2, side * (T / 2 + reach)];
		return [
			box('z', panel, raised(0.012), [0.16, 0.94], CREAM_SHADE),
			box('z', panel, raised(0.012), [1.08, door.y1 - 0.16], CREAM_SHADE),
			box('z', handle, raised(0.05), [0.98, 1.1], OCHRE)
		];
	});
	return {
		hinge: { x: door.center + door.width / 2, z: door.line },
		boxes: [box('z', leaf, [-T / 2, T / 2], [0.005, door.y1 - 0.005], CREAM), ...faces]
	};
}
