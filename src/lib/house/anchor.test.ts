import { describe, expect, test } from 'vitest';
import { placeAt, scrollFor, type SectionLayout } from './anchor';

/** Seções coladas umas nas outras, a partir de `start`. */
function stacked(heights: number[], start = 0): SectionLayout {
	let top = start;
	const tops = heights.map((height) => (top += height) - height);
	return { tops, heights };
}

const screens = [1.64, 2.07, 1.18, 3, 1];
const track = (viewport: number) => stacked(screens.map((n) => n * viewport));

describe('placeAt', () => {
	test('diz a seção e a fração dela que já passou', () => {
		const layout = stacked([100, 200, 300]);
		expect(placeAt(0, layout)).toEqual({ index: 0, t: 0 });
		expect(placeAt(150, layout)).toEqual({ index: 1, t: 0.25 });
		expect(placeAt(300, layout)).toEqual({ index: 2, t: 0 });
	});

	test('antes da primeira seção e depois da última, prende nas pontas', () => {
		const layout = stacked([100, 200], 50);
		expect(placeAt(-30, layout)).toEqual({ index: 0, t: 0 });
		expect(placeAt(20, layout)).toEqual({ index: 0, t: 0 });
		expect(placeAt(9999, layout)).toEqual({ index: 1, t: 1 });
	});

	test('sem seções não dá NaN', () => {
		expect(placeAt(10, stacked([]))).toEqual({ index: 0, t: 0 });
	});
});

describe('scrollFor', () => {
	test('ida e volta: a rolagem devolvida é a de partida', () => {
		const layout = track(900);
		const end = layout.tops[screens.length - 1];
		for (let y = 0; y <= end; y += 37) {
			expect(scrollFor(placeAt(y, layout), layout)).toBeCloseTo(y, 6);
		}
	});

	test('quando a janela muda de altura, o lugar no percurso é o mesmo', () => {
		const [small, tall] = [track(700), track(900)];
		for (let y = 0; y <= small.tops[screens.length - 1]; y += 41) {
			const before = placeAt(y, small);
			const after = placeAt(scrollFor(before, tall), tall);
			expect(after.index + after.t).toBeCloseTo(before.index + before.t, 6);
		}
	});

	test('fração ou índice fora do intervalo prendem nas pontas', () => {
		const layout = stacked([100, 200]);
		expect(scrollFor({ index: 1, t: 7 }, layout)).toBe(300);
		expect(scrollFor({ index: 1, t: -2 }, layout)).toBe(100);
		expect(scrollFor({ index: 9, t: 0 }, layout)).toBe(100);
		expect(scrollFor({ index: -1, t: 0 }, layout)).toBe(0);
		expect(scrollFor({ index: 0, t: 0 }, stacked([]))).toBe(0);
	});

	test('seção de altura zero (a fachada no modo página) não dá NaN nem sai do lugar', () => {
		const page = stacked([0, 400, 500], 32);
		expect(scrollFor({ index: 0, t: 0.5 }, page)).toBe(32);
		const place = placeAt(32, page);
		expect(Number.isFinite(place.t)).toBe(true);
		expect(scrollFor(place, page)).toBe(32);
		expect(placeAt(32, stacked([0]))).toEqual({ index: 0, t: 0 });
	});
});
