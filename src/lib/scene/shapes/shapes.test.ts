import { describe, expect, test } from 'vitest';
import { EYE_CELLS, EYE_HALF_HEIGHT, irisVisibility, SHAPES } from './index';
import { MAT } from '../stations';
import type { ShapeId, Voxel } from '../types';

const ids = Object.keys(SHAPES) as ShapeId[];
const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
const span = (values: number[]) => Math.max(...values) - Math.min(...values) + 1;

describe.each(ids)('forma %s', (id) => {
	const { voxels, unit } = SHAPES[id];

	test('tem detalhe suficiente sem pesar (entre 300 e 2600 voxels)', () => {
		expect(voxels.length).toBeGreaterThanOrEqual(300);
		expect(voxels.length).toBeLessThanOrEqual(2600);
	});

	test('não tem dois voxels na mesma posição', () => {
		const keys = new Set(voxels.map((v) => `${v.x},${v.y},${v.z}`));
		expect(keys.size).toBe(voxels.length);
	});

	test('usa voxels menores que 1 (mais resolução)', () => {
		expect(unit).toBeGreaterThan(0);
		expect(unit).toBeLessThan(1);
	});
});

describe('olho', () => {
	const { voxels, unit } = SHAPES.eye;
	const byPart = (part: Voxel['part']) => voxels.filter((v) => v.part === part);
	const isIris = (v: Voxel) => ['iris', 'pupil', 'glint'].includes(v.part);

	test('tem todas as partes', () => {
		for (const part of ['frame', 'sclera', 'iris', 'pupil', 'glint'] as const) {
			expect(byPart(part).length, part).toBeGreaterThan(0);
		}
	});

	test('mantém o tamanho de antes: 21 unidades de largura, mais largo que alto', () => {
		const width = span(voxels.map((v) => v.x)) * unit;
		expect(width).toBeGreaterThan(20);
		expect(width).toBeLessThan(22);
		expect(span(voxels.map((v) => v.x))).toBeGreaterThan(span(voxels.map((v) => v.y)));
	});

	test('está centrado', () => {
		expect(Math.abs(mean(voxels.map((v) => v.x)))).toBeLessThan(0.6);
		expect(Math.abs(mean(voxels.map((v) => v.y)))).toBeLessThan(0.6);
	});

	test('tem volume: a esclera é abaulada e fica recuada em relação às pálpebras', () => {
		const frontZ = (x: number, y: number, part: Voxel['part']) =>
			Math.max(...voxels.filter((v) => v.x === x && v.y === y && v.part === part).map((v) => v.z));
		expect(frontZ(0, 3, 'sclera')).toBeGreaterThan(frontZ(-10, 0, 'sclera'));
		expect(frontZ(0, EYE_HALF_HEIGHT + 1, 'frame')).toBeGreaterThanOrEqual(frontZ(0, EYE_HALF_HEIGHT, 'sclera'));
		expect(span(voxels.map((v) => v.z))).toBeGreaterThanOrEqual(5);
	});

	test('a íris fica em relevo sobre a esclera, que continua por baixo dela', () => {
		const under = voxels.filter((v) => v.x === 0 && v.y === 0 && v.part === 'sclera');
		const over = voxels.filter((v) => v.x === 0 && v.y === 0 && isIris(v));
		expect(under.length).toBeGreaterThan(0);
		expect(Math.min(...over.map((v) => v.z))).toBeGreaterThan(Math.max(...under.map((v) => v.z)));
	});

	test('a íris vem primeiro na lista', () => {
		expect(isIris(voxels[0])).toBe(true);
	});

	test('é simétrico no eixo vertical, fora o brilho', () => {
		const at = new Map(voxels.map((v) => [`${v.x},${v.y},${v.z}`, v.part]));
		for (const v of voxels) {
			if (v.part === 'glint') continue;
			const mirrored = at.get(`${-v.x},${v.y},${v.z}`);
			expect(mirrored === v.part || mirrored === 'glint', JSON.stringify(v)).toBe(true);
		}
	});

	test('tem sombreamento: mais de um tom na moldura, na esclera e na íris', () => {
		const tones = (part: Voxel['part']) => new Set(byPart(part).map((v) => v.color)).size;
		expect(tones('frame')).toBeGreaterThanOrEqual(3);
		expect(tones('sclera')).toBeGreaterThanOrEqual(2);
		expect(tones('iris')).toBeGreaterThanOrEqual(3);
		expect(new Set(byPart('frame').map((v) => v.color)).has('#992e2e')).toBe(true);
		expect(new Set(byPart('pupil').map((v) => v.color))).toEqual(new Set(['#0d0a0a']));
	});

	test('a íris some aos poucos atrás da pálpebra, sem aparecer e sumir de repente', () => {
		expect(irisVisibility(0, 0)).toBe(1);
		expect(irisVisibility(0, EYE_HALF_HEIGHT - 1.5)).toBe(1);
		expect(irisVisibility(0, EYE_HALF_HEIGHT + 1)).toBe(0);
		expect(irisVisibility(14, 0)).toBe(0);
		let previous = 1;
		for (let y = 0; y <= EYE_HALF_HEIGHT + 2; y += 0.1) {
			const now = irisVisibility(0, y);
			expect(now).toBeLessThanOrEqual(previous);
			expect(previous - now).toBeLessThan(0.2); // sem saltos: nada de cubo piscando
			previous = now;
		}
	});

	test('o desenho 2D (usado sem WebGL) cobre as mesmas partes', () => {
		expect(new Set(EYE_CELLS.map((c) => c.part))).toEqual(new Set(['frame', 'sclera', 'iris', 'pupil', 'glint']));
	});
});

