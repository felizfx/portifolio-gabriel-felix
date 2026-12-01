const MOBILE_MAX_WIDTH = 768;

/** Teto de densidade de pixels do canvas. */
export function maxPixelRatio(viewportWidth: number): number {
	return viewportWidth < MOBILE_MAX_WIDTH ? 1.5 : 2;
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
