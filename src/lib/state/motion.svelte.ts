const STORAGE_KEY = 'motion';

/** Decide se as animações começam ligadas: a escolha salva vence a preferência do sistema. */
export function resolveMotion(stored: string | null, prefersReduced: boolean): boolean {
	if (stored === 'on') return true;
	if (stored === 'off') return false;
	return !prefersReduced;
}

let enabled = $state(true);

/** Animações ligadas ou pausadas. Somente leitura; mude com toggleMotion(). */
export const motion = {
	get enabled() {
		return enabled;
	}
};

/** Lê a escolha salva e a preferência do sistema. Chamar no cliente. */
export function initMotion(): void {
	let stored: string | null = null;
	let prefersReduced = false;
	try {
		stored = localStorage.getItem(STORAGE_KEY);
	} catch {
		// armazenamento indisponível (modo privado, bloqueado): segue sem a escolha salva
	}
	try {
		prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	} catch {
		// sem matchMedia: assume que animações são bem-vindas
	}
	enabled = resolveMotion(stored, prefersReduced);
}

export function toggleMotion(): void {
	enabled = !enabled;
	try {
		localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
	} catch {
		// não foi possível lembrar a escolha; ela vale só para esta visita
	}
}