describe.each(['laptop', 'stairs', 'stack', 'envelope'] as const)('objeto %s', (id) => {
	const { voxels, unit } = SHAPES[id];

	test('é todo feito de "body"', () => {
		expect(voxels.every((v) => v.part === 'body')).toBe(true);
	});

	test('fica apoiado no chão ou acima dele', () => {
		expect(Math.min(...voxels.map((v) => v.y))).toBeGreaterThanOrEqual(0.5);
	});

	test('cabe em cima do tapete da estação', () => {
		expect(Math.max(...voxels.map((v) => Math.abs(v.x))) * unit).toBeLessThanOrEqual(MAT.width / 2 - 1);
		expect(Math.max(...voxels.map((v) => Math.abs(v.z))) * unit).toBeLessThanOrEqual(MAT.depth / 2 - 1);
	});

	test('tem profundidade e variedade de tons', () => {
		expect(span(voxels.map((v) => v.z))).toBeGreaterThanOrEqual(6);
		expect(new Set(voxels.map((v) => v.color)).size).toBeGreaterThanOrEqual(4);
	});
});

test('os objetos têm detalhes animados', () => {
	const kinds = (id: ShapeId) => new Set(SHAPES[id].voxels.map((v) => v.fx?.kind).filter(Boolean));
	expect(kinds('laptop')).toEqual(new Set(['type', 'steam']));
	expect(kinds('stairs')).toEqual(new Set(['wave']));
	expect(kinds('stack')).toEqual(new Set(['blink', 'float']));
	expect(kinds('envelope')).toEqual(new Set(['float']));
});

test('o código da tela é digitado em ordem, sem pular nem repetir posição', () => {
	const orders = SHAPES.laptop.voxels.flatMap((v) => (v.fx?.kind === 'type' ? [v.fx.order] : []));
	expect(orders.length).toBeGreaterThan(60);
	expect([...orders].sort((a, b) => a - b)).toEqual(Array.from({ length: orders.length }, (_, i) => i));
	const totals = new Set(SHAPES.laptop.voxels.flatMap((v) => (v.fx?.kind === 'type' ? [v.fx.total] : [])));
	expect(totals).toEqual(new Set([orders.length]));
});

test('a escada tem dois degraus, o atual mais alto e à direita', () => {
	const voxels = SHAPES.stairs.voxels;
	const top = (side: (x: number) => boolean) =>
		Math.max(...voxels.filter((v) => side(v.x) && Math.abs(v.x) < 14 && Math.abs(v.z) > 4 && Math.abs(v.z) < 6).map((v) => v.y));
	expect(top((x) => x > 0)).toBeGreaterThan(top((x) => x < 0));
});
