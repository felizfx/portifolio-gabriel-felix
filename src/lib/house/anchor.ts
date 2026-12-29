// O lugar da pessoa no percurso, para ela não sair dele quando a altura das seções muda.

/** Topo e altura de cada seção da página, em px, na ordem. */
export type SectionLayout = { tops: number[]; heights: number[] };
/** Seção em que a rolagem está e a fração dela que já passou. */
export type Place = { index: number; t: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** O lugar em que a rolagem `y` cai. */
export function placeAt(y: number, { tops, heights }: SectionLayout): Place {
	const index = Math.max(
		0,
		tops.findLastIndex((top) => y >= top)
	);
	const height = heights[index] ?? 0;
	return { index, t: height > 0 ? clamp((y - tops[index]) / height, 0, 1) : 0 };
}

/** A rolagem que põe a pessoa em `place`. */
export function scrollFor(place: Place, { tops, heights }: SectionLayout): number {
	if (!tops.length) return 0;
	const index = clamp(place.index, 0, tops.length - 1);
	return tops[index] + heights[index] * clamp(place.t, 0, 1);
}
