/**
 * Com as animações pausadas, a cena troca de seção com um fade: esconde, troca, mostra.
 * Dado o que se quer mostrar e o que está na tela, diz o que fazer agora.
 */
export type StaticFade = {
	/** seção que a cena deve mostrar já */
	shown: number;
	/** a cena deve estar escondida */
	fading: boolean;
	/** seção para a qual trocar depois do fade; null = nada a agendar */
	swapTo: number | null;
};

export function staticFade(input: { motionOn: boolean; wanted: number; shown: number }): StaticFade {
	if (input.motionOn) return { shown: input.wanted, fading: false, swapTo: null };
	if (input.wanted === input.shown) return { shown: input.shown, fading: false, swapTo: null };
	return { shown: input.shown, fading: true, swapTo: input.wanted };
}
