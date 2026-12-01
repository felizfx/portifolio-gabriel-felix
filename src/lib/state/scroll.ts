/** Lógica pura de rolagem: nada aqui toca no DOM. */

const clamp01 = (value: number) => (value > 0 ? (value < 1 ? value : 1) : 0);

/**
 * Em que trecho entre seções a rolagem está, e quanto dele já passou.
 * `tops` são os topos das seções em px, em ordem; o trecho i vai de tops[i] a tops[i+1].
 */
export function sectionProgress(scrollY: number, tops: number[]): { index: number; t: number } {
	if (tops.length < 2 || !Number.isFinite(scrollY)) return { index: 0, t: 0 };

	let index = 0;
	for (let i = 0; i < tops.length - 1; i++) {
		if (scrollY >= tops[i]) index = i;
	}
	const span = tops[index + 1] - tops[index];
	const t = span > 0 ? clamp01((scrollY - tops[index]) / span) : 0;
	return { index, t };
}

/** Seção considerada "atual": a que contém o ponto a 40% da altura da tela. */
export function activeSection(scrollY: number, tops: number[], viewportH: number): number {
	const probe = scrollY + viewportH * 0.4;
	let active = 0;
	for (let i = 0; i < tops.length; i++) {
		if (probe >= tops[i]) active = i;
	}
	return active;
}

/** Fração da página já rolada, em 0..1. */
export function pageProgress(scrollY: number, scrollHeight: number, viewportH: number): number {
	const max = scrollHeight - viewportH;
	return max > 0 ? clamp01(scrollY / max) : 0;
}
