/** As fontes com que se escreve na casa: a família de cada letra, de onde ela vem e a espera por ela. */

import type { Face, FontRole } from './themes';

/** Trocar uma letra da casa é trocar a família aqui e o arquivo em `fontCss`. */
export const FONT_FAMILY: Record<FontRole, string> = {
	slab: 'Alfa Slab One',
	caps: 'Jost',
	book: 'Source Serif 4',
	display: 'Bricolage Grotesque Variable',
	body: 'Inter Variable'
};

/** Se a fonte da casa não chegar, o canvas pinta com uma do sistema que lembre a letra pedida. */
const FALLBACK: Record<FontRole, string> = {
	slab: 'Rockwell, Georgia, serif',
	caps: 'Futura, "Century Gothic", system-ui, sans-serif',
	book: 'Georgia, serif',
	display: 'system-ui, sans-serif',
	body: 'system-ui, sans-serif'
};

/** A fonte no formato que o canvas 2D e `document.fonts.load` entendem. */
export function fontOf(role: FontRole, weight: number, px: number, italic = false): string {
	return `${italic ? 'italic ' : ''}${weight} ${px}px "${FONT_FAMILY[role]}", ${FALLBACK[role]}`;
}

/**
 * O CSS do @fontsource que declara a face, só com as letras latinas; null para as fontes do site,
 * que o layout já traz. Quem pinta (`House.svelte`) importa todos: assim as fontes da casa só são
 * baixadas em /casa, e só quando a cena 3D vai mesmo ser montada.
 */
export function fontCss(face: Face): string | null {
	const style = face.italic ? '-italic' : '';
	switch (face.font) {
		case 'slab':
			return `@fontsource/alfa-slab-one/latin-${face.weight}${style}.css`;
		case 'caps':
			return `@fontsource/jost/latin-${face.weight}${style}.css`;
		case 'book':
			return `@fontsource/source-serif-4/latin-${face.weight}${style}.css`;
		default:
			return null;
	}
}

type FontLoader = { load(font: string, text?: string): Promise<unknown> };

/** `document.fonts.load` devolve as faces carregadas; lista vazia: a página não tem a fonte. */
const loaded = (faces: unknown) => !Array.isArray(faces) || faces.length > 0;

/**
 * Espera as faces pedidas por até `timeoutMs`. true se todas carregaram; false se o tempo estourou
 * ou alguma falhou. Nunca rejeita. `text` são as letras que vão ser escritas: o navegador baixa só
 * os pedaços da fonte que as contêm. Cada face que chegar depois do prazo chama `onLate`: é hora
 * de repintar o que foi pintado sem ela.
 */
export function whenFontsReady(
	fonts: FontLoader | undefined,
	faces: Face[],
	timeoutMs: number,
	options: { text?: string; onLate?: () => void } = {}
): Promise<boolean> {
	if (!fonts) return Promise.resolve(false);
	return new Promise((resolve) => {
		let late = false;
		const timer = setTimeout(() => {
			late = true;
			resolve(false);
		}, timeoutMs);
		const each = faces.map(async (face) => {
			let ok: boolean;
			try {
				ok = loaded(await fonts.load(fontOf(face.font, face.weight, 16, face.italic), options.text));
			} catch {
				ok = false;
			}
			if (ok && late) options.onLate?.();
			return ok;
		});
		void Promise.all(each).then((all) => {
			clearTimeout(timer);
			resolve(all.every(Boolean));
		});
	});
}
