import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { STOPS, wallLetters } from './content';
import { FONT_FAMILY, fontCss, fontOf, whenFontsReady } from './fonts';
import { FACES, type Face } from './themes';

const TWO: Face[] = [
	{ font: 'slab', weight: 400, italic: false },
	{ font: 'book', weight: 600, italic: true }
];

describe('whenFontsReady', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	test('resolve true quando todas as faces carregam, pedindo cada uma com as letras que vão ser escritas', async () => {
		const asked: [string, string | undefined][] = [];
		const fonts = {
			load: (font: string, text?: string) => {
				asked.push([font, text]);
				return Promise.resolve([{ family: font }]);
			}
		};
		await expect(whenFontsReady(fonts, TWO, 3000, { text: 'ação' })).resolves.toBe(true);
		expect(asked).toEqual([
			[fontOf('slab', 400, 16), 'ação'],
			[fontOf('book', 600, 16, true), 'ação']
		]);
		// o prazo não fica pendurado depois da resposta
		expect(vi.getTimerCount()).toBe(0);
	});

	test('resolve false quando o tempo-limite estoura, sem ficar esperando para sempre', async () => {
		const never = { load: () => new Promise(() => {}) };
		const done = whenFontsReady(never, TWO, 3000);
		await vi.advanceTimersByTimeAsync(3000);
		await expect(done).resolves.toBe(false);
	});

	test('antes do tempo-limite continua esperando', async () => {
		let answered = false;
		const never = { load: () => new Promise(() => {}) };
		void whenFontsReady(never, TWO, 3000).then(() => (answered = true));
		await vi.advanceTimersByTimeAsync(2999);
		expect(answered).toBe(false);
		await vi.advanceTimersByTimeAsync(1);
		expect(answered).toBe(true);
	});

	test('resolve false, sem lançar, quando o carregamento falha ou a API não existe', async () => {
		await expect(
			whenFontsReady({ load: () => Promise.reject(new Error('x')) }, TWO, 3000)
		).resolves.toBe(false);
		await expect(whenFontsReady(undefined, TWO, 3000)).resolves.toBe(false);
		const throws = {
			load: (): Promise<unknown> => {
				throw new Error('x');
			}
		};
		await expect(whenFontsReady(throws, TWO, 3000)).resolves.toBe(false);
		expect(vi.getTimerCount()).toBe(0);
	});

	test('resolve false quando a página não tem uma das fontes (nenhuma face carregada)', async () => {
		// document.fonts.load devolve uma lista vazia quando nenhuma @font-face atende ao pedido
		const missing = {
			load: (font: string) =>
				Promise.resolve(font.includes(FONT_FAMILY.book) ? [] : [{ family: font }])
		};
		await expect(whenFontsReady(missing, TWO, 3000)).resolves.toBe(false);
	});

	/** Um carregador em que cada face fica pendente até o teste dizer que chegou (ou que falhou). */
	function slowFonts() {
		const arrive = new Map<string, (faces: unknown[]) => void>();
		const fail = new Map<string, (error: Error) => void>();
		const load = (font: string) =>
			new Promise<unknown[]>((resolve, reject) => {
				arrive.set(font, resolve);
				fail.set(font, reject);
			});
		return { load, arrive, fail };
	}

	test('fonte que chega depois do prazo avisa, para as paredes serem repintadas', async () => {
		const fonts = slowFonts();
		const onLate = vi.fn();
		const done = whenFontsReady(fonts, TWO, 3000, { onLate });
		// a primeira chega a tempo: não é atraso
		fonts.arrive.get(fontOf('slab', 400, 16))!([{}]);
		await vi.advanceTimersByTimeAsync(3000);
		await expect(done).resolves.toBe(false);
		expect(onLate).not.toHaveBeenCalled();
		// a segunda chega dois segundos depois do prazo
		await vi.advanceTimersByTimeAsync(2000);
		fonts.arrive.get(fontOf('book', 600, 16, true))!([{}]);
		await vi.advanceTimersByTimeAsync(0);
		expect(onLate).toHaveBeenCalledTimes(1);
	});

	test('cada fonte atrasada avisa na sua vez, mesmo que outra nunca chegue', async () => {
		const fonts = slowFonts();
		const onLate = vi.fn();
		const three: Face[] = [...TWO, { font: 'caps', weight: 600, italic: false }];
		void whenFontsReady(fonts, three, 3000, { onLate });
		await vi.advanceTimersByTimeAsync(3000);
		fonts.arrive.get(fontOf('caps', 600, 16))!([{}]);
		await vi.advanceTimersByTimeAsync(0);
		expect(onLate).toHaveBeenCalledTimes(1);
		fonts.arrive.get(fontOf('slab', 400, 16))!([{}]);
		await vi.advanceTimersByTimeAsync(0);
		expect(onLate).toHaveBeenCalledTimes(2);
	});

	test('fonte que falha depois do prazo, ou que a página não tem, não avisa', async () => {
		const fonts = slowFonts();
		const onLate = vi.fn();
		void whenFontsReady(fonts, TWO, 3000, { onLate });
		await vi.advanceTimersByTimeAsync(3000);
		fonts.fail.get(fontOf('slab', 400, 16))!(new Error('rede'));
		fonts.arrive.get(fontOf('book', 600, 16, true))!([]);
		await vi.advanceTimersByTimeAsync(0);
		expect(onLate).not.toHaveBeenCalled();
	});

	test('fonte que chega dentro do prazo não avisa', async () => {
		const onLate = vi.fn();
		const fonts = { load: () => Promise.resolve([{}]) };
		await expect(whenFontsReady(fonts, TWO, 3000, { onLate })).resolves.toBe(true);
		await vi.advanceTimersByTimeAsync(10_000);
		expect(onLate).not.toHaveBeenCalled();
	});
});

