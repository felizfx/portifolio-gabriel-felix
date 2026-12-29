import { describe, expect, test } from 'vitest';
import { BRASS, CREAM, RED_500, RED_900 } from './colors';
import { SLOTS } from './plan';
import { FACES, faceOf, MATERIALS, THEMES, type Material } from './themes';

/** px por metro no celular em pé (390 × 844), com a câmera diante de uma vaga de 2.2 m de largura. */
const PHONE_PX_PER_METER = 164;
const materials = Object.keys(MATERIALS) as Material[];

describe('temas', () => {
	test('toda vaga da planta tem um tema', () => {
		for (const slot of SLOTS) expect(THEMES[slot.surface], slot.id).toBeDefined();
	});

	test('a margem de cada tema passa da moldura do seu material, com folga para o texto respirar', () => {
		for (const [name, theme] of Object.entries(THEMES)) {
			const frame = MATERIALS[theme.material].frame?.width ?? 0;
			expect(theme.inset, name).toBeGreaterThanOrEqual(frame + 0.1 - 1e-9);
		}
	});

	test('a coluna de texto é estreita: no máximo uns 2 m, e na abertura ainda menos', () => {
		for (const [name, theme] of Object.entries(THEMES)) {
			expect(theme.measure, name).toBeLessThanOrEqual(2);
			expect(theme.measure, name).toBeGreaterThan(1.2);
		}
		expect(THEMES.opening.measure).toBeLessThan(THEMES.vinyl.measure);
	});

	test('no celular o texto corrido tem pelo menos uns 14 px e o miúdo uns 11 px', () => {
		for (const [name, { letters }] of Object.entries(THEMES)) {
			for (const key of ['text', 'lead', 'quote'] as const) {
				expect(letters[key].size * PHONE_PX_PER_METER, `${name}.${key}`).toBeGreaterThanOrEqual(14);
			}
			expect(letters.caption.size * PHONE_PX_PER_METER, name).toBeGreaterThanOrEqual(11);
			// versais leem maiores que o tamanho nominal: a altura delas é a da letra inteira
			for (const key of ['heading', 'label'] as const) {
				expect(letters[key].caps, `${name}.${key}`).toBe(true);
				expect(letters[key].size * PHONE_PX_PER_METER, `${name}.${key}`).toBeGreaterThanOrEqual(10.5);
			}
			// do título à legenda, cada degrau é menor que o anterior
			expect(letters.titleBig.size, name).toBeGreaterThan(letters.title.size);
			expect(letters.title.size, name).toBeGreaterThan(letters.date.size);
			expect(letters.date.size, name).toBeGreaterThan(letters.lead.size);
			expect(letters.lead.size, name).toBeGreaterThan(letters.text.size);
			expect(letters.text.size, name).toBeGreaterThan(letters.caption.size);
		}
	});

	test('toda linha tem altura para a letra, e o texto corrido tem entrelinha generosa', () => {
		for (const [name, { letters }] of Object.entries(THEMES)) {
			for (const [key, letter] of Object.entries(letters)) {
				expect(letter.line, `${name}.${key}`).toBeGreaterThanOrEqual(1.05);
				expect(letter.line, `${name}.${key}`).toBeLessThanOrEqual(1.6);
			}
			expect(letters.text.line, name).toBeGreaterThanOrEqual(1.45);
		}
	});

	test('a letra é de exposição: título em serifa pesada, rótulos em versais espaçadas, texto em serifa de livro', () => {
		for (const [name, { letters }] of Object.entries(THEMES)) {
			expect(letters.title, name).toMatchObject({ font: 'slab', caps: true });
			expect(letters.titleBig, name).toMatchObject({ font: 'caps', caps: true });
			expect(letters.titleBig.tracking, name).toBeGreaterThanOrEqual(0.15);
			for (const key of ['heading', 'label'] as const) {
				expect(letters[key].font, `${name}.${key}`).toBe('caps');
				expect(letters[key].tracking, `${name}.${key}`).toBeGreaterThanOrEqual(0.1);
			}
			for (const key of ['lead', 'text', 'caption', 'quote'] as const) {
				expect(letters[key].font, `${name}.${key}`).toBe('book');
			}
			for (const key of ['figure', 'date'] as const) {
				expect(letters[key].font, `${name}.${key}`).toBe('slab');
			}
			// as datas levam a tinta de destaque; o nome de abertura e os títulos, a mesma tinta do texto
			expect(letters.date.ink, name).toBe('accent');
			expect(letters.titleBig.ink ?? 'text', name).toBe('text');
			expect(letters.title.ink ?? 'text', name).toBe('text');
		}
	});

	test('só os quadros da galeria são folhas emolduradas; o resto é letreiro direto na parede', () => {
		for (const slot of SLOTS) {
			const framed = slot.room === 'galeria';
			expect(THEMES[slot.surface].material, slot.id).toBe(framed ? 'print' : 'wall');
		}
	});

	test('na parede os títulos saltam de 2 a 3 cm, como letras recortadas; na folha impressa, nada salta', () => {
		for (const [name, theme] of Object.entries(THEMES)) {
			if (theme.material === 'print') expect(theme.relief, name).toBe(0);
			else {
				expect(theme.relief, name).toBeGreaterThanOrEqual(0.02);
				expect(theme.relief, name).toBeLessThanOrEqual(0.03);
			}
		}
	});
});

