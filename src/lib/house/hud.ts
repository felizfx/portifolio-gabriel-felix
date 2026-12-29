// Navegação por cômodos: agrupa as paradas do tour para a interface por cima da cena.

import type { Stop } from './content';
import { tourPose, viewFor } from './path';
import { ROOMS, type RoomId } from './plan';

export type RoomEntry = { label: string; first: number; last: number; href: string };

/** Um item por cômodo, na ordem do tour; o link leva à primeira parada dele. */
export function roomEntries(stops: Stop[]): RoomEntry[] {
	const entries: RoomEntry[] = [];
	stops.forEach((stop, i) => {
		const previous = entries.at(-1);
		if (previous && stops[i - 1].room === stop.room) previous.last = i;
		else entries.push({ label: stop.label, first: i, last: i, href: `#parada-${stop.id}` });
	});
	return entries;
}

/** Índice do cômodo da parada `active`; fora do tour, o primeiro ou o último. */
export function currentRoom(entries: RoomEntry[], active: number): number {
	const found = entries.findIndex((entry) => active <= entry.last);
	return found === -1 ? entries.length - 1 : found;
}

/** Só os cômodos com algo para ler: no modo página, a fachada não tem o que mostrar. */
export function listedRooms(entries: RoomEntry[], stops: Stop[]): RoomEntry[] {
	return entries.filter((entry) =>
		stops.slice(entry.first, entry.last + 1).some((stop) => stop.blocks.length > 0)
	);
}

/**
 * No modo página, a seção atual: a última cujo topo chegou à linha onde as âncoras param.
 * `tops` são relativos à tela, em ordem; há 2 px de folga para rolagem fracionada.
 */
export function sectionAtLine(tops: number[], line: number): number {
	let active = 0;
	for (let i = 0; i < tops.length; i++) {
		if (tops[i] <= line + 2) active = i;
	}
	return active;
}

/**
 * Em que cômodo a câmera está no ponto `s` do percurso (parada + fração do trecho). Fora de todos,
 * é a rua. Cada trecho leva várias telas de rolagem, então a parada da vez não diz onde se está.
 */
export function roomAtProgress(s: number, aspect: number): RoomId | 'fora' {
	const { x, z } = tourPose(s, viewFor(aspect > 0 && Number.isFinite(aspect) ? aspect : 1));
	const found = ROOMS.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
	return found?.id ?? 'fora';
}

/** Índice, na lista, do cômodo com este id. */
export function entryOfRoom(entries: RoomEntry[], stops: Stop[], id: Stop['room']): number {
	return Math.max(
		0,
		entries.findIndex((entry) => stops[entry.first].room === id)
	);
}
