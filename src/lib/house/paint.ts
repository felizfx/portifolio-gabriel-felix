/** A tinta: pinta em canvas 2D a face de um painel, letreiro de vinil ou folha emoldurada (só navegador). */

import { RED_700, RED_900 } from './colors';
import { fontOf } from './fonts';
import {
	approxMeasure,
	type FontRole,
	type Mark,
	type Measure,
	type PanelLayout,
	type Run
} from './layout';
import { faceOf, MATERIALS, type Material } from './themes';

/** As tintas de um painel e o fundo dele; `paper` null = letreiro direto na parede. */
export type Ink = { text: string; muted: string; accent: string; paper: string | null };

const MUTED = 0.75;

function translucent(hex: string, opacity: number): string {
	const value = parseInt(hex.slice(1), 16);
	return `rgba(${value >> 16}, ${(value >> 8) & 255}, ${value & 255}, ${opacity})`;
}

export function inkFor(material: Material, onAccentWall: boolean): Ink {
	const spec = MATERIALS[material];
	// sem fundo, a tinta depende da parede: clara sobre a vermelha, escura sobre a creme
	const ink = (spec.paper === null && onAccentWall && spec.inkOnAccent) || spec.ink;
	return {
		text: ink.text,
		muted: translucent(ink.text, MUTED),
		accent: ink.accent,
		paper: spec.paper
	};
}

/** A largura do texto cresce em linha reta com o tamanho: mede-se num tamanho só e guarda-se. */
const MEASURE_PX = 100;
/** Largura de um "M" em relação ao tamanho da fonte. Fora desta faixa, o canvas não está medindo. */
const SANE_M = { min: 0.4, max: 1.6 };
const ROLES: FontRole[] = ['slab', 'caps', 'book', 'display', 'body'];

/**
 * A medida de verdade, com as fontes do canvas. Se o canvas responder absurdos (há navegadores
 * que o embaralham contra rastreio), vale a medida aproximada: o texto pode quebrar um pouco
 * antes ou depois do ideal, mas nunca sai com uma letra por linha.
 */
export function canvasMeasure(ctx: CanvasRenderingContext2D): Measure {
	const known = new Map<string, number>();
	const perUnit = (text: string, font: FontRole, weight: number, italic: boolean): number => {
		const key = `${font} ${weight} ${italic} ${text}`;
		let width = known.get(key);
		if (width === undefined) {
			ctx.font = fontOf(font, weight, MEASURE_PX, italic);
			width = ctx.measureText(text).width / MEASURE_PX;
			known.set(key, width);
		}
		return width;
	};
	const sane = ROLES.every((font) => {
		const m = perUnit('M', font, 400, false);
		return m > SANE_M.min && m < SANE_M.max;
	});
	if (!sane) {
		if (import.meta.env.DEV) {
			console.warn('[casa] o canvas não mede o texto direito: usando a medida aproximada');
		}
		return approxMeasure;
	}
	return (text, size, font, weight, italic = false) => perUnit(text, font, weight, italic) * size;
}

/** Altura das maiúsculas quando o navegador não a informa ou informa um absurdo. */
const CAP_HEIGHT = 0.7;

/**
 * Onde fica a linha de base dentro da caixa de uma linha, por unidade de tamanho: a altura das
 * maiúsculas vai no meio da caixa. É o que alinha um número grande com o nome ao lado dele, e não
 * depende de como cada navegador entende `textBaseline = 'top'`.
 */
function baselineIn(ctx: CanvasRenderingContext2D): (run: Run) => number {
	const known = new Map<string, number>();
	return (run) => {
		const key = `${run.font} ${run.weight} ${run.italic}`;
		let cap = known.get(key);
		if (cap === undefined) {
			ctx.font = fontOf(run.font, run.weight, MEASURE_PX, run.italic);
			const measured = ctx.measureText('H').actualBoundingBoxAscent / MEASURE_PX;
			cap = measured > 0 && measured < 1 ? measured : CAP_HEIGHT;
			known.set(key, cap);
		}
		return (run.line + cap) / 2;
	};
}

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('A casa não conseguiu um canvas 2D para pintar as paredes');
	return ctx;
}

