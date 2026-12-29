import { describe, expect, test } from 'vitest';
import {
	MIN_SCALE,
	approxMeasure,
	layoutPanel,
	runWidth,
	type Block,
	type Icon,
	type Mark,
	type PanelLayout,
	type Run
} from './layout';
import { THEMES, type Theme } from './themes';

const { vinyl, opening, columns, framed } = THEMES;

const fit = (blocks: Block[], theme: Theme = vinyl, width = 2.2, height = 2.3) =>
	layoutPanel(blocks, { width, height }, approxMeasure, theme);
const widthOf = (r: Run) => runWidth(approxMeasure, r);
const lineOf = (r: Run) => r.line * r.size;
const bottom = (r: Run) => r.y + lineOf(r);
const marksOf = (l: PanelLayout, kind: Mark['kind']) => l.marks.filter((m) => m.kind === kind);
const textOf = (l: PanelLayout) => l.runs.map((r) => r.text);
/** Toda linha começa na margem ou depois dela e termina antes do fim da coluna de texto do tema. */
const inside = (l: PanelLayout, theme: Theme) => {
	const end = theme.inset + Math.min(l.width - 2 * theme.inset, theme.measure);
	return l.runs.every((r) => r.x >= theme.inset - 1e-9 && r.x + widthOf(r) <= end + 1e-9);
};
const icon: Icon = { rows: ['x'], palette: { x: '#000' } };
const letter = (theme: Theme, key: keyof Theme['letters']) => theme.letters[key];

