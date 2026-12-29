import { describe, expect, test } from 'vitest';
import { council } from '../content/council';
import { SECTIONS, site } from '../content/site';
import { COUNCIL_PALETTE, COUNCIL_SPRITES } from '../scene/shapes/council';
import { EYE_CELLS, EYE_SIZE } from '../scene/shapes/index';
import {
	buildStops,
	contactLinks,
	eyeArt,
	shortUrl,
	STOPS,
	wallLetters,
	written,
	type SiteContent
} from './content';
import { approxMeasure, layoutPanel, type Block } from './layout';
import { room, slot } from './plan';
import { FACES, THEMES } from './themes';

const onWalls = STOPS.flatMap((s) => s.blocks.map(written)).join('\n');

const stop = (id: string) => STOPS.find((s) => s.id === id)!;

const blocksOf = <K extends Block['kind']>(id: string, kind: K) =>
	stop(id).blocks.filter((b): b is Extract<Block, { kind: K }> => b.kind === kind);

const layoutOf = (id: string) => {
	const s = stop(id);
	return layoutPanel(s.blocks, s.slot!, approxMeasure, THEMES[s.slot!.surface]);
};

describe('paradas do tour', () => {
	test('as paradas seguem a ordem da casa', () => {
		expect(STOPS.map((s) => s.id)).toEqual([
			'fachada',
			'entrada',
			'sobre',
			'fatos',
			'skills',
			'empresa-0',
			'empresa-1',
			'conselho',
			'membros-1',
			'membros-2',
			'passos-1',
			'passos-2',
			'passos-3',
			'veredito',
			'contato'
		]);
	});

	test('toda parada, menos a fachada, tem uma vaga do seu próprio cômodo, e nenhuma vaga se repete', () => {
		const [facade, ...inside] = STOPS;
		expect(facade).toMatchObject({
			room: 'fora',
			label: 'Fachada',
			slot: null,
			blocks: []
		});
		for (const s of inside) {
			expect(s.room, s.id).not.toBe('fora');
			if (s.room === 'fora') continue;
			expect(s.slot?.room, s.id).toBe(s.room);
			expect(s.slot, s.id).toBe(slot(s.slot!.id));
			expect(s.label, s.id).toBe(room(s.room).label);
		}
		const ids = inside.map((s) => s.slot!.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	test('os títulos das seções vêm de SECTIONS', () => {
		for (const id of ['sobre', 'skills', 'contato'] as const) {
			expect(stop(id).title).toBe(SECTIONS.find((s) => s.id === id)!.label);
		}
	});

	test('nenhum texto pendente (TODO) aparece em nenhum bloco', () => {
		expect(JSON.stringify(STOPS)).not.toContain('TODO');
	});

	test('a entrada abre a exposição: o nome como título grande, o cargo e a frase de apresentação', () => {
		expect(stop('entrada').blocks).toEqual([
			{ kind: 'title', text: site.name, big: true },
			{ kind: 'heading', text: site.role },
			{ kind: 'text', text: site.tagline }
		]);
	});

	test('cada empresa é uma peça datada: período, nome, cargo, a stack como materiais e os destaques', () => {
		expect(stop('empresa-0').blocks).toEqual([
			{
				kind: 'work',
				title: 'Benup',
				date: '2025 — hoje',
				role: 'Engenheiro de Software',
				materials: site.jobs[0].stack,
				texts: site.jobs[0].highlights
			}
		]);
	});

	test('o cargo pendente do PicPay fica de fora, mas o período aparece', () => {
		const [picpay] = blocksOf('empresa-1', 'work');
		expect(picpay).toMatchObject({ title: 'PicPay', date: '2022 — 2025', role: null, texts: [] });
		expect(picpay.materials).toEqual(site.jobs[1].stack);
	});

	test('valor pendente em qualquer lista de textos também fica de fora', () => {
		const pending = {
			...site,
			about: [...site.about, 'TODO: parágrafo'],
			jobs: [
				{
					...site.jobs[0],
					stack: ['AWS', 'TODO: stack'],
					highlights: ['TODO: destaque']
				}
			],
			skills: [{ name: 'Linguagens', items: ['SQL', 'TODO: skill'] }]
		} as SiteContent; // o tipo literal de `site` não aceita listas trocadas
		expect(JSON.stringify(buildStops(pending, council))).not.toContain('TODO');
	});

	test('todo o conteúdo essencial está em alguma parede', () => {
		const essential = [
			site.name,
			site.role,
			site.tagline,
			...site.about,
			...site.facts.flatMap((f) => [f.value, f.label]),
			...site.skills.flatMap((g) => [g.name, ...g.items]),
			...site.jobs.flatMap((j) => [j.company, j.period, ...j.stack, ...j.highlights]),
			council.title,
			council.lead,
			council.summary,
			council.shadow,
			council.rule,
			council.result,
			...council.steps.flatMap((s) => [s.title, s.text]),
			...council.verdicts.flatMap((v) => [v.label, v.note]),
			...council.members.flatMap((m) => [m.name, m.looksAt, m.power, m.model]),
			site.contact.email
		];
		for (const text of essential) expect(onWalls, text).toContain(text);
	});

	test('council.hint e council.eyebrow não aparecem', () => {
		expect(onWalls).not.toContain(council.hint);
		expect(onWalls).not.toContain(council.eyebrow);
	});

	test('skills: um grupo por grupo do site, com os itens dele, quantos forem', () => {
		expect(stop('skills').blocks).toEqual([
			{ kind: 'title', text: 'Skills' },
			...site.skills.map((g) => ({ kind: 'group', title: g.name, items: g.items }))
		]);
		// outro currículo: nove grupos de tamanhos variados entram todos, na ordem
		const skills = Array.from({ length: 9 }, (_, i) => ({
			name: `Grupo ${i}`,
			items: Array.from({ length: (i % 4) + 1 }, (_, k) => `item ${i}.${k}`)
		}));
		const other = buildStops({ ...site, skills } as SiteContent, council).find((s) => s.id === 'skills')!;
		expect(other.blocks.slice(1)).toEqual(
			skills.map((g) => ({ kind: 'group', title: g.name, items: g.items }))
		);
	});

	test('a sala do Conselho abre com o título, a chamada ao lado do olho e o resumo', () => {
		const [title, lead, summary] = stop('conselho').blocks;
		expect(title).toEqual({ kind: 'title', text: council.title });
		expect(lead).toEqual({ kind: 'lead', text: council.lead, art: eyeArt() });
		expect(summary).toEqual({ kind: 'text', text: council.summary });
		expect(stop('conselho').blocks).toHaveLength(3);
	});

	test('cada membro traz a sua marca, o nome, o que olha, e o que pode fazer e com qual modelo', () => {
		const cards = blocksOf('membros-1', 'card');
		expect(stop('membros-1').blocks).toEqual(cards);
		expect(cards[0]).toEqual({
			kind: 'card',
			title: 'Cético',
			icon: { rows: COUNCIL_SPRITES.cetico, palette: COUNCIL_PALETTE },
			text: council.members[0].looksAt,
			notes: ['Bloqueia', 'Claude Opus']
		});
		// o detalhe do poder vai junto dele
		expect(cards[1].notes).toEqual([
			'Pede revisão humana (só bloqueia cliente fixo no código)',
			'Claude Opus'
		]);
		const all = ['membros-1', 'membros-2'].flatMap((id) => blocksOf(id, 'card'));
		expect(all.map((card) => card.title)).toEqual(council.members.map((m) => m.name));
		expect(blocksOf('membros-1', 'card')).toHaveLength(3);
	});

	test('os passos vêm numerados em sequência pelos painéis, com o texto de cada um; o último fecha com os vereditos', () => {
		const panels = ['passos-1', 'passos-2', 'passos-3'].map((id) => blocksOf(id, 'steps')[0]);
		expect(panels.map((p) => p.start)).toEqual([1, 3, 5]);
		expect(panels.flatMap((p) => p.items)).toEqual(
			council.steps.map((s) => ({ title: s.title, text: s.text }))
		);
		expect(blocksOf('passos-1', 'group')).toEqual([]);
		expect(blocksOf('passos-3', 'group')).toEqual(
			council.verdicts.map((v) => ({ kind: 'group', title: v.label, items: [v.note] }))
		);
	});

	test('o veredito fecha a sala: a regra em destaque, o modo sombra e o resultado', () => {
		expect(stop('veredito').blocks).toEqual([
			{ kind: 'quote', text: council.rule },
			{ kind: 'text', text: council.shadow },
			{ kind: 'text', text: council.result }
		]);
		// o nome da parada vem do próprio conteúdo: é o do último passo
		expect(stop('veredito').title).toBe(council.steps[council.steps.length - 1].title);
	});

	test('todo painel cabe na sua vaga sem ficar apertado', () => {
		for (const s of STOPS) {
			if (!s.slot) continue;
			const layout = layoutOf(s.id);
			expect(layout.cramped, s.id).toBe(false);
			expect(layout.height, s.id).toBeLessThanOrEqual(s.slot.height + 1e-9);
		}
	});

	test('todo o texto de cada parada chega ao painel, sem cortar palavra', () => {
		for (const s of STOPS) {
			if (!s.slot) continue;
			const painted = layoutOf(s.id)
				.runs.map((run) => run.text.toLocaleLowerCase('pt-BR'))
				.join(' ');
			const words = s.blocks
				.map(written)
				.join(' ')
				.toLocaleLowerCase('pt-BR')
				.split(/\s+/)
				.filter(Boolean);
			expect(words.length, s.id).toBeGreaterThan(0);
			for (const word of words) expect(painted, `${s.id}: ${word}`).toContain(word);
		}
	});

	test('toda linha de toda parede é escrita com uma face que foi pedida às fontes', () => {
		const known = new Set(FACES.map((face) => `${face.font} ${face.weight} ${face.italic}`));
		for (const s of STOPS) {
			if (!s.slot) continue;
			for (const run of layoutOf(s.id).runs) {
				expect(known.has(`${run.font} ${run.weight} ${run.italic}`), `${s.id}: ${run.text}`).toBe(true);
			}
		}
	});

	test('empresas demais para os quadros da galeria falham com mensagem clara', () => {
		const many = { ...site, jobs: [...site.jobs, ...site.jobs] };
		expect(() => buildStops(many, council)).toThrow('A galeria tem 3 quadros e há 4 empresas');
	});

	test('membros ou passos demais para as paredes do escritório falham com mensagem clara', () => {
		const crowded = { ...council, members: [...council.members, ...council.members] };
		expect(() => buildStops(site, crowded)).toThrow(
			'O escritório tem 2 paredes para membros e são necessários 4 painéis'
		);
		const long = { ...council, steps: [...council.steps, ...council.steps] };
		expect(() => buildStops(site, long)).toThrow(
			'O escritório tem 3 paredes para passos e são necessários 5 painéis'
		);
	});
});

describe('eyeArt', () => {
	const art = eyeArt();

	test('é o olho do site em grade: uma linha por fileira de células, todas da mesma largura', () => {
		expect(art.rows).toHaveLength(EYE_SIZE.height);
		for (const row of art.rows) expect(row).toHaveLength(EYE_SIZE.width);
		expect(new Set(Object.values(art.palette))).toEqual(new Set(EYE_CELLS.map((c) => c.color)));
	});

	test('cada célula tem a cor do desenho; onde a íris cobre o fundo, vale a íris', () => {
		const colorAt = (x: number, y: number) => {
			const row = (EYE_SIZE.height - 1) / 2 - y;
			const column = x + (EYE_SIZE.width - 1) / 2;
			return art.palette[art.rows[row][column]];
		};
		// a pupila fica no centro, por cima da esclera
		const pupil = EYE_CELLS.find((c) => c.part === 'pupil' && c.x === 0 && c.y === 0)!;
		expect(colorAt(0, 0)).toBe(pupil.color);
		const last = new Map(EYE_CELLS.map((c) => [`${c.x},${c.y}`, c.color]));
		for (const [key, color] of last) {
			const [x, y] = key.split(',').map(Number);
			expect(colorAt(x, y), key).toBe(color);
		}
		// os cantos do retângulo ficam vazios: o olho é arredondado
		expect(art.palette[art.rows[0][0]]).toBeUndefined();
	});
});

describe('wallLetters', () => {
	const letters = wallLetters(STOPS);

	test('junta as letras do conteúdo, em minúscula e em maiúscula, sem repetir', () => {
		for (const char of 'gabrielGABRIEL@çÇãÃ—·') expect(letters).toContain(char);
		expect(new Set(letters).size).toBe(letters.length);
		expect(letters).not.toContain('\n');
	});

	test('os símbolos dos desenhos não contam: não são escritos', () => {
		expect(COUNCIL_SPRITES.cetico.join('')).toContain('#');
		expect(letters).not.toContain('#');
	});

	test('tudo o que a diagramação escreve, com números dos passos e separadores, está entre elas', () => {
		for (const s of STOPS) {
			if (!s.slot) continue;
			for (const run of layoutOf(s.id).runs) {
				for (const char of run.text) expect(letters, `${s.id}: «${char}»`).toContain(char);
			}
		}
	});
});

describe('contatos', () => {
	test('shortUrl encurta o endereço', () => {
		expect(shortUrl('https://www.linkedin.com/in/gabriel-felix-9b8397264/')).toBe(
			'linkedin.com/in/gabriel-felix-9b8397264'
		);
	});

	test('contactLinks devolve null para contato pendente', () => {
		const pending = {
			...site,
			contact: { ...site.contact, github: 'TODO: github' }
		};
		expect(contactLinks(pending)).toEqual({
			email: site.contact.email,
			linkedin: site.contact.linkedin,
			github: null
		});
	});

	test('contato pendente não vai para a parede da varanda', () => {
		const pending = {
			...site,
			contact: { ...site.contact, github: 'TODO: github' }
		};
		const porch = buildStops(pending, council).find((s) => s.id === 'contato')!;
		expect(porch.blocks).toEqual([
			{ kind: 'title', text: 'Contato' },
			{ kind: 'note', text: 'E-mail' },
			{ kind: 'text', text: site.contact.email },
			{ kind: 'note', text: 'LinkedIn' },
			{ kind: 'text', text: shortUrl(site.contact.linkedin) }
		]);
	});
});
