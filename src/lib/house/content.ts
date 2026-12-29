// Paradas do tour: o conteúdo do site repartido em painéis, na ordem em que se anda pela casa.

import { council } from '../content/council';
import { isTodo, SECTIONS, site, type SectionId } from '../content/site';
import { COUNCIL_PALETTE, COUNCIL_SPRITES } from '../scene/shapes/council';
import { EYE_CELLS, EYE_SIZE } from '../scene/shapes/index';
import type { Block, Icon } from './layout';
import { room, slot, SLOTS, type PanelSlot, type RoomId } from './plan';

export type Stop = {
	id: string;
	room: RoomId | 'fora';
	label: string;
	title: string;
	slot: PanelSlot | null;
	blocks: Block[];
};
export type SiteContent = typeof site;
export type CouncilContent = typeof council;
export type ContactLinks = {
	email: string | null;
	linkedin: string | null;
	github: string | null;
};

export const MEMBERS_PER_PANEL = 3;
export const STEPS_PER_PANEL = 2;

/** Endereço como se escreve na parede: sem 'https://', 'www.' nem a barra final. */
export function shortUrl(url: string): string {
	return url
		.replace(/^https:\/\//, '')
		.replace(/^www\./, '')
		.replace(/\/$/, '');
}

/** Os contatos informados; os pendentes viram null. */
export function contactLinks(s: SiteContent): ContactLinks {
	const filled = (value: string) => (isTodo(value) ? null : value);
	return {
		email: filled(s.contact.email),
		linkedin: filled(s.contact.linkedin),
		github: filled(s.contact.github)
	};
}

const filled = (values: string[]) => values.filter((v) => !isTodo(v));

const sectionLabel = (id: SectionId) => SECTIONS.find((s) => s.id === id)!.label;

function stopAt(id: string, roomId: RoomId, slotId: string, title: string, blocks: Block[]): Stop {
	return {
		id,
		room: roomId,
		label: room(roomId).label,
		title,
		slot: slot(slotId),
		blocks
	};
}

const titled = (id: string, roomId: RoomId, slotId: string, title: string, blocks: Block[]): Stop =>
	stopAt(id, roomId, slotId, title, [{ kind: 'title', text: title }, ...blocks]);

const slotCount = (prefix: string) => SLOTS.filter((s) => s.id.startsWith(prefix)).length;

/** Reparte a lista em painéis de até `size` itens. */
const panelsOf = <Item>(items: Item[], size: number): Item[][] =>
	Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
		items.slice(i * size, (i + 1) * size)
	);

/**
 * O olho do site como desenho em grade, para aplicar na parede do Conselho. `EYE_CELLS` traz
 * primeiro o fundo e depois a íris: na mesma célula, vale a que vem por último.
 */
export function eyeArt(): Icon {
	const grid = Array.from({ length: EYE_SIZE.height }, () => Array<string>(EYE_SIZE.width).fill('.'));
	const palette: Record<string, string> = {};
	const letters = new Map<string, string>();
	const [halfW, halfH] = [(EYE_SIZE.width - 1) / 2, (EYE_SIZE.height - 1) / 2];
	for (const cell of EYE_CELLS) {
		let letter = letters.get(cell.color);
		if (!letter) {
			letter = String.fromCharCode(97 + letters.size);
			letters.set(cell.color, letter);
			palette[letter] = cell.color;
		}
		grid[halfH - cell.y][cell.x + halfW] = letter;
	}
	return { rows: grid.map((row) => row.join('')), palette };
}

/** Cada empresa é uma peça datada da galeria: período, nome, cargo, a stack como materiais e os destaques. */
function jobStops(s: SiteContent): Stop[] {
	const frames = slotCount('galeria-');
	if (s.jobs.length > frames) {
		throw new Error(`A galeria tem ${frames} quadros e há ${s.jobs.length} empresas`);
	}
	return s.jobs.map((job, i) =>
		stopAt(`empresa-${i}`, 'galeria', `galeria-${i + 1}`, job.company, [
			{
				kind: 'work',
				title: job.company,
				date: job.period,
				role: isTodo(job.role) ? null : job.role,
				materials: filled(job.stack),
				texts: filled(job.highlights)
			}
		])
	);
}

/** Painéis de `prefix` para repartir `count` itens de `size` em `size`; falha se as paredes não bastam. */
function wallsFor(prefix: string, what: string, count: number, size: number): number {
	const walls = slotCount(prefix);
	const panels = Math.ceil(count / size);
	if (panels > walls) {
		throw new Error(
			`O escritório tem ${walls} paredes para ${what} e são necessários ${panels} painéis`
		);
	}
	return panels;
}