describe('fontOf', () => {
	test('monta a fonte do canvas com peso, tamanho em px e a família entre aspas', () => {
		expect(fontOf('display', 700, 96)).toMatch(/^700 96px "Bricolage Grotesque Variable", /);
		expect(fontOf('body', 400, 12.5)).toMatch(/^400 12.5px "Inter Variable", /);
		expect(fontOf('book', 400, 20)).toBe(`400 20px "${FONT_FAMILY.book}", Georgia, serif`);
	});

	test('o itálico vem na frente, como o canvas espera', () => {
		expect(fontOf('book', 400, 10, true)).toMatch(/^italic 400 10px "/);
		expect(fontOf('book', 400, 10)).not.toContain('italic');
	});

	test('sempre termina numa família genérica, para pintar mesmo sem as fontes da casa', () => {
		for (const role of Object.keys(FONT_FAMILY) as (keyof typeof FONT_FAMILY)[]) {
			expect(fontOf(role, 400, 10)).toMatch(/, (sans-serif|serif)$/);
		}
	});
});

describe('as fontes novas', () => {
	const require = createRequire(import.meta.url);
	const added = FACES.filter((face) => fontCss(face) !== null);
	/** O caminho do arquivo dentro do pacote, e o CSS dele. */
	const cssOf = (face: Face) => readFileSync(require.resolve(fontCss(face)!), 'utf8');

	test('só as três famílias novas vêm de fora; as do site não têm CSS próprio da casa', () => {
		expect(new Set(added.map((face) => face.font))).toEqual(new Set(['slab', 'caps', 'book']));
		expect(fontCss({ font: 'body', weight: 600, italic: false })).toBeNull();
		expect(fontCss({ font: 'display', weight: 700, italic: false })).toBeNull();
		const packages = new Set(added.map((face) => fontCss(face)!.split('/').slice(0, 2).join('/')));
		expect(packages.size).toBe(3);
		for (const name of packages) expect(name).toMatch(/^@fontsource(-variable)?\//);
	});

	test('toda face usada por algum tema tem o seu CSS instalado, declarando a família, o peso e o estilo', () => {
		for (const face of added) {
			const path = require.resolve(fontCss(face)!);
			expect(existsSync(path), path).toBe(true);
			const css = cssOf(face);
			expect(css, path).toContain(`font-family: '${FONT_FAMILY[face.font]}'`);
			expect(css, path).toContain(`font-style: ${face.italic ? 'italic' : 'normal'}`);
			expect(css, path).toContain(`font-weight: ${face.weight};`);
			// só o pedaço latino da fonte: é o que o português usa
			expect([...css.matchAll(/@font-face/g)], path).toHaveLength(1);
			expect(css, path).toMatch(/files\/[a-z0-9-]+-latin-\d+-(normal|italic)\.woff2/);
		}
	});

	test('quem pinta importa o CSS de todas elas, e mais nenhum arquivo de fonte', () => {
		const house = readFileSync(new URL('./House.svelte', import.meta.url), 'utf8');
		const imported = [...house.matchAll(/import '(@fontsource[^']+)';/g)].map((m) => m[1]).sort();
		expect(imported).toEqual([...new Set(added.map((face) => fontCss(face)!))].sort());
	});

	test('as fontes cobrem o português inteiro e tudo o que está escrito nas paredes hoje', () => {
		// os acentos da língua (o conteúdo de hoje não usa todos) e a pontuação dos textos
		const PORTUGUESE = 'áàâãçéêíóôõúÁÀÂÃÇÉÊÍÓÔÕÚ—·()/@.:-"0123456789';
		const today = wallLetters(STOPS);
		for (const char of 'ãçéêó—·@/') expect(today).toContain(char);
		const letters = [...new Set([...PORTUGUESE, ...today])];
		for (const face of added) {
			const ranges = [...cssOf(face).matchAll(/unicode-range: ([^;]+);/g)].flatMap((m) =>
				m[1].split(',').map((range) => {
					const [from, to = from] = range.trim().replace('U+', '').split('-');
					return [parseInt(from, 16), parseInt(to, 16)];
				})
			);
			expect(ranges.length).toBeGreaterThan(0);
			const missing = letters.filter((char) => {
				const code = char.codePointAt(0)!;
				return !ranges.some(([from, to]) => from <= code && code <= to);
			});
			expect(missing, fontCss(face)!).toEqual([]);
		}
	});
});
