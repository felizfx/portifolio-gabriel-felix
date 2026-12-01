import { activeSection, pageProgress, sectionProgress } from './scroll';

let y = $state(0);
let index = $state(0);
let t = $state(0);
let active = $state(0);
let page = $state(0);

/** Estado reativo da rolagem. Somente leitura para quem consome. */
export const scroll = {
	get y() {
		return y;
	},
	/** trecho atual entre seções */
	get index() {
		return index;
	},
	/** progresso (0..1) dentro do trecho atual */
	get t() {
		return t;
	},
	/** índice da seção em destaque */
	get active() {
		return active;
	},
	/** progresso (0..1) da página inteira */
	get page() {
		return page;
	}
};

/**
 * Começa a acompanhar a rolagem das seções marcadas com `data-section`.
 * Chamar no cliente (onMount). Devolve a função de limpeza.
 */
export function trackScroll(): () => void {
	let tops: number[] = [];

	const update = () => {
		y = window.scrollY;
		const progress = sectionProgress(y, tops);
		index = progress.index;
		t = progress.t;
		active = activeSection(y, tops, window.innerHeight);
		page = pageProgress(y, document.documentElement.scrollHeight, window.innerHeight);
	};

	const measure = () => {
		tops = [...document.querySelectorAll<HTMLElement>('[data-section]')].map(
			(section) => section.getBoundingClientRect().top + window.scrollY
		);
		update();
	};

	measure();
	window.addEventListener('scroll', update, { passive: true });
	window.addEventListener('resize', measure, { passive: true });
	const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
	observer?.observe(document.body);

	return () => {
		window.removeEventListener('scroll', update);
		window.removeEventListener('resize', measure);
		observer?.disconnect();
	};
}