function memberStops(c: CouncilContent): Stop[] {
	wallsFor('escritorio-membros-', 'membros', c.members.length, MEMBERS_PER_PANEL);
	return panelsOf([...c.members], MEMBERS_PER_PANEL).map((members, i) => {
		// uma pessoa por vez: a marca dela, o nome, o que olha, e o que pode fazer e com qual modelo
		const blocks = members.map((m): Block => {
			const power = 'powerNote' in m ? `${m.power} (${m.powerNote})` : m.power;
			return {
				kind: 'card',
				title: m.name,
				icon: { rows: COUNCIL_SPRITES[m.id], palette: COUNCIL_PALETTE },
				text: m.looksAt,
				notes: [power, m.model]
			};
		});
		const k = i + 1;
		return stopAt(
			`membros-${k}`,
			'escritorio',
			`escritorio-membros-${k}`,
			'Membros do conselho',
			blocks
		);
	});
}

/** Os passos de uma rodada, numerados ao longo das paredes; o último painel fecha com os vereditos possíveis. */
function stepStops(c: CouncilContent): Stop[] {
	const panels = wallsFor('escritorio-passos-', 'passos', c.steps.length, STEPS_PER_PANEL);
	return panelsOf([...c.steps], STEPS_PER_PANEL).map((steps, i) => {
		const blocks: Block[] = [{ kind: 'steps', start: i * STEPS_PER_PANEL + 1, items: steps }];
		if (i === panels - 1) {
			blocks.push(...c.verdicts.map((v): Block => ({ kind: 'group', title: v.label, items: [v.note] })));
		}
		const k = i + 1;
		return stopAt(`passos-${k}`, 'escritorio', `escritorio-passos-${k}`, 'Como funciona', blocks);
	});
}

function contactBlocks(s: SiteContent): Block[] {
	const { email, linkedin, github } = contactLinks(s);
	const entries = [
		['E-mail', email],
		['LinkedIn', linkedin && shortUrl(linkedin)],
		['GitHub', github && shortUrl(github)]
	] as const;
	return entries.flatMap(([name, value]): Block[] =>
		value
			? [
					{ kind: 'note', text: name },
					{ kind: 'text', text: value }
				]
			: []
	);
}

export function buildStops(s: SiteContent, c: CouncilContent): Stop[] {
	return [
		{
			id: 'fachada',
			room: 'fora',
			label: 'Fachada',
			title: 'Fachada',
			slot: null,
			blocks: []
		},
		// a parede de abertura da exposição: o nome é o título
		stopAt('entrada', 'entrada', 'entrada-nome', s.name, [
			{ kind: 'title', text: s.name, big: true },
			{ kind: 'heading', text: s.role },
			{ kind: 'text', text: s.tagline }
		]),
		titled(
			'sobre',
			'sala',
			'sala-sobre',
			sectionLabel('sobre'),
			filled(s.about).map((text): Block => ({ kind: 'text', text }))
		),
		stopAt('fatos', 'sala', 'sala-fatos', 'Em números', [{ kind: 'stats', items: s.facts }]),
		// o currículo: cada grupo de skills com os seus itens, quantos houver
		titled(
			'skills',
			'cozinha',
			'cozinha-curriculo',
			sectionLabel('skills'),
			s.skills.map((g): Block => ({ kind: 'group', title: g.name, items: filled(g.items) }))
		),
		...jobStops(s),
		// a sala do Conselho: o que é (com o olho ao lado), quem são, como funciona e o que sai dele
		titled('conselho', 'escritorio', 'escritorio-conselho', c.title, [
			{ kind: 'lead', text: c.lead, art: eyeArt() },
			{ kind: 'text', text: c.summary }
		]),
		...memberStops(c),
		...stepStops(c),
		stopAt('veredito', 'escritorio', 'escritorio-veredito', c.steps[c.steps.length - 1].title, [
			{ kind: 'quote', text: c.rule },
			{ kind: 'text', text: c.shadow },
			{ kind: 'text', text: c.result }
		]),
		titled('contato', 'varanda', 'varanda-contato', sectionLabel('contato'), contactBlocks(s))
	];
}

export const STOPS: Stop[] = buildStops(site, council);

/** Todos os textos de dentro de um valor (um bloco, uma lista de blocos…), um por linha. */
export function textsOf(value: unknown): string {
	if (typeof value === 'string') return value;
	if (typeof value === 'number') return String(value);
	if (value && typeof value === 'object') return Object.values(value).map(textsOf).join('\n');
	return '';
}

/** O que escreve um bloco: tudo menos o tipo dele e os desenhos. */
export function written(block: Block): string {
	return textsOf({ ...block, kind: null, icon: null, art: null });
}

/** O que a diagramação acrescenta ao conteúdo: os números dos passos e o separador de itens. */
const ADDED = '0123456789 ·';

/**
 * As letras que aparecem nas paredes, sem repetir, em minúscula e em maiúscula (títulos e rótulos
 * vão em versais): é o que se pede às fontes antes de pintar.
 */
export function wallLetters(stops: Stop[]): string {
	const text = stops.flatMap((stop) => stop.blocks.map(written)).join('') + ADDED;
	const letters = new Set([...text, ...text.toLocaleUpperCase('pt-BR')]);
	letters.delete('\n');
	return [...letters].sort().join('');
}