describe('layoutPanel', () => {
	test('um parágrafo quebra por palavra, alinhado à esquerda, e nenhuma linha sai da coluna', () => {
		const text = 'uma casa com texto na parede '.repeat(11).trim().slice(0, 300).trim();
		const l = fit([{ kind: 'text', text }]);
		expect(l.runs.length).toBeGreaterThan(1);
		expect(inside(l, vinyl)).toBe(true);
		expect(textOf(l).join(' ')).toBe(text);
		expect(l.width).toBe(2.2);
		for (const r of l.runs) expect(r.x).toBeCloseTo(vinyl.inset);
		const { size, line } = letter(vinyl, 'text');
		expect(l.height).toBeCloseTo(l.runs.length * line * size + 2 * vinyl.inset);
		expect(l.runs[0]).toMatchObject({ font: 'book', italic: false, ink: 'text', tracking: 0 });
	});

	test('uma palavra maior que a linha é quebrada em pedaços que cabem', () => {
		const address = 'linkedin.com/in/gabriel-felix-9b8397264-e-mais-um-pedaco-bem-comprido-que-nao-acaba';
		const l = fit([{ kind: 'text', text: address }]);
		expect(l.runs.length).toBeGreaterThan(1);
		expect(inside(l, vinyl)).toBe(true);
		expect(textOf(l).join('')).toBe(address);
	});

	test('a coluna de texto é estreita: não passa da medida do tema, mesmo com parede sobrando', () => {
		const blocks: Block[] = [{ kind: 'text', text: 'palavra '.repeat(40).trim() }];
		const narrow = fit(blocks, opening);
		expect(opening.measure).toBeLessThan(2.2 - 2 * opening.inset);
		expect(inside(narrow, opening)).toBe(true);
		const widestLine = Math.max(...narrow.runs.map((r) => r.x + widthOf(r)));
		expect(widestLine).toBeLessThanOrEqual(opening.inset + opening.measure + 1e-9);
		// a mesma coisa num tema de coluna larga usa mais largura e menos linhas
		expect(fit(blocks, vinyl).runs.length).toBeLessThan(narrow.runs.length);
	});

	test('o painel é feito do material do tema', () => {
		expect(fit([{ kind: 'text', text: 'Casa.' }]).material).toBe('wall');
		expect(fit([{ kind: 'text', text: 'Casa.' }], framed).material).toBe('print');
	});

	test('na parede, só os títulos saem em relevo; o resto do texto fica chapado', () => {
		const blocks: Block[] = [
			{ kind: 'title', text: 'Gabriel Felix', big: true },
			{ kind: 'title', text: 'Sobre' },
			{ kind: 'heading', text: 'Engenheiro de Software' },
			{ kind: 'lead', text: 'Abertura.' },
			{ kind: 'text', text: 'Texto corrido.' },
			{ kind: 'note', text: 'E-mail' },
			{ kind: 'quote', text: 'Citação.' },
			{ kind: 'stats', items: [{ value: '19', label: 'anos' }] },
			{ kind: 'steps', start: 1, items: [{ title: 'Coleta', text: 'Um script.' }] },
			{ kind: 'group', title: 'Dados', items: ['Redis'] },
			{ kind: 'card', title: 'Cético', icon, text: 'Bugs.', notes: ['Bloqueia'] }
		];
		const l = fit(blocks, opening, 2.2, 6);
		expect(l.relief).toBe(opening.relief);
		expect(l.relief).toBeGreaterThan(0);
		expect(l.runs.filter((r) => r.raised).map((r) => r.text)).toEqual(['GABRIEL', 'FELIX', 'SOBRE']);
		// o nome de abertura vai na mesma tinta dos outros títulos, não na de destaque
		for (const r of l.runs.filter((r) => r.raised)) expect(r.ink).toBe('text');
		// num quadro emoldurado o título é impresso na folha: não salta
		const print = fit(
			[
				{ kind: 'title', text: 'Sobre' },
				{ kind: 'work', title: 'Benup', date: '2025', role: null, materials: [], texts: [] }
			],
			framed
		);
		expect(print.relief).toBe(0);
		expect(print.runs.some((r) => r.raised)).toBe(false);
	});

	test('o título vai em versais numa linha só, encolhendo se preciso, com um fio curto embaixo', () => {
		const short = fit([{ kind: 'title', text: 'Sobre' }]);
		const [title] = short.runs;
		expect(short.runs).toHaveLength(1);
		expect(title).toMatchObject({
			text: 'SOBRE',
			font: 'slab',
			size: letter(vinyl, 'title').size,
			x: vinyl.inset,
			y: vinyl.inset
		});
		const [rule] = marksOf(short, 'rule');
		expect(rule.x).toBeCloseTo(vinyl.inset);
		expect(rule.y).toBeGreaterThan(bottom(title));
		expect(rule.w).toBeLessThan(0.6);
		expect(short.height).toBeCloseTo(rule.y + rule.h + vinyl.inset);

		const long = fit([{ kind: 'title', text: 'Arquitetura expositiva de uma casa' }]);
		expect(long.runs).toHaveLength(1);
		expect(long.runs[0].size).toBeLessThan(letter(vinyl, 'title').size);
		expect(inside(long, vinyl)).toBe(true);
		expect(long.scale).toBe(1);
	});

	test('o nome que abre a exposição vai uma palavra por linha, todas do mesmo tamanho', () => {
		const l = fit([{ kind: 'title', text: 'Gabriel Felix', big: true }], opening);
		const [first, second] = l.runs;
		expect(textOf(l)).toEqual(['GABRIEL', 'FELIX']);
		expect(first).toMatchObject({ font: 'caps', ink: 'text', x: opening.inset });
		expect(first.tracking).toBeGreaterThan(0.1);
		expect(second.size).toBe(first.size);
		expect(second.y).toBeCloseTo(bottom(first));
		expect(inside(l, opening)).toBe(true);
		// uma palavra comprida faz todas encolherem juntas
		const longer = fit([{ kind: 'title', text: 'Gabriel Extraordinariamente', big: true }], opening);
		expect(longer.runs).toHaveLength(2);
		expect(longer.runs[0].size).toBeLessThan(first.size);
		expect(longer.runs[1].size).toBe(longer.runs[0].size);
		expect(inside(longer, opening)).toBe(true);
	});

	test('versais: o texto sai em maiúsculas e a largura conta o espaço entre as letras', () => {
		const l = fit([{ kind: 'heading', text: 'Engenheiro de Software' }]);
		const [role] = l.runs;
		expect(role.text).toBe('ENGENHEIRO DE SOFTWARE');
		expect(role.tracking).toBe(letter(vinyl, 'heading').tracking);
		const bare = approxMeasure(role.text, role.size, role.font, role.weight, role.italic);
		expect(widthOf(role)).toBeCloseTo(bare + role.tracking * role.size * (role.text.length - 1));
		// com espaço bastante para estourar a coluna, a quebra leva o espaço em conta
		const many = fit([{ kind: 'heading', text: 'versal '.repeat(12).trim() }]);
		expect(many.runs.length).toBeGreaterThan(1);
		expect(inside(many, vinyl)).toBe(true);
	});

	test('conteúdo que cabe mantém scale 1; os espaços seguem o tema', () => {
		const l = fit([
			{ kind: 'title', text: 'Contato' },
			{ kind: 'note', text: 'E-mail' },
			{ kind: 'text', text: 'casa@exemplo.com' },
			{ kind: 'note', text: 'GitHub' },
			{ kind: 'text', text: 'github.com/casa' },
			{ kind: 'text', text: 'Outro parágrafo.' }
		]);
		expect(l.scale).toBe(1);
		expect(l.cramped).toBe(false);
		const [, label, value, label2, value2, more] = l.runs;
		const [rule] = marksOf(l, 'rule');
		const { gaps } = vinyl;
		expect(label.y).toBeCloseTo(rule.y + rule.h + gaps.title);
		expect(label).toMatchObject({ text: 'E-MAIL', font: 'caps', ink: 'accent' });
		// rótulo e valor ficam juntos; entre um par e o seguinte, o espaço normal
		expect(value.y).toBeCloseTo(bottom(label) + gaps.label);
		expect(label2.y).toBeCloseTo(bottom(value) + gaps.block);
		expect(value2.y).toBeCloseTo(bottom(label2) + gaps.label);
		expect(more.y).toBeCloseTo(bottom(value2) + gaps.tight);
	});

	test('conteúdo alto demais encolhe até caber e avisa quando passa do limite de leitura', () => {
		const l = fit([{ kind: 'text', text: 'palavra '.repeat(200) }], vinyl, 2.2, 1.5);
		expect(l.height).toBeLessThanOrEqual(1.5 + 1e-9);
		expect(l.scale).toBeLessThan(MIN_SCALE);
		expect(l.cramped).toBe(true);
	});

	test('quando nem o piso de scale basta, o painel cresce sem cortar o texto', () => {
		const text = 'palavra '.repeat(400).trim();
		const l = fit([{ kind: 'text', text }], vinyl, 2.2, 0.5);
		expect(l.scale).toBe(0.4);
		expect(l.cramped).toBe(true);
		expect(l.height).toBeGreaterThan(0.5);
		expect(textOf(l).join(' ')).toBe(text);
	});

	test('as linhas não se sobrepõem na vertical dentro de um mesmo bloco', () => {
		const l = fit([{ kind: 'text', text: 'palavra '.repeat(60) }]);
		for (let i = 1; i < l.runs.length; i++) {
			expect(l.runs[i].y).toBeGreaterThanOrEqual(bottom(l.runs[i - 1]) - 1e-9);
		}
	});

	test('abertura com arte: o texto numa coluna à esquerda e o desenho à direita, um no meio da altura do outro', () => {
		const art: Icon = { rows: ['abc', 'abc'], palette: { a: '#000' } };
		const text = 'Cinco IAs revisam cada pull request e um Verificador prova cada bloqueio no código.';
		const l = fit([{ kind: 'lead', text, art }]);
		const [drawing] = marksOf(l, 'art');
		expect(drawing.icon).toBe(art);
		// a proporção é a da grade: 3 células por 2
		expect(drawing.w / drawing.h).toBeCloseTo(3 / 2);
		expect(drawing.x + drawing.w).toBeCloseTo(2.2 - vinyl.inset);
		expect(l.runs.length).toBeGreaterThan(1);
		for (const r of l.runs) {
			expect(r).toMatchObject({ italic: true, size: letter(vinyl, 'lead').size });
			expect(r.x + widthOf(r)).toBeLessThan(drawing.x - 0.1);
		}
		const textMiddle = (l.runs[0].y + bottom(l.runs[l.runs.length - 1])) / 2;
		expect(textMiddle).toBeCloseTo(drawing.y + drawing.h / 2);
		expect(l.height).toBeCloseTo(Math.max(drawing.h, l.runs.length * lineOf(l.runs[0])) + 2 * vinyl.inset);
		// sem arte, é só o parágrafo, na largura toda
		const plain = fit([{ kind: 'lead', text }]);
		expect(plain.marks).toEqual([]);
		expect(plain.runs.length).toBeLessThan(l.runs.length);
	});

	test('stats: os números lado a lado, alinhados por baixo, cada um com a legenda em versais', () => {
		const items = [
			{ value: '19', label: 'anos' },
			{ value: '4', label: 'anos de mercado' },
			{ value: 'Full stack', label: 'do front ao back' }
		];
		const l = fit([{ kind: 'stats', items }], vinyl, 2.2, 1.1);
		const values = l.runs.filter((r) => r.font === 'slab');
		const labels = l.runs.filter((r) => r.font === 'caps');
		expect(values.map((r) => r.text)).toEqual(['19', '4', 'Full', 'stack']);
		const [years, market, full, stack] = values;
		// cada número escolhe o seu tamanho: o algarismo fica grande, a palavra comprida encolhe e quebra
		expect(years.size).toBe(letter(vinyl, 'figure').size);
		expect(market.size).toBe(years.size);
		expect(full.size).toBeLessThan(years.size);
		expect(stack.size).toBe(full.size);
		expect(bottom(years)).toBeCloseTo(bottom(stack));
		expect(bottom(market)).toBeCloseTo(bottom(stack));
		expect(full.y).toBeLessThan(stack.y);
		// o valor mais alto é o que encosta no topo do bloco: nenhum sobe além dele
		expect(Math.min(...values.map((r) => r.y))).toBeCloseTo(vinyl.inset);
		// três colunas iguais, da margem esquerda à direita
		const column = (2.2 - 2 * vinyl.inset - 2 * 0.12) / 3;
		expect(years.x).toBeCloseTo(vinyl.inset);
		expect(market.x).toBeCloseTo(vinyl.inset + column + 0.12);
		expect(full.x).toBeCloseTo(vinyl.inset + 2 * (column + 0.12));
		for (const r of [...values, ...labels]) {
			const at = Math.round((r.x - vinyl.inset) / (column + 0.12));
			expect(r.x + widthOf(r)).toBeLessThanOrEqual(vinyl.inset + at * (column + 0.12) + column + 1e-9);
		}
		// as legendas começam todas na mesma linha, logo abaixo dos números
		const firstLabels = [0, 1, 2].map((at) =>
			Math.min(...labels.filter((r) => Math.round((r.x - vinyl.inset) / (column + 0.12)) === at).map((r) => r.y))
		);
		for (const y of firstLabels) expect(y).toBeCloseTo(bottom(stack) + vinyl.gaps.label);
		expect(labels.map((r) => r.text).join(' ')).toBe('ANOS ANOS DE MERCADO DO FRONT AO BACK');
		expect(l.cramped).toBe(false);
	});

	test('group: grupos seguidos repartem-se em colunas, na ordem, o nome em versais e os itens numa linha corrida', () => {
		const blocks: Block[] = [
			{ kind: 'group', title: 'Linguagens', items: ['TypeScript', 'JavaScript', 'Java'] },
			{ kind: 'group', title: 'Backend', items: ['APIs REST', 'Microsserviços', 'Mensageria e filas', 'Node.js', 'Deno'] },
			{ kind: 'group', title: 'Cloud e entrega', items: ['AWS', 'Docker', 'CI/CD', 'Observabilidade'] },
			{ kind: 'group', title: 'Dados', items: ['MongoDB', 'SQL relacional', 'Modelagem de dados', 'Redis'] }
		];
		const l = fit(blocks, columns);
		const names = l.runs.filter((r) => r.font === 'caps');
		expect(names.map((r) => r.text)).toEqual(['LINGUAGENS', 'BACKEND', 'CLOUD E ENTREGA', 'DADOS']);
		for (const name of names) expect(name).toMatchObject({ ink: 'accent' });
		// duas colunas: a segunda começa depois do meio do painel
		const lefts = [...new Set(l.runs.map((r) => +r.x.toFixed(6)))];
		expect(lefts).toHaveLength(2);
		expect(lefts[0]).toBeCloseTo(columns.inset);
		expect(lefts[1]).toBeCloseTo(1.1 + 0.06);
		// a ordem desce a primeira coluna e continua na segunda
		const columnOf = (r: Run) => lefts.indexOf(+r.x.toFixed(6));
		expect(names.map(columnOf)).toEqual([...names.map(columnOf)].sort());
		expect(columnOf(names[0])).toBe(0);
		expect(columnOf(names[3])).toBe(1);
		// os itens vêm logo abaixo do nome, separados por «·», e a linha só quebra entre um item e outro
		const items = l.runs.filter((r) => r.font === 'book');
		expect(items.map((r) => r.text).join(' · ')).toBe(blocks.flatMap((b) => (b.kind === 'group' ? b.items : [])).join(' · '));
		for (const r of items) expect(r.text.startsWith('·') || r.text.endsWith('·')).toBe(false);
		const first = items.find((r) => r.text.startsWith('TypeScript'))!;
		expect(first.y).toBeCloseTo(bottom(names[0]) + columns.gaps.label);
		// nenhuma linha invade a coluna vizinha
		for (const r of l.runs.filter((r) => columnOf(r) === 0)) {
			expect(r.x + widthOf(r)).toBeLessThanOrEqual(lefts[1] - 0.12 + 1e-9);
		}
		expect(inside(l, columns)).toBe(true);
	});

	test('group: as colunas ficam parelhas, com qualquer número de grupos', () => {
		const group = (title: string, count: number): Block => ({
			kind: 'group',
			title,
			items: Array.from({ length: count }, (_, i) => `item ${i}`)
		});
		const heights = (l: PanelLayout) => {
			const lefts = [...new Set(l.runs.map((r) => +r.x.toFixed(6)))];
			return lefts.map((x) => Math.max(...l.runs.filter((r) => +r.x.toFixed(6) === x).map(bottom)));
		};
		// um grupo só: uma coluna da largura toda
		const one = fit([group('Um', 30)], columns);
		expect(new Set(one.runs.map((r) => r.x)).size).toBe(1);
		expect(Math.max(...one.runs.map((r) => r.x + widthOf(r)))).toBeGreaterThan(1.3);
		// sete grupos desiguais em duas colunas: a diferença de altura é menor que o maior grupo
		const seven = fit([2, 9, 3, 3, 8, 2, 4].map((count, i) => group(`Grupo ${i}`, count)), columns, 2.2, 4);
		const [a, b] = heights(seven);
		expect(heights(seven)).toHaveLength(2);
		const tallest = 2 * letter(columns, 'label').size * letter(columns, 'label').line + 3 * 0.14;
		expect(Math.abs(a - b)).toBeLessThan(tallest);
		// três grupos curtos num tema de três colunas ficam lado a lado
		const three = fit(['Aprovado', 'Escalar', 'Bloqueado'].map((t) => group(t, 1)));
		const names = three.runs.filter((r) => r.font === 'caps');
		expect(new Set(names.map((r) => r.x)).size).toBe(3);
		expect(new Set(names.map((r) => r.y)).size).toBe(1);
	});

	test('steps: o número grande à esquerda, na tinta de destaque, e o nome e o texto na coluna ao lado', () => {
		const items = [
			{ title: 'Coleta', text: 'Um script acha o pull request e baixa o código numa cópia isolada.' },
			{ title: 'Rodada cega', text: 'Os cinco membros revisam em paralelo, sem ver uns aos outros.' }
		];
		const l = fit([{ kind: 'steps', start: 3, items }]);
		const numbers = l.runs.filter((r) => r.font === 'slab');
		const names = l.runs.filter((r) => r.font === 'caps');
		const texts = l.runs.filter((r) => r.font === 'book');
		// a numeração continua de onde o painel anterior parou
		expect(numbers.map((r) => r.text)).toEqual(['3', '4']);
		expect(names.map((r) => r.text)).toEqual(['COLETA', 'RODADA CEGA']);
		expect(texts.map((r) => r.text).join(' ')).toBe(items.map((item) => item.text).join(' '));
		numbers.forEach((number, i) => {
			expect(number).toMatchObject({ ink: 'accent', x: vinyl.inset });
			expect(number.size).toBeGreaterThan(names[i].size * 1.5);
			// o número e o nome dividem a mesma linha: as caixas têm o mesmo meio
			expect(number.y + lineOf(number) / 2).toBeCloseTo(names[i].y + lineOf(names[i]) / 2);
			expect(names[i].x).toBeGreaterThan(number.x + widthOf(number));
		});
		for (const r of texts) expect(r.x).toBeCloseTo(names[0].x);
		// o segundo passo começa depois de todo o texto do primeiro
		const firstTexts = texts.filter((r) => r.y < numbers[1].y);
		expect(numbers[1].y).toBeGreaterThan(Math.max(...firstTexts.map(bottom)));
		expect(names[1].y).toBeGreaterThanOrEqual(Math.max(...firstTexts.map(bottom)) + vinyl.gaps.block - 1e-9);
		expect(inside(l, vinyl)).toBe(true);
	});

	test('card: a marca da pessoa ao lado do nome, o texto embaixo e as notas numa linha miúda', () => {
		const l = fit([
			{
				kind: 'card',
				title: 'Questionador',
				icon,
				text: 'Se é o problema certo, se existe um jeito mais simples e se o código respeita a filosofia da casa.',
				notes: ['Pede revisão humana (só bloqueia cliente fixo no código)', 'Claude Opus']
			}
		]);
		const [mark] = marksOf(l, 'icon');
		const [name, ...rest] = l.runs;
		expect(mark.icon).toBe(icon);
		expect(mark.x).toBeCloseTo(vinyl.inset);
		expect(mark.w).toBeCloseTo(mark.h);
		// a marca é pequena: faz parte da linha do nome, não é um quadro
		expect(mark.w).toBeLessThan(0.25);
		expect(name).toMatchObject({ text: 'QUESTIONADOR', font: 'caps', ink: 'text' });
		expect(name.x).toBeGreaterThan(mark.x + mark.w);
		expect(name.y + lineOf(name) / 2).toBeCloseTo(mark.y + mark.h / 2);
		const notes = rest.filter((r) => r.italic);
		const text = rest.filter((r) => !r.italic);
		expect(text.map((r) => r.text).join(' ')).toContain('respeita a filosofia da casa.');
		for (const r of text) {
			expect(r).toMatchObject({ x: vinyl.inset, size: letter(vinyl, 'caption').size, ink: 'text' });
			expect(r.y).toBeGreaterThanOrEqual(mark.y + mark.h);
		}
		// a nota comprida não divide a linha com a seguinte: cada uma na sua
		expect(notes.map((r) => r.text).join(' ')).toBe(
			'Pede revisão humana (só bloqueia cliente fixo no código) Claude Opus'
		);
		expect(notes[notes.length - 1].text).toBe('Claude Opus');
		for (const r of notes) expect(r).toMatchObject({ ink: 'muted', x: vinyl.inset });
		// notas curtas vão na mesma linha, separadas por «·»
		const short = fit([{ kind: 'card', title: 'Cético', icon, text: 'Bugs.', notes: ['Bloqueia', 'Claude Opus'] }]);
		expect(short.runs.filter((r) => r.italic).map((r) => r.text)).toEqual(['Bloqueia · Claude Opus']);
		expect(notes[0].y).toBeGreaterThanOrEqual(Math.max(...text.map(bottom)) - 1e-9);
		expect(inside(l, vinyl)).toBe(true);
	});

	test('work: a data com peso, o título, o cargo em versais, os materiais numa linha e o texto', () => {
		const block: Block = {
			kind: 'work',
			title: 'Benup',
			date: '2025 — hoje',
			role: 'Engenheiro de Software',
			materials: ['TypeScript', 'JavaScript', 'Deno', 'AWS'],
			texts: ['Atuo em um time de alta senioridade.', 'Criei o Conselho.']
		};
		const l = fit([block], framed);
		expect(textOf(l)).toEqual([
			'2025 — hoje',
			'BENUP',
			'ENGENHEIRO DE SOFTWARE',
			'TypeScript · JavaScript · Deno · AWS',
			'Atuo em um time de alta senioridade.',
			'Criei o Conselho.'
		]);
		const [date, title, role, materials, first, second] = l.runs;
		expect(date).toMatchObject({ font: 'slab', ink: 'accent', y: framed.inset });
		expect(date.size).toBeGreaterThan(letter(framed, 'text').size * 1.4);
		expect(title).toMatchObject({ font: 'slab', size: letter(framed, 'title').size, ink: 'text' });
		expect(title.size).toBeGreaterThan(date.size);
		const [rule] = marksOf(l, 'rule');
		expect(rule.y).toBeGreaterThan(bottom(title));
		expect(role).toMatchObject({ font: 'caps', ink: 'accent' });
		expect(role.y).toBeGreaterThan(rule.y + rule.h);
		expect(materials).toMatchObject({ font: 'book', italic: true });
		expect(materials.size).toBeLessThan(first.size);
		expect(second.y).toBeCloseTo(bottom(first) + framed.gaps.tight);
		for (const r of l.runs) expect(r.y).toBeGreaterThanOrEqual(date.y);
		expect(inside(l, framed)).toBe(true);
		// sem cargo e sem texto, sobram a data, o título e os materiais
		const bare = fit([{ ...block, role: null, texts: [] }], framed);
		expect(textOf(bare)).toEqual(['2025 — hoje', 'BENUP', 'TypeScript · JavaScript · Deno · AWS']);
		expect(bare.height).toBeLessThan(l.height);
	});

	test('quote: o texto em itálico, maior que o corrido', () => {
		const l = fit([{ kind: 'quote', text: 'Nenhum modelo diz "aprovado".' }]);
		expect(l.runs[0]).toMatchObject({ italic: true, font: 'book' });
		expect(l.runs[0].size).toBeGreaterThan(letter(vinyl, 'text').size);
	});

	test('texto vazio ou lista vazia não gera linhas nem erro', () => {
		const l = fit([
			{ kind: 'title', text: '' },
			{ kind: 'heading', text: '  ' },
			{ kind: 'lead', text: '' },
			{ kind: 'text', text: '' },
			{ kind: 'note', text: '' },
			{ kind: 'quote', text: '' },
			{ kind: 'stats', items: [] },
			{ kind: 'steps', start: 1, items: [] },
			{ kind: 'group', title: '', items: [] }
		]);
		expect(l.runs).toEqual([]);
		expect(l.marks).toEqual([]);
		expect(l.height).toBeCloseTo(2 * vinyl.inset);
		expect(l.cramped).toBe(false);
	});

	test('usa a medida recebida, sem supor largura fixa por caractere', () => {
		const wide = (text: string, size: number) => text.length * size * 1.2;
		const l = layoutPanel(
			[
				{ kind: 'title', text: 'Gabriel Felix', big: true },
				{ kind: 'text', text: 'palavra '.repeat(20) }
			],
			{ width: 2.2, height: 4 },
			wide,
			vinyl
		);
		expect(l.runs.length).toBeGreaterThan(3);
		for (const r of l.runs) {
			expect(r.x + runWidth(wide, r)).toBeLessThanOrEqual(l.width - vinyl.inset + 1e-9);
		}
	});

	test('o mesmo conteúdo dá sempre o mesmo painel: nada fica guardado de uma diagramação para a outra', () => {
		const blocks: Block[] = [
			{ kind: 'title', text: 'Skills' },
			{ kind: 'group', title: 'Dados', items: ['MongoDB', 'Redis'] },
			{ kind: 'group', title: 'IA', items: ['Agentes'] },
			{ kind: 'group', title: 'Cloud', items: ['AWS'] }
		];
		const first = JSON.stringify(fit(blocks, columns));
		expect(JSON.stringify(fit(blocks, columns))).toBe(first);
		expect(JSON.stringify(fit(blocks, vinyl))).not.toBe(first);
		expect(JSON.stringify(fit(blocks, columns))).toBe(first);
	});
});