/** O fundo das marcas das pessoas: os desenhos do conselho são claros, feitos para fundo escuro. */
const ICON_TILE = RED_700;

/**
 * Um desenho em grade, célula a célula, com as células em pixels inteiros para a borda sair seca.
 * `margin` são células vazias em volta dele; com `tile`, o desenho vai sobre um ladrilho dessa cor.
 */
function drawing(
	ctx: CanvasRenderingContext2D,
	mark: Mark,
	ppm: number,
	margin: number,
	tile: string | null
): void {
	if (!mark.icon) return;
	const { rows, palette } = mark.icon;
	const columns = Math.max(0, ...rows.map((row) => row.length)) + 2 * margin;
	const lines = rows.length + 2 * margin;
	const cell = Math.max(1, Math.floor(Math.min((mark.w * ppm) / columns, (mark.h * ppm) / lines)));
	const x0 = Math.round(mark.x * ppm + (mark.w * ppm - cell * columns) / 2);
	const y0 = Math.round(mark.y * ppm + (mark.h * ppm - cell * lines) / 2);
	if (tile) {
		ctx.fillStyle = tile;
		ctx.fillRect(x0, y0, cell * columns, cell * lines);
	}
	rows.forEach((row, r) => {
		[...row].forEach((char, c) => {
			const color = palette[char];
			if (!color) return;
			ctx.fillStyle = color;
			ctx.fillRect(x0 + (c + margin) * cell, y0 + (r + margin) * cell, cell, cell);
		});
	});
}

/** Escreve uma linha, com o espaço entre as letras que ela pede. */
function write(
	ctx: CanvasRenderingContext2D,
	run: Run,
	color: string,
	baseline: number,
	ppm: number
): void {
	const size = run.size * ppm;
	const x = run.x * ppm;
	const y = (run.y + baseline * run.size) * ppm;
	ctx.font = fontOf(run.font, run.weight, size, run.italic);
	ctx.fillStyle = color;
	if (!run.tracking) {
		ctx.fillText(run.text, x, y);
		return;
	}
	const spaced = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
	if (spaced.letterSpacing !== undefined) {
		spaced.letterSpacing = `${run.tracking * size}px`;
		ctx.fillText(run.text, x, y);
		spaced.letterSpacing = '0px';
		return;
	}
	// navegador sem espaçamento no canvas: uma letra de cada vez
	let at = x;
	for (const char of run.text) {
		ctx.fillText(char, at, y);
		at += ctx.measureText(char).width + run.tracking * size;
	}
}

/** A sombra que as letras em relevo fazem na parede: para baixo e um pouco de lado, como a luz do cômodo pede. */
const CONTACT = { dx: 0.006, dy: 0.016, blur: 0.014, opacity: 0.5 };
/** Folga em volta das linhas em relevo, no canvas só delas. */
const RELIEF_MARGIN = 0.03;
/** Para desenhar só a sombra: o texto vai para fora do canvas e a sombra dele volta para o lugar. */
const OFF_CANVAS = 20000;

/** A face de um painel e, se houver linhas em relevo, o recorte só com elas (em metros no painel). */
export type Painted = {
	face: HTMLCanvasElement;
	relief: { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number } | null;
};

/** A largura de uma linha no canvas, em pixels, com o espaço entre as letras. */
function widthIn(ctx: CanvasRenderingContext2D, run: Run, ppm: number): number {
	const size = run.size * ppm;
	ctx.font = fontOf(run.font, run.weight, size, run.italic);
	const letters = [...run.text].length;
	return ctx.measureText(run.text).width + run.tracking * size * Math.max(0, letters - 1);
}

/**
 * O recorte só com as linhas em relevo, sobre fundo transparente: é a textura das letras que saltam
 * da parede. Fica do tamanho delas, com uma folga, para não gastar memória com parede vazia.
 */
