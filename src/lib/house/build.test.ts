// Só o que não precisa de navegador: as texturas (canvas 2D) são conferidas olhando a página.

import { Box3, Color, PlaneGeometry, Vector3, type BufferGeometry } from 'three';
import { describe, expect, test, vi } from 'vitest';
import {
	boxesToGeometry,
	floorGeometry,
	hillsGeometry,
	joinGeometries,
	roofsToGeometry,
	shadowGeometry,
	skyGeometry
} from './build';
import { RED_500, SKY_HORIZON, SKY_TOP, WOOD } from './colors';
import { room, WALL_T } from './plan';
import { ROOF_BASE, roofs, shellBoxes, type Box } from './shell';

const bounds = (geometry: BufferGeometry) =>
	new Box3().setFromBufferAttribute(geometry.getAttribute('position') as never);
/** A cor do vértice, como '#rrggbb' (os vértices guardam float32: comparar números exatos falharia). */
const colorAt = (geometry: BufferGeometry, vertex: number) =>
	'#' +
	new Color().fromBufferAttribute(geometry.getAttribute('color') as never, vertex).getHexString();
const box = (x: number, y: number, z: number, color: string): Box => ({
	x,
	y,
	z,
	w: 1,
	h: 2,
	d: 3,
	color
});

describe('caixas', () => {
	test('viram uma geometria só, com a cor de cada caixa em todos os vértices dela', () => {
		const geometry = boxesToGeometry([box(0, 1, 0, RED_500), box(5, 1, 0, WOOD)]);
		const { count } = geometry.getAttribute('position');
		expect(count).toBe(48);
		expect(geometry.getAttribute('color').count).toBe(48);
		expect(geometry.getAttribute('normal').count).toBe(48);
		expect(geometry.index!.count).toBe(72);
		for (let i = 0; i < 24; i++) expect(colorAt(geometry, i)).toBe(RED_500);
		for (let i = 24; i < 48; i++) expect(colorAt(geometry, i)).toBe(WOOD);
	});

	test('ficam no lugar e no tamanho pedidos', () => {
		const size = bounds(boxesToGeometry([box(5, 1, -2, WOOD)]));
		expect(size.min.toArray()).toEqual([4.5, 0, -3.5]);
		expect(size.max.toArray()).toEqual([5.5, 2, -0.5]);
	});

	test('a casca inteira cabe num mesh, e uma lista vazia não quebra', () => {
		const shell = shellBoxes();
		expect(boxesToGeometry(shell).getAttribute('position').count).toBe(shell.length * 24);
		expect(boxesToGeometry([]).getAttribute('position')).toBeUndefined();
		expect(joinGeometries([]).index).toBeNull();
	});

	test('geometrias que não combinam dão um erro claro, em vez de um mesh sem geometria', () => {
		// o three avisa no console e devolve null quando uma parte tem um atributo que a outra não tem
		const warned = vi.spyOn(console, 'error').mockImplementation(() => {});
		const plain = new PlaneGeometry(1, 1);
		const withoutUv = new PlaneGeometry(1, 1);
		withoutUv.deleteAttribute('uv');
		expect(() => joinGeometries([plain, withoutUv])).toThrow(
			'Não deu para juntar 2 geometrias da casa'
		);
		warned.mockRestore();
	});
});

describe('telhado', () => {
	test('cada telhado cobre as paredes com beiral e sobe até a cumeeira', () => {
		for (const roof of roofs()) {
			const size = bounds(roofsToGeometry([roof]));
			// passa das paredes de fora em todos os lados (atrás, o da frente entra sob o vizinho)
			expect(size.min.x).toBeLessThan(roof.x0 - WALL_T - 0.2);
			expect(size.max.x).toBeGreaterThan(roof.x1 + WALL_T + 0.2);
			expect(size.min.z).toBeLessThan(roof.z0 - WALL_T - 0.2);
			expect(size.max.z).toBeGreaterThan(roof.z1 + WALL_T + 0.2);
			// o beiral desce um pouco abaixo do topo da parede; a cumeeira fica `rise` acima dele
			expect(size.min.y).toBeLessThan(ROOF_BASE);
			expect(size.min.y).toBeGreaterThan(ROOF_BASE - 0.3);
			expect(size.max.y).toBeGreaterThan(ROOF_BASE + roof.rise);
			expect(size.max.y).toBeLessThan(ROOF_BASE + roof.rise + 0.4);
		}
	});

	test('o telhado dos fundos tem a cumeeira de leste a oeste e não cobre a varanda', () => {
		const [, rear] = roofs();
		const geometry = roofsToGeometry([rear]);
		const position = geometry.getAttribute('position');
		const top = bounds(geometry).max.y;
		const ridge = new Vector3();
		const ridgeZ: number[] = [];
		for (let i = 0; i < position.count; i++) {
			ridge.fromBufferAttribute(position as never, i);
			if (ridge.y > top - 0.05) ridgeZ.push(ridge.z);
		}
		// os pontos mais altos ficam todos no meio do bloco, na linha z da cumeeira
		for (const z of ridgeZ) expect(z).toBeCloseTo((rear.z0 + rear.z1) / 2, 0);
		expect(bounds(geometry).min.z).toBeGreaterThan(room('varanda').z1 - 0.6);
	});

	test('junta com as caixas numa geometria só', () => {
		const boxes = boxesToGeometry([box(0, 1, 0, WOOD)]);
		const roof = roofsToGeometry(roofs());
		const total = boxes.getAttribute('position').count + roof.getAttribute('position').count;
		expect(joinGeometries([boxes, roof]).getAttribute('position').count).toBe(total);
	});
});

