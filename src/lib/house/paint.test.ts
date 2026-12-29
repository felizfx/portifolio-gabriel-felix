// Só o que não precisa de navegador: a pintura em si (canvas 2D) é conferida olhando a página.

import { afterEach, describe, expect, test, vi } from 'vitest';
import { BRASS, CREAM, PLASTER, RED_500, RED_900 } from './colors';
import { STOPS } from './content';
import { FONT_FAMILY } from './fonts';
import { approxMeasure, layoutPanel } from './layout';
import { canvasMeasure, inkFor } from './paint';
import { room } from './plan';
import { THEMES } from './themes';

describe('inkFor', () => {
	test('direto na parede: creme e dourado sobre a de destaque, escuro sobre a creme, as duas sem fundo', () => {
		expect(inkFor('wall', true)).toMatchObject({ text: CREAM, accent: BRASS, paper: null });
		expect(inkFor('wall', false)).toMatchObject({ text: RED_900, accent: RED_500, paper: null });
	});

	test('a folha emoldurada não muda com a parede em que está pendurada', () => {
		expect(inkFor('print', true)).toEqual(inkFor('print', false));
		expect(inkFor('print', false)).toMatchObject({ text: RED_900, accent: RED_500, paper: CREAM });
	});

	test('a tinta apagada é a mesma tinta a 75% de opacidade', () => {
		expect(inkFor('wall', true).muted).toBe('rgba(251, 238, 224, 0.75)');
		expect(inkFor('wall', false).muted).toBe('rgba(36, 11, 11, 0.75)');
		expect(inkFor('print', false).muted).toBe('rgba(36, 11, 11, 0.75)');
	});

	test('em nenhuma parada a tinta tem a cor do que está atrás dela', () => {
		for (const stop of STOPS) {
			if (!stop.slot) continue;
			const onAccentWall = room(stop.slot.room).accent === stop.slot.side;
			const ink = inkFor(THEMES[stop.slot.surface].material, onAccentWall);
			const behind = ink.paper ?? (onAccentWall ? RED_500 : PLASTER);
			expect(ink.text, stop.id).not.toBe(behind);
			expect(ink.accent, stop.id).not.toBe(behind);
		}
	});
});