function paintRelief(
	raised: Run[],
	ink: Ink,
	baseline: (run: Run) => number,
	ruler: CanvasRenderingContext2D,
	ppm: number
): Painted['relief'] {
	if (!raised.length) return null;
	const left = Math.min(...raised.map((run) => run.x)) - RELIEF_MARGIN;
	const top = Math.min(...raised.map((run) => run.y)) - RELIEF_MARGIN;
	const right = Math.max(...raised.map((run) => run.x + widthIn(ruler, run, ppm) / ppm)) + RELIEF_MARGIN;
	const bottom = Math.max(...raised.map((run) => run.y + run.line * run.size)) + RELIEF_MARGIN;
	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, Math.round((right - left) * ppm));
	canvas.height = Math.max(1, Math.round((bottom - top) * ppm));
	const ctx = context(canvas);
	ctx.translate(-left * ppm, -top * ppm);
	ctx.textBaseline = 'alphabetic';
	for (const run of raised) write(ctx, run, ink[run.ink], baseline(run), ppm);
	// o tamanho em metros é o do canvas, já arredondado para pixels inteiros
	return { canvas, x: left, y: top, w: canvas.width / ppm, h: canvas.height / ppm };
}

/**
 * Pinta o painel num canvas de `pxPerMeter` pixels por metro: o fundo (se for folha), os fios, os
 * desenhos e o texto. O canvas cobre a face do painel, que numa folha emoldurada é o que fica por
 * dentro da moldura. As linhas em relevo não entram na face: nela vai só a sombra que fazem na
 * parede, e elas mesmas vão num recorte à parte, para quem monta as letras salientes.
 */
export function paintPanel(
	layout: PanelLayout,
	onAccentWall: boolean,
	pxPerMeter: number
): Painted {
	const ink = inkFor(layout.material, onAccentWall);
	const face = faceOf({ material: layout.material, x: 0, y: 0, w: layout.width, h: layout.height });
	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, Math.round(face.w * pxPerMeter));
	canvas.height = Math.max(1, Math.round(face.h * pxPerMeter));
	const ctx = context(canvas);
	if (ink.paper) {
		ctx.fillStyle = ink.paper;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
	}

	// daqui em diante as medidas são as do painel
	ctx.translate(-Math.round(face.x * pxPerMeter), -Math.round(face.y * pxPerMeter));
	for (const mark of layout.marks) {
		if (mark.kind === 'rule') {
			ctx.fillStyle = ink.accent;
			ctx.fillRect(
				mark.x * pxPerMeter,
				Math.round(mark.y * pxPerMeter),
				mark.w * pxPerMeter,
				Math.max(1, Math.round(mark.h * pxPerMeter))
			);
		} else {
			const person = mark.kind === 'icon';
			drawing(ctx, mark, pxPerMeter, person ? 1 : 0, person ? ICON_TILE : null);
		}
	}
	const baseline = baselineIn(ctx);
	ctx.textBaseline = 'alphabetic';
	const raised = layout.relief > 0 ? layout.runs.filter((run) => run.raised) : [];
	for (const run of layout.runs) {
		if (raised.includes(run)) continue;
		write(ctx, run, ink[run.ink], baseline(run), pxPerMeter);
	}
	// a sombra de contato das letras em relevo: só ela, sem o texto
	ctx.save();
	ctx.shadowColor = translucent(RED_900, CONTACT.opacity);
	ctx.shadowBlur = CONTACT.blur * pxPerMeter;
	ctx.shadowOffsetX = OFF_CANVAS + CONTACT.dx * pxPerMeter;
	ctx.shadowOffsetY = CONTACT.dy * pxPerMeter;
	for (const run of raised) {
		write(ctx, { ...run, x: run.x - OFF_CANVAS / pxPerMeter }, RED_900, baseline(run), pxPerMeter);
	}
	ctx.restore();
	return { face: canvas, relief: paintRelief(raised, ink, baseline, ctx, pxPerMeter) };
}