describe('piso, sombras e céu', () => {
	test('o piso cobre o cômodo, no chão, com a textura medida em metros', () => {
		const sala = room('sala');
		const geometry = floorGeometry(sala);
		const size = bounds(geometry);
		const corners = [...size.min.toArray(), ...size.max.toArray()];
		const expected = [sala.x0, 0, sala.z0, sala.x1, 0, sala.z1];
		corners.forEach((value, i) => expect(value).toBeCloseTo(expected[i], 9));
		// a mesma tábua em qualquer cômodo: o uv depende só da posição no mundo
		const uv = geometry.getAttribute('uv');
		const position = geometry.getAttribute('position');
		const span = position.getZ(0) / uv.getX(0);
		for (let i = 0; i < uv.count; i++) {
			expect(uv.getX(i) * span).toBeCloseTo(position.getZ(i), 5);
			expect(uv.getY(i) * span).toBeCloseTo(position.getX(i), 5);
		}
		expect(span).toBeGreaterThan(1);
	});

	test('cada mancha de sombra vira um retângulo pouco maior que o móvel, rente ao que há embaixo', () => {
		const spot = { x0: 1, x1: 2, z0: -3, z1: -1, y: 0.022 };
		const geometry = shadowGeometry([spot, { ...spot, x0: 5, x1: 6 }]);
		expect(geometry.getAttribute('position').count).toBe(8);
		const size = bounds(shadowGeometry([spot]));
		expect(size.min.x).toBeLessThan(spot.x0);
		expect(size.min.x).toBeGreaterThan(spot.x0 - 0.3);
		expect(size.max.z).toBeGreaterThan(spot.z1);
		expect(size.min.y).toBeGreaterThan(spot.y);
		expect(size.max.y).toBeLessThan(spot.y + 0.01);
	});

	test('o céu vai da cor do horizonte, embaixo, à do alto, em cima', () => {
		const geometry = skyGeometry(100);
		const position = geometry.getAttribute('position');
		let top = 0;
		let horizon = 0;
		for (let i = 0; i < position.count; i++) {
			if (position.getY(i) > position.getY(top)) top = i;
			if (Math.abs(position.getY(i)) < Math.abs(position.getY(horizon))) horizon = i;
		}
		expect(colorAt(geometry, top)).toBe(SKY_TOP);
		expect(colorAt(geometry, horizon)).toBe(SKY_HORIZON);
	});

	test('os morros dão a volta na casa, com alturas dentro do pedido, iguais para a mesma semente', () => {
		const height: [number, number] = [2, 9];
		const options = { cx: 10, cz: -5, radius: 50, height, haze: 0.5, seed: 3 };
		const position = hillsGeometry(options).getAttribute('position');
		const tops: number[] = [];
		for (let i = 1; i < position.count; i += 2) {
			expect(Math.hypot(position.getX(i) - 10, position.getZ(i) + 5)).toBeCloseTo(50, 4);
			tops.push(position.getY(i));
		}
		expect(Math.min(...tops)).toBeGreaterThanOrEqual(2);
		expect(Math.max(...tops)).toBeLessThanOrEqual(9);
		expect(Math.max(...tops) - Math.min(...tops)).toBeGreaterThan(2);
		// fecha a volta sem degrau
		expect(tops[0]).toBeCloseTo(tops[tops.length - 1], 4);
		const again = hillsGeometry(options).getAttribute('position');
		expect(again.getY(11)).toBe(position.getY(11));
	});
});
