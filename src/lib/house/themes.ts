/**
 * Como é escrito cada painel da casa, no jeito de uma exposição: letreiro de vinil aplicado na
 * parede (título forte, coluna estreita de texto, legendas miúdas, datas com peso) e, na galeria,
 * quadros emoldurados. Só dados: quem diagrama é `layout.ts`, quem pinta é `paint.ts` e quem monta
 * a moldura é `panels.ts`.
 */

import { BRASS, CREAM, RED_500, RED_900, WOOD_DARK } from './colors';
import type { Surface } from './plan';

/**
 * `slab`: serifa egípcia pesada, dos títulos. `caps`: sem serifa geométrica, das versais espaçadas.
 * `book`: serifa de livro, do texto corrido. As outras duas são as do site.
 */
export type FontRole = 'slab' | 'caps' | 'book' | 'display' | 'body';
export type Weight = 400 | 500 | 600 | 700 | 800 | 900;
/** Com qual das tintas do painel a linha é escrita. */
export type InkRole = 'text' | 'muted' | 'accent';

export type Letter = {
	font: FontRole;
	weight: Weight;
	/** tamanho da letra, em metros */
	size: number;
	italic?: boolean;
	/** escrito em maiúsculas */
	caps?: boolean;
	/** espaço a mais entre as letras, em frações do tamanho */
	tracking?: number;
	/** altura da linha, em frações do tamanho */
	line: number;
	ink?: InkRole;
};

export type Material = 'wall' | 'print';

export type Theme = {
	/** de que é feita a peça do painel: a própria parede ou uma folha emoldurada */
	material: Material;
	/** da borda da peça até o texto */
	inset: number;
	/** largura máxima da coluna de texto: estreita, como texto de parede de exposição */
	measure: number;
	letters: {
		/** o nome que abre a exposição: versais largas, uma palavra por linha */
		titleBig: Letter;
		title: Letter;
		/** linha de apoio do título, em versais miúdas */
		heading: Letter;
		/** abertura: o texto que apresenta, um pouco maior que o corrido */
		lead: Letter;
		text: Letter;
		/** legendas: o que acompanha um nome, um número, uma peça */
		caption: Letter;
		/** rótulos em versais: nome de grupo, de campo, de pessoa, de passo */
		label: Letter;
		quote: Letter;
		/** números grandes: os fatos e a numeração dos passos */
		figure: Letter;
		/** datas, com peso */
		date: Letter;
	};
	/** espaço antes de um bloco: o normal, entre parágrafos, depois do título e entre rótulo e valor */
	gaps: { block: number; tight: number; title: number; label: number };
	/** em quantas colunas, no máximo, se repartem os grupos e os números */
	columns: number;
	/** quanto os títulos saem da parede, como letras recortadas, em metros; 0 = chapados */
	relief: number;
};

const slab = (size: number, more: Partial<Letter> = {}): Letter => ({
	font: 'slab',
	weight: 400,
	size,
	line: 1.2,
	...more
});
const caps = (size: number, weight: Weight, tracking: number, more: Partial<Letter> = {}): Letter => ({
	font: 'caps',
	weight,
	size,
	caps: true,
	tracking,
	line: 1.5,
	...more
});
const book = (size: number, more: Partial<Letter> = {}): Letter => ({
	font: 'book',
	weight: 400,
	size,
	line: 1.5,
	...more
});

/** Texto de parede: vinil direto na parede, alinhado à esquerda, com muita parede em volta. */
const VINYL: Theme = {
	material: 'wall',
	inset: 0.1,
	measure: 2,
	letters: {
		titleBig: caps(0.3, 500, 0.2, { line: 1.15 }),
		title: slab(0.2, { caps: true, tracking: 0.02 }),
		heading: caps(0.072, 600, 0.2),
		lead: book(0.1, { italic: true }),
		text: book(0.088),
		caption: book(0.075, { line: 1.45 }),
		label: caps(0.066, 600, 0.16, { ink: 'accent' }),
		quote: book(0.105, { italic: true }),
		figure: slab(0.34, { line: 1.05 }),
		date: slab(0.14, { ink: 'accent' })
	},
	gaps: { block: 0.12, tight: 0.07, title: 0.1, label: 0.01 },
	columns: 3,
	relief: 0.025
};

export const THEMES: Record<Surface, Theme> = {
	vinyl: VINYL,
	// a parede de abertura: o texto de apresentação numa coluna mais estreita, sob o nome
	opening: { ...VINYL, measure: 1.6, gaps: { ...VINYL.gaps, title: 0.12 } },
	// currículo: os grupos em duas colunas, mais juntos, para caberem todos na altura da parede
	columns: { ...VINYL, columns: 2, gaps: { ...VINYL.gaps, block: 0.09 } },
	// quadro da galeria: a mesma letra, em tinta escura sobre papel, dentro da moldura
	framed: {
		...VINYL,
		material: 'print',
		inset: 0.17,
		// impresso na folha: nada salta
		relief: 0,
		letters: { ...VINYL.letters, title: slab(0.28, { caps: true, tracking: 0.02, line: 1.15 }) }
	}
};

export type Frame = { width: number; depth: number; color: string };

export type MaterialSpec = {
	/** cor do fundo; null = letreiro direto na parede, sem fundo */
	paper: string | null;
	/** as tintas; `muted` é a de texto mais rala */
	ink: { text: string; accent: string };
	/** as tintas quando a parede atrás é a de destaque (só para o que não tem fundo) */
	inkOnAccent?: { text: string; accent: string };
	frame: Frame | null;
	/** a que distância da parede fica a face pintada */
	lift: number;
	/** luminária de galeria em cima da moldura */
	light: boolean;
};

export const MATERIALS: Record<Material, MaterialSpec> = {
	// vinil: escuro sobre a parede creme, creme e dourado sobre a vermelha
	wall: {
		paper: null,
		ink: { text: RED_900, accent: RED_500 },
		inkOnAccent: { text: CREAM, accent: BRASS },
		frame: null,
		lift: 0.003,
		light: false
	},
	print: {
		paper: CREAM,
		ink: { text: RED_900, accent: RED_500 },
		frame: { width: 0.06, depth: 0.05, color: WOOD_DARK },
		lift: 0.02,
		light: true
	}
};

/** A face pintada de uma peça, em metros no painel: o que sobra por dentro da moldura. */
export function faceOf(piece: { material: Material; x: number; y: number; w: number; h: number }) {
	const inset = MATERIALS[piece.material].frame?.width ?? 0;
	return {
		x: piece.x + inset,
		y: piece.y + inset,
		w: piece.w - 2 * inset,
		h: piece.h - 2 * inset
	};
}

export type Face = { font: FontRole; weight: Weight; italic: boolean };

/** Todas as faces de fonte que algum tema usa, sem repetir: é o que precisa estar carregado antes de pintar. */
export const FACES: Face[] = (() => {
	const seen = new Map<string, Face>();
	for (const theme of Object.values(THEMES)) {
		for (const { font, weight, italic = false } of Object.values(theme.letters)) {
			seen.set(`${font} ${weight} ${italic}`, { font, weight, italic });
		}
	}
	return [...seen.values()];
})();