describe('approxMeasure', () => {
	test('cresce em linha reta com o tamanho e com o número de letras', () => {
		expect(approxMeasure('casa', 0.2, 'book', 400)).toBeCloseTo(2 * approxMeasure('casa', 0.1, 'book', 400));
		expect(approxMeasure('casacasa', 0.1, 'caps', 400)).toBeCloseTo(
			2 * approxMeasure('casa', 0.1, 'caps', 400)
		);
		expect(approxMeasure('', 0.1, 'body', 400)).toBe(0);
	});

	test('cada família tem a sua largura; negrito alarga, itálico estreita', () => {
		const widths = (['slab', 'caps', 'book', 'display', 'body'] as const).map((font) =>
			approxMeasure('parede', 0.1, font, 400)
		);
		for (const width of widths) {
			expect(width).toBeGreaterThan(6 * 0.1 * 0.4);
			expect(width).toBeLessThan(6 * 0.1 * 0.7);
		}
		expect(new Set(widths).size).toBeGreaterThan(2);
		// a serifa pesada dos títulos é a mais larga
		expect(Math.max(...widths)).toBe(widths[0]);
		expect(approxMeasure('parede', 0.1, 'caps', 600)).toBeGreaterThan(
			approxMeasure('parede', 0.1, 'caps', 400)
		);
		expect(approxMeasure('parede', 0.1, 'book', 400, true)).toBeLessThan(
			approxMeasure('parede', 0.1, 'book', 400)
		);
	});

	test('maiúsculas e algarismos contam como largos, pontuação como estreita', () => {
		const of = (text: string) => approxMeasure(text, 0.1, 'book', 400);
		expect(of('AWS')).toBeGreaterThan(of('aws'));
		expect(of('2025')).toBeGreaterThan(of('hoje'));
		expect(of('i.l,')).toBeLessThan(of('casa'));
	});
});
