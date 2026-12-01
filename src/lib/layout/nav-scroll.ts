/** Quanto rolar uma barra horizontal para um item ficar centralizado nela. */
export function centeredScrollLeft(itemLeft: number, itemWidth: number, barWidth: number): number {
	return Math.max(0, itemLeft + itemWidth / 2 - barWidth / 2);
}
