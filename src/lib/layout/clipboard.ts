type ClipboardLike = { writeText(text: string): Promise<void> };

/** Copia um texto. Devolve se deu certo; nunca lança (a área de transferência pode não existir ou ser negada). */
export async function copyText(text: string, clipboard: ClipboardLike | undefined): Promise<boolean> {
	if (!clipboard) return false;
	try {
		await clipboard.writeText(text);
		return true;
	} catch {
		return false;
	}
}
