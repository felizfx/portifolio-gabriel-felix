/** Planta da casa, em metros: `x` para a direita, norte = `-z`. Só dados e geometria simples. */

export const WALL_H = 2.8,
	DOOR_H = 2.1,
	WALL_T = 0.1,
	EYE_H = 1.6,
	PARAPET_H = 1.0;

/** n = parede em z0, s = z1, w = x0, e = x1 */
export type Side = 'n' | 's' | 'w' | 'e';
export type RoomId = 'entrada' | 'sala' | 'cozinha' | 'galeria' | 'escritorio' | 'varanda';
export type Room = {
	id: RoomId;
	label: string;
	x0: number;
	x1: number;
	z0: number;
	z1: number;
	open: boolean;
	accent: Side;
	floor: 'wood' | 'tile' | 'deck';
};
/** axis 'z': o vão fica numa parede z = line e `center` é um x. axis 'x': parede x = line, `center` é um z. */
export type Opening = {
	id: string;
	kind: 'door' | 'window';
	rooms: [RoomId, RoomId | 'fora'];
	axis: 'x' | 'z';
	line: number;
	center: number;
	width: number;
	y0: number;
	y1: number;
};
/**
 * Como o painel da vaga é escrito: `vinyl` é letreiro direto na parede; `opening`, a parede que abre
 * a exposição; `columns`, o currículo em duas colunas; `framed`, um quadro emoldurado da galeria.
 * Cada um tem um tema em `themes.ts`.
 */
export type Surface = 'vinyl' | 'opening' | 'columns' | 'framed';
/** `center` corre ao longo da parede (x em n/s, z em w/e); `y` é a altura do centro; width/height são o máximo. */
export type PanelSlot = {
	id: string;
	room: RoomId;
	side: Side;
	center: number;
	y: number;
	width: number;
	height: number;
	surface: Surface;
};

// prettier-ignore
export const ROOMS: Room[] = [
	{ id: 'entrada', label: 'Entrada', x0: -2.5, x1: 2.5, z0: -4.5, z1: 0, open: false, accent: 'n', floor: 'wood' },
	{ id: 'sala', label: 'Sala de estar', x0: -3, x1: 3, z0: -10.5, z1: -4.5, open: false, accent: 'n', floor: 'wood' },
	{ id: 'cozinha', label: 'Cozinha', x0: -8, x1: -3, z0: -10.5, z1: -4.5, open: false, accent: 'w', floor: 'tile' },
	{ id: 'galeria', label: 'Galeria', x0: -8, x1: -3, z0: -16.5, z1: -10.5, open: false, accent: 'w', floor: 'wood' },
	{ id: 'escritorio', label: 'Escritório', x0: -3, x1: 3, z0: -16.5, z1: -10.5, open: false, accent: 'e', floor: 'wood' },
	{ id: 'varanda', label: 'Varanda', x0: -3, x1: 3, z0: -20, z1: -16.5, open: true, accent: 'w', floor: 'deck' }
];

const door = (
	id: string,
	rooms: Opening['rooms'],
	axis: Opening['axis'],
	line: number,
	center: number,
	width = 1.1
): Opening => ({ id, kind: 'door', rooms, axis, line, center, width, y0: 0, y1: DOOR_H });

const windowOf = (
	id: string,
	roomId: RoomId,
	axis: Opening['axis'],
	line: number,
	center: number,
	width: number,
	y0 = 0.9
): Opening => ({
	id,
	kind: 'window',
	rooms: [roomId, 'fora'],
	axis,
	line,
	center,
	width,
	y0,
	y1: 2.1
});

export const OPENINGS: Opening[] = [
	door('porta-frente', ['entrada', 'fora'], 'z', 0, -0.6),
	door('entrada-sala', ['entrada', 'sala'], 'z', -4.5, 1.6),
	door('sala-cozinha', ['sala', 'cozinha'], 'x', -3, -7.5),
	door('cozinha-galeria', ['cozinha', 'galeria'], 'z', -10.5, -5.5),
	door('galeria-escritorio', ['galeria', 'escritorio'], 'x', -3, -15.2),
	door('escritorio-varanda', ['escritorio', 'varanda'], 'z', -16.5, 1.2, 1.6),
	windowOf('entrada-janela', 'entrada', 'z', 0, 1.35, 1.0),
	windowOf('sala-janela-1', 'sala', 'x', 3, -5.4, 1.0),
	windowOf('sala-janela-2', 'sala', 'x', 3, -9.6, 1.0),
	windowOf('cozinha-janela', 'cozinha', 'z', -4.5, -5.5, 1.6, 1.1),
	windowOf('escritorio-janela', 'escritorio', 'x', 3, -11.3, 0.9)
];

