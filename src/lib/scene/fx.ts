/**
 * Pequenas animações dos objetos: detalhes que dão vida à cena.
 * Cada voxel pode ter um efeito; `fxState` diz, para um instante, como ele deve aparecer.
 * Deslocamentos são em células do próprio objeto.
 */
export type Fx =
	/** aparece em ordem, como texto sendo digitado; `off` é a cor da tela vazia */
	| { kind: 'type'; order: number; total: number; off: string }
	/** luz que acende e apaga; `phase` (0..1) dessincroniza as luzes */
	| { kind: 'blink'; phase: number; off: string }
	/** sobe e desce devagar */
	| { kind: 'float'; phase: number; amount: number }
	/** tremula; `reach` é a distância até o mastro */
	| { kind: 'wave'; reach: number }
	/** sobe, some e recomeça, como vapor */
	| { kind: 'steam'; phase: number };

export type FxState = {
	light: 'on' | 'off' | 'cursor';
	dx: number;
	dy: number;
	dz: number;
	scale: number;
};

/** Caracteres digitados por segundo. */
export const TYPE_SPEED = 14;
/** Tempo com o código completo na tela antes de recomeçar. */
export const TYPE_HOLD_S = 2.5;

const fraction = (value: number) => value - Math.floor(value);

/** `still` = animações pausadas: devolve a pose de descanso (tudo escrito, luzes acesas, nada se move). */
export function fxState(fx: Fx, timeS: number, still: boolean): FxState {
	const t = Number.isFinite(timeS) ? timeS : 0;
	const state: FxState = { light: 'on', dx: 0, dy: 0, dz: 0, scale: 1 };

	switch (fx.kind) {
		case 'type': {
			if (still) break;
			const cycle = fx.total / TYPE_SPEED + TYPE_HOLD_S;
			const typed = Math.floor((t % cycle) * TYPE_SPEED);
			if (fx.order === typed) state.light = 'cursor';
			else if (fx.order > typed) state.light = 'off';
			break;
		}
		case 'blink':
			if (!still && fraction(t * 0.9 + fx.phase) >= 0.55) state.light = 'off';
			break;
		case 'float':
			if (!still) state.dy = Math.sin(t * 0.9 + fx.phase * Math.PI * 2) * fx.amount;
			break;
		case 'wave':
			if (!still) state.dz = Math.sin(t * 5 - fx.reach * 0.9) * 0.22 * fx.reach;
			break;
		case 'steam': {
			const rise = still ? 0.5 : fraction(t * 0.4 + fx.phase);
			state.dy = rise * 6;
			state.scale = Math.sin(Math.PI * rise);
			break;
		}
	}
	return state;
}