describe('canvasMeasure', () => {
	/** Um contexto de mentira: cada letra mede metade do tamanho da fonte pedida. */
	function fakeContext() {
		const asked: string[] = [];
		const ctx = {
			font: '',
			measureText(text: string) {
				asked.push(this.font);
				const px = Number(/ (\d+(?:\.\d+)?)px /.exec(this.font)![1]);
				return { width: text.length * px * 0.5 };
			}
		};
		return { ctx: ctx as unknown as CanvasRenderingContext2D, asked };
	}

	test('devolve a largura em metros, proporcional ao tamanho pedido', () => {
		const measure = canvasMeasure(fakeContext().ctx);
		expect(measure('casa', 0.1, 'body', 400)).toBeCloseTo(4 * 0.1 * 0.5);
		expect(measure('casa', 0.36, 'slab', 400)).toBeCloseTo(4 * 0.36 * 0.5);
		expect(measure('casa', 0.2, 'book', 600, true)).toBeCloseTo(4 * 0.2 * 0.5);
		expect(measure('', 0.1, 'body', 400)).toBe(0);
	});

	test('mede com a família, o peso e o estilo de cada letra', () => {
		const { ctx, asked } = fakeContext();
		const measure = canvasMeasure(ctx);
		// ao ser criada, a medida já consultou o canvas para conferir se ele mede direito
		asked.length = 0;
		measure('a', 0.1, 'caps', 700);
		measure('a', 0.1, 'book', 600, true);
		measure('a', 0.1, 'slab', 400);
		expect(asked[0]).toMatch(/^700 /);
		expect(asked[0]).toContain(`"${FONT_FAMILY.caps}"`);
		expect(asked[1]).toMatch(/^italic 600 /);
		expect(asked[1]).toContain(`"${FONT_FAMILY.book}"`);
		expect(asked[2]).toContain(`"${FONT_FAMILY.slab}"`);
	});

	test('ao ser criada confere as cinco famílias: basta uma medir errado para valer a aproximada', () => {
		const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const ctx = {
			font: '',
			measureText(text: string) {
				const px = Number(/ (\d+(?:\.\d+)?)px /.exec(ctx.font)![1]);
				// só a das versais responde um absurdo
				return { width: text.length * px * (ctx.font.includes(FONT_FAMILY.caps) ? 50 : 0.5) };
			}
		};
		expect(canvasMeasure(ctx as unknown as CanvasRenderingContext2D)).toBe(approxMeasure);
		expect(warned).toHaveBeenCalledTimes(1);
		warned.mockRestore();
	});

	test('o mesmo texto na mesma fonte só é medido uma vez, em qualquer tamanho', () => {
		const { ctx, asked } = fakeContext();
		const measure = canvasMeasure(ctx);
		asked.length = 0;
		measure('parede', 0.1, 'body', 400);
		measure('parede', 0.2, 'body', 400);
		expect(asked).toHaveLength(1);
		measure('parede', 0.1, 'body', 600);
		measure('parede', 0.1, 'display', 400);
		expect(asked).toHaveLength(3);
		// o itálico é outra face: mede de novo
		measure('parede', 0.1, 'body', 400, true);
		expect(asked).toHaveLength(4);
	});

	describe('quando o canvas não mede de verdade', () => {
		afterEach(() => {
			vi.restoreAllMocks();
		});

		/** Um contexto que responde `width` a qualquer medida, como um navegador que embaralha o canvas. */
		function broken(width: (text: string, px: number) => number) {
			const ctx = {
				font: '',
				measureText(text: string) {
					return { width: width(text, Number(/ (\d+(?:\.\d+)?)px /.exec(ctx.font)![1])) };
				}
			};
			return ctx as unknown as CanvasRenderingContext2D;
		}

		test.each([
			['não é número', () => NaN],
			['é zero', () => 0],
			['é cem vezes maior', (text: string, px: number) => text.length * px * 50],
			['é cem vezes menor', (text: string, px: number) => text.length * px * 0.005]
		])('se a largura %s, vale a medida aproximada', (_, width) => {
			const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const measure = canvasMeasure(broken(width));
			expect(measure('parede', 0.1, 'body', 400)).toBe(approxMeasure('parede', 0.1, 'body', 400));
			expect(measure('Casa', 0.2, 'slab', 400)).toBe(approxMeasure('Casa', 0.2, 'slab', 400));
			expect(warned).toHaveBeenCalledTimes(1);
		});

		test('nenhum painel sai com uma letra por linha: a diagramação é a da medida aproximada', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => {});
			const measure = canvasMeasure(broken((text, px) => text.length * px * 50));
			for (const stop of STOPS) {
				if (!stop.slot) continue;
				const theme = THEMES[stop.slot.surface];
				const layout = layoutPanel(stop.blocks, stop.slot, measure, theme);
				expect(layout, stop.id).toEqual(layoutPanel(stop.blocks, stop.slot, approxMeasure, theme));
				expect(layout.cramped, stop.id).toBe(false);
			}
		});

		test('um canvas que mede direito não gera aviso', () => {
			const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
			canvasMeasure(fakeContext().ctx)('parede', 0.1, 'body', 400);
			expect(warned).not.toHaveBeenCalled();
		});
	});

	test('serve de medida para layoutPanel: nenhuma linha passa da largura do painel', () => {
		const measure = canvasMeasure(fakeContext().ctx);
		const stop = STOPS.find((s) => s.id === 'sobre')!;
		const theme = THEMES[stop.slot!.surface];
		const layout = layoutPanel(stop.blocks, stop.slot!, measure, theme);
		expect(layout.runs.length).toBeGreaterThan(2);
		for (const run of layout.runs) {
			const end = run.x + measure(run.text, run.size, run.font, run.weight, run.italic);
			expect(end, run.text).toBeLessThanOrEqual(layout.width - theme.inset + 1e-9);
		}
	});
});
