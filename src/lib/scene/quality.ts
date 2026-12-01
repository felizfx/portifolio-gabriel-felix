const MOBILE_MAX_WIDTH = 768;

export type SceneQuality = {
	/** teto de densidade de pixels do canvas */
	maxDpr: number;
	/** sombras projetadas */
	shadows: boolean;
	/** cubos com quinas chanfradas (mais triângulos) */
	bevel: boolean;
	/** partículas flutuando no ar */
	particles: number;
};

/** Nível de detalhe da cena. No celular ela fica mais leve. */
export function sceneQuality(viewportWidth: number): SceneQuality {
	return viewportWidth < MOBILE_MAX_WIDTH
		? { maxDpr: 1.5, shadows: false, bevel: false, particles: 150 }
		: { maxDpr: 2, shadows: true, bevel: true, particles: 420 };
}

export function supportsWebGL(): boolean {
	try {
		if (typeof document === 'undefined') return false;
		const canvas = document.createElement('canvas');
		return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
	} catch {
		return false;
	}
}
