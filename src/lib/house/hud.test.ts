import { expect, test } from 'vitest';
import { STOPS } from './content';
import {
	currentRoom,
	entryOfRoom,
	listedRooms,
	roomAtProgress,
	roomEntries,
	sectionAtLine
} from './hud';
import { tourPose, viewFor } from './path';
import { doorBetween } from './plan';

const LABELS = ['Fachada', 'Entrada', 'Sala de estar', 'Cozinha', 'Galeria', 'Escritório', 'Varanda'];

test('há uma entrada por cômodo, na ordem do tour', () => {
	expect(roomEntries(STOPS).map((r) => r.label)).toEqual(LABELS);
});

test('cada entrada aponta para a primeira parada do cômodo e cobre todas as dele', () => {
	const entries = roomEntries(STOPS);

	const sala = entries.find((r) => r.label === 'Sala de estar')!;
	expect(sala.href).toBe('#parada-sobre');
	expect(sala.last - sala.first).toBe(1);

	for (const entry of entries) {
		expect(entry.href).toBe(`#parada-${STOPS[entry.first].id}`);
		const own = STOPS.slice(entry.first, entry.last + 1);
		expect(own.map((s) => s.label)).toEqual(own.map(() => entry.label));
	}
	// sem buracos nem sobras: os intervalos emendam e cobrem o tour inteiro
	expect(entries.map((r) => r.first)).toEqual([0, ...entries.slice(0, -1).map((r) => r.last + 1)]);
	expect(entries.at(-1)!.last).toBe(STOPS.length - 1);
});

test('currentRoom acha o cômodo de qualquer parada, e prende nos extremos', () => {
	const entries = roomEntries(STOPS);
	STOPS.forEach((stop, i) => expect(entries[currentRoom(entries, i)].label).toBe(stop.label));
	expect(currentRoom(entries, -1)).toBe(0);
	expect(currentRoom(entries, 999)).toBe(entries.length - 1);
});

test('no modo página, cômodo sem conteúdo não entra na lista e a Entrada é a primeira', () => {
	const listed = listedRooms(roomEntries(STOPS), STOPS);
	expect(listed.map((r) => r.label)).toEqual(LABELS.slice(1));
	// os índices continuam sendo os das paradas do tour
	expect(listed[0].first).toBe(1);
	expect(currentRoom(listed, 0)).toBe(0);
});

test('a seção atual do modo página é a última cujo topo chegou à linha da âncora', () => {
	// topos relativos à tela; a segunda seção é curta e a terceira começa logo abaixo
	expect(sectionAtLine([-240, 60, 300], 60)).toBe(1);
	// a âncora pode parar uma fração de pixel abaixo da linha
	expect(sectionAtLine([-240, 60.6, 300], 60)).toBe(1);
	expect(sectionAtLine([-500, -240, 64], 60)).toBe(1);
	// seção de altura zero divide o topo com a seguinte: vale a seguinte
	expect(sectionAtLine([32, 32, 300], 60)).toBe(1);
	expect(sectionAtLine([200, 400], 60)).toBe(0);
	expect(sectionAtLine([], 60)).toBe(0);
});

const ASPECTS = [0.46, 1, 1.6, 2.2];

test('parada a parada, o cômodo da câmera é o da própria parada', () => {
	for (const aspect of ASPECTS) {
		STOPS.forEach((stop, i) => expect(roomAtProgress(i, aspect)).toBe(stop.room));
	}
});

test('no caminho até a galeria, o cômodo muda quando a câmera cruza a porta', () => {
	const leg = STOPS.findIndex((stop) => stop.room === 'galeria') - 1;
	const line = doorBetween('cozinha', 'galeria')!.line;
	for (const aspect of [1.6, 0.46]) {
		for (let k = 0; k <= 100; k++) {
			const s = leg + k / 100;
			const crossed = tourPose(s, viewFor(aspect)).z < line;
			expect(roomAtProgress(s, aspect)).toBe(crossed ? 'galeria' : 'cozinha');
		}
	}
});

test('rolando sempre para a frente, o cômodo nunca volta para trás', () => {
	const entries = roomEntries(STOPS);
	for (const aspect of ASPECTS) {
		let previous = 0;
		for (let k = 0; k <= (STOPS.length - 1) * 100; k++) {
			const index = entryOfRoom(entries, STOPS, roomAtProgress(k / 100, aspect));
			expect(index).toBeGreaterThanOrEqual(previous);
			previous = index;
		}
		expect(previous).toBe(entries.length - 1);
	}
});

test('tela sem medida ainda (zero ou NaN) não quebra a conta', () => {
	for (const aspect of [0, NaN, Infinity]) {
		expect(roomAtProgress(0, aspect)).toBe('fora');
		expect(roomAtProgress(STOPS.length - 1, aspect)).toBe(STOPS.at(-1)!.room);
	}
});