// prettier-ignore
export const SLOTS: PanelSlot[] = [
	{ id: 'entrada-nome', room: 'entrada', side: 'n', center: -0.7, y: 1.7, width: 2.2, height: 1.6, surface: 'opening' },
	{ id: 'sala-sobre', room: 'sala', side: 'n', center: 0, y: 1.75, width: 2.2, height: 1.7, surface: 'vinyl' },
	{ id: 'sala-fatos', room: 'sala', side: 'e', center: -7.5, y: 1.6, width: 2.2, height: 1.1, surface: 'vinyl' },
	{ id: 'cozinha-curriculo', room: 'cozinha', side: 'w', center: -7.5, y: 1.45, width: 2.2, height: 2.3, surface: 'columns' },
	{ id: 'galeria-1', room: 'galeria', side: 'w', center: -12.2, y: 1.45, width: 2.2, height: 2.2, surface: 'framed' },
	{ id: 'galeria-2', room: 'galeria', side: 'w', center: -14.8, y: 1.55, width: 2.2, height: 1.4, surface: 'framed' },
	{ id: 'galeria-3', room: 'galeria', side: 'e', center: -11.9, y: 1.45, width: 2.2, height: 2.2, surface: 'framed' },
	// o escritório é a sala do Conselho: abre na parede vermelha em frente à porta e dá a volta no cômodo
	{ id: 'escritorio-conselho', room: 'escritorio', side: 'e', center: -15.35, y: 1.45, width: 2.1, height: 2.2, surface: 'vinyl' },
	{ id: 'escritorio-membros-1', room: 'escritorio', side: 's', center: 1.3, y: 1.45, width: 2.2, height: 2.3, surface: 'vinyl' },
	{ id: 'escritorio-membros-2', room: 'escritorio', side: 's', center: -1.3, y: 1.45, width: 2.2, height: 2.3, surface: 'vinyl' },
	{ id: 'escritorio-passos-1', room: 'escritorio', side: 'w', center: -11.5, y: 1.45, width: 1.75, height: 2.15, surface: 'vinyl' },
	{ id: 'escritorio-passos-2', room: 'escritorio', side: 'w', center: -13.5, y: 1.45, width: 1.75, height: 2.15, surface: 'vinyl' },
	{ id: 'escritorio-passos-3', room: 'escritorio', side: 'n', center: -1.5, y: 1.5, width: 2.2, height: 1.8, surface: 'vinyl' },
	// acima da mesa: a borda de baixo fica a 1 m do chão
	{ id: 'escritorio-veredito', room: 'escritorio', side: 'e', center: -13.15, y: 1.825, width: 2.2, height: 1.65, surface: 'vinyl' },
	{ id: 'varanda-contato', room: 'varanda', side: 'w', center: -18.25, y: 1.6, width: 2.2, height: 1.7, surface: 'vinyl' }
];

export function room(id: RoomId): Room {
	return ROOMS.find((r) => r.id === id)!;
}

export function slot(id: string): PanelSlot {
	const found = SLOTS.find((s) => s.id === id);
	if (!found) throw new Error(`vaga de painel inexistente: ${id}`);
	return found;
}

const INWARD: Record<Side, { x: number; z: number }> = {
	n: { x: 0, z: 1 },
	s: { x: 0, z: -1 },
	w: { x: 1, z: 0 },
	e: { x: -1, z: 0 }
};

/** Normal unitária da parede, apontando para dentro do cômodo. */
export function inward(side: Side): { x: number; z: number } {
	return { ...INWARD[side] };
}

/** A linha da parede (no mesmo sentido de `Opening.axis`) e de onde até onde ela vai. */
export function wallLine(r: Room, side: Side) {
	const axis: Opening['axis'] = side === 'n' || side === 's' ? 'z' : 'x';
	const line = { n: r.z0, s: r.z1, w: r.x0, e: r.x1 }[side];
	const [start, end] = axis === 'z' ? [r.x0, r.x1] : [r.z0, r.z1];
	return { axis, line, start, end };
}

/** Centro da vaga, na face interna da parede. */
export function slotCenter(s: PanelSlot): { x: number; y: number; z: number } {
	const { axis, line } = wallLine(room(s.room), s.side);
	const normal = inward(s.side);
	return axis === 'z'
		? { x: s.center, y: s.y, z: line + normal.z * WALL_T }
		: { x: line + normal.x * WALL_T, y: s.y, z: s.center };
}

/** Tamanho do cômodo na direção para a qual a vaga olha. */
export function slotDepth(s: PanelSlot): number {
	const r = room(s.room);
	return s.side === 'n' || s.side === 's' ? r.z1 - r.z0 : r.x1 - r.x0;
}

export function doorBetween(a: RoomId | 'fora', b: RoomId | 'fora'): Opening | null {
	const links = (o: Opening) => o.rooms.includes(a) && o.rooms.includes(b);
	return (a !== b && OPENINGS.find((o) => o.kind === 'door' && links(o))) || null;
}

/** Até onde a calçada da frente vai, em z, e para cada lado da porta, em x. */
const SIDEWALK = { depth: 6, halfWidth: 1.5 };

/** Se a pessoa (um círculo de raio `margin`) pode estar em (x, z). */
export function walkable(x: number, z: number, margin: number): boolean {
	const pad = WALL_T + margin;
	const inRoom = ROOMS.some(
		(r) => x >= r.x0 + pad && x <= r.x1 - pad && z >= r.z0 + pad && z <= r.z1 - pad
	);
	const inDoorway = OPENINGS.some((o) => {
		const [along, across] = o.axis === 'z' ? [x, z] : [z, x];
		return (
			o.kind === 'door' &&
			Math.abs(along - o.center) <= o.width / 2 - margin &&
			Math.abs(across - o.line) <= pad + 0.05
		);
	});
	const front = doorBetween('fora', 'entrada')!;
	const onSidewalk =
		z >= pad && z <= SIDEWALK.depth && Math.abs(x - front.center) <= SIDEWALK.halfWidth;
	return inRoom || inDoorway || onSidewalk;
}