describe('materiais', () => {
	test('na parede o letreiro é escuro sobre a creme e creme com dourado sobre a vermelha', () => {
		expect(MATERIALS.wall).toMatchObject({
			paper: null,
			frame: null,
			ink: { text: RED_900, accent: RED_500 },
			inkOnAccent: { text: CREAM, accent: BRASS }
		});
		expect(MATERIALS.wall.lift).toBeLessThan(0.005);
	});

	test('a folha tem fundo, tinta que não é da cor dele, e fica dentro da moldura, afastada da parede', () => {
		const { paper, ink, frame, lift } = MATERIALS.print;
		expect(paper).toBe(CREAM);
		expect(ink.text).not.toBe(paper);
		expect(ink.accent).not.toBe(paper);
		expect(lift).toBeGreaterThan(0);
		expect(lift).toBeLessThan(frame!.depth);
		expect(MATERIALS.print.inkOnAccent).toBeUndefined();
	});

	test('faceOf tira a moldura dos quatro lados; sem moldura, a face é a peça inteira', () => {
		const piece = { x: 0.2, y: 0.1, w: 1, h: 0.8 };
		const { width } = MATERIALS.print.frame!;
		const face = faceOf({ ...piece, material: 'print' });
		expect(face.x).toBeCloseTo(0.2 + width);
		expect(face.y).toBeCloseTo(0.1 + width);
		expect(face.w).toBeCloseTo(1 - 2 * width);
		expect(face.h).toBeCloseTo(0.8 - 2 * width);
		expect(faceOf({ ...piece, material: 'wall' })).toEqual(piece);
	});

	test('as cores são quentes: vermelho ≥ verde ≥ azul, sem nada de azul ou verde', () => {
		const used = [
			BRASS,
			...materials.flatMap((material) => {
				const { paper, ink, inkOnAccent, frame } = MATERIALS[material];
				return [paper, ink.text, ink.accent, inkOnAccent?.text, inkOnAccent?.accent, frame?.color];
			})
		].filter((color): color is string => typeof color === 'string');
		expect(used.length).toBeGreaterThan(7);
		for (const color of used) {
			expect(color).toMatch(/^#[0-9a-f]{6}$/);
			const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
			expect(r, color).toBeGreaterThanOrEqual(g);
			expect(g, color).toBeGreaterThanOrEqual(b);
		}
	});
});

describe('FACES', () => {
	const keys = FACES.map((face) => `${face.font} ${face.weight} ${face.italic}`);

	test('lista sem repetir as faces que os temas usam, das três famílias novas', () => {
		expect(new Set(keys).size).toBe(keys.length);
		expect(new Set(FACES.map((face) => face.font))).toEqual(new Set(['slab', 'caps', 'book']));
		for (const key of ['slab 400 false', 'caps 600 false', 'book 400 false', 'book 400 true']) {
			expect(keys).toContain(key);
		}
	});

	test('nenhum tema pede uma letra que ficou de fora', () => {
		for (const [name, theme] of Object.entries(THEMES)) {
			for (const { font, weight, italic = false } of Object.values(theme.letters)) {
				expect(keys, `${name}: ${font} ${weight}`).toContain(`${font} ${weight} ${italic}`);
			}
		}
	});
});
