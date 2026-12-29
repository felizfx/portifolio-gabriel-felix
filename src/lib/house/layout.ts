// Diagramação pura de um painel: recebe os blocos de uma parada e o tema do painel, devolve linhas
// e marcas em metros, compostas como texto de parede de exposição. A medida do texto vem de fora.

import type { FontRole, InkRole, Letter, Material, Theme, Weight } from './themes';

export type { FontRole } from './themes';

/** Desenho em grade, uma letra por célula, com a cor de cada letra; célula sem cor fica vazia. */
export type Icon = { rows: string[]; palette: Record<string, string> };
export type Block =
	| { kind: 'title'; text: string; big?: boolean }
	| { kind: 'heading'; text: string }
	| { kind: 'lead'; text: string; art?: Icon }
	| { kind: 'text'; text: string }
	| { kind: 'note'; text: string }
	| { kind: 'quote'; text: string }
	| { kind: 'stats'; items: { value: string; label: string }[] }
	| { kind: 'group'; title: string; items: string[] }
	| { kind: 'steps'; start: number; items: { title: string; text: string }[] }
	| { kind: 'card'; title: string; icon: Icon; text: string; notes: string[] }
	| {
			kind: 'work';
			title: string;
			date: string;
			role: string | null;
			materials: string[];
			texts: string[];
	  };

/** Uma linha de texto já quebrada. x,y = canto superior esquerdo da linha, em metros, y para baixo. */
export type Run = {
	text: string;
	x: number;
	y: number;
	size: number;
	font: FontRole;
	weight: Weight;
	italic: boolean;
	/** altura da linha e espaço a mais entre as letras, em frações do tamanho */
	line: number;
	tracking: number;
	ink: InkRole;
	/** em relevo: a linha salta da parede, como letras recortadas */
	raised: boolean;
};
/**
 * `rule` é um fio. `icon` é um desenho pequeno sobre um ladrilho escuro (a marca de uma pessoa);
 * `art` é um desenho grande aplicado direto no painel.
 */
export type Mark = {
	kind: 'rule' | 'icon' | 'art';
	x: number;
	y: number;
	w: number;
	h: number;
	icon?: Icon;
};
/** Largura do texto em metros, sem contar o espaço a mais entre as letras. */
export type Measure = (
	text: string,
	size: number,
	font: FontRole,
	weight: number,
	italic?: boolean
) => number;
export type PanelLayout = {
	width: number;
	height: number;
	scale: number;
	cramped: boolean;
	/** de que é feito o painel: a própria parede ou uma folha emoldurada */
	material: Material;
	/** quanto as linhas em relevo saem da parede, em metros */
	relief: number;
	runs: Run[];
	marks: Mark[];
};

export const MIN_SCALE = 0.85;

/** Medidas fixas, em metros com scale 1. */
const RULE = { width: 0.42, height: 0.012, gap: 0.05 };
const COLUMN_GAP = 0.12;
/** A arte ao lado do texto de abertura: quanto da largura ocupa e a folga até o texto. */
const ART = { share: 0.46, gap: 0.12 };
/** A marca de uma pessoa, ao lado do nome. */
const ICON = { side: 0.17, gap: 0.06 };
/** A coluna do número de cada passo. */
const STEP_COLUMN = 0.26;

/**
 * Por família: a largura média de uma letra em relação ao tamanho, quanto uma maiúscula é mais
 * larga que isso e quanto a letra alarga a cada 100 de peso acima de 400. Conferidas contra as
 * fontes de verdade: ficam de propósito um nada acima.
 */
const APPROX: Record<FontRole, { width: number; capital: number; bolder: number }> = {
	slab: { width: 0.62, capital: 1.25, bolder: 0 },
	caps: { width: 0.54, capital: 1.25, bolder: 0.02 },
	book: { width: 0.56, capital: 1.3, bolder: 0.02 },
	display: { width: 0.56, capital: 1.3, bolder: 0.02 },
	body: { width: 0.55, capital: 1.3, bolder: 0.02 }
};
const CAPITAL = /[A-ZÀ-Ý@—]/;
const WIDE = /[mwMW]/;
const DIGIT = /[0-9]/;
const NARROW = /[ .,:;·•'"!|iíjl()\/-]/;

/**
 * Medida sem navegador: conta maiúsculas como largas e pontuação como estreita. Serve aos testes
 * e de reserva se o canvas medir errado.
 */
export const approxMeasure: Measure = (text, size, font, weight, italic = false) => {
	const { width, capital, bolder } = APPROX[font];
	let units = 0;
	for (const char of text) {
		units += WIDE.test(char)
			? 1.4
			: CAPITAL.test(char)
				? capital
				: DIGIT.test(char)
					? 1.12
					: NARROW.test(char)
						? 0.65
						: 1;
	}
	const heavier = 1 + (bolder * Math.max(0, weight - 400)) / 100;
	return units * size * width * heavier * (italic ? 0.97 : 1);
};

type Style = {
	size: number;
	font: FontRole;
	weight: Weight;
	italic: boolean;
	line: number;
	tracking: number;
	ink: InkRole;
	caps: boolean;
};
/** Um bloco já diagramado: x no painel, y contado a partir do topo do bloco. */
type Part = { height: number; runs: Run[]; marks: Mark[] };
/** `x` e `width` são a coluna em que o bloco é composto. */
type Ctx = { theme: Theme; scale: number; measure: Measure; x: number; width: number };
type Box = { x: number; y: number };

const empty = (): Part => ({ height: 0, runs: [], marks: [] });

function styleOf(ctx: Ctx, letter: Letter, more: Partial<Style> = {}): Style {
	return {
		size: letter.size * ctx.scale,
		font: letter.font,
		weight: letter.weight,
		italic: letter.italic ?? false,
		line: letter.line,
		tracking: letter.tracking ?? 0,
		ink: letter.ink ?? 'text',
		caps: letter.caps ?? false,
		...more
	};
}

/** O texto como vai escrito: sem espaços sobrando e, se a letra pede, em maiúsculas. */
function shown(text: string, style: Style): string {
	const tidy = text.trim().replace(/\s+/g, ' ');
	return style.caps ? tidy.toLocaleUpperCase('pt-BR') : tidy;
}

/** Largura de uma linha, com o espaço a mais entre as letras. */
export function runWidth(
	measure: Measure,
	run: Pick<Run, 'text' | 'size' | 'font' | 'weight' | 'italic' | 'tracking'>
): number {
	const letters = [...run.text].length;
	return (
		measure(run.text, run.size, run.font, run.weight, run.italic) +
		run.tracking * run.size * Math.max(0, letters - 1)
	);
}

const widthOf = (ctx: Ctx, text: string, style: Style) => runWidth(ctx.measure, { ...style, text });
const lineOf = (style: Style) => style.line * style.size;
const heightOf = (lines: string[], style: Style) => lines.length * lineOf(style);
const widest = (ctx: Ctx, lines: string[], style: Style) =>
	Math.max(0, ...lines.map((line) => widthOf(ctx, line, style)));

/** Quebra por palavra; palavra maior que a linha começa numa linha nova e quebra onde precisar. */
function wrap(ctx: Ctx, text: string, width: number, style: Style): string[] {
	const fits = (s: string) => widthOf(ctx, s, style) <= width + 1e-9;
	const lines: string[] = [];
	let line = '';
	for (const word of text.split(/\s+/).filter(Boolean)) {
		const joined = line ? `${line} ${word}` : word;
		if (fits(joined)) {
			line = joined;
			continue;
		}
		if (line) lines.push(line);
		line = '';
		if (fits(word)) {
			line = word;
			continue;
		}
		for (const char of word) {
			if (line && !fits(line + char)) {
				lines.push(line);
				line = '';
			}
			line += char;
		}
	}
	if (line) lines.push(line);
	return lines;
}

/** Maior tamanho, até o do estilo, em que todos os textos cabem na largura sem quebrar. */
function shrinkToFit(ctx: Ctx, texts: string[], width: number, style: Style): number {
	let size = style.size;
	for (;;) {
		const longest = widest(ctx, texts, { ...style, size });
		if (longest <= width + 1e-9) return size;
		// o teto de 0.99 garante o fim mesmo que a medida não seja linear no tamanho
		size *= Math.min(0.99, width / longest);
	}
}

/** Linhas empilhadas a partir de (x, y), todas começando na margem esquerda da coluna. */
function stack(lines: string[], box: Box, style: Style): Run[] {
	const { size, font, weight, italic, line, tracking, ink } = style;
	return lines.map((text, i) => ({
		text,
		x: box.x,
		y: box.y + i * lineOf(style),
		size,
		font,
		weight,
		italic,
		line,
		tracking,
		ink,
		raised: false
	}));
}

/** Desloca o bloco inteiro. */
function move(part: Part, dx: number, dy: number): Part {
	for (const item of [...part.runs, ...part.marks]) {
		item.x += dx;
		item.y += dy;
	}
	return part;
}

/** Acrescenta um bloco embaixo do que já existe, com um espaço antes dele (se já houver algo). */
function append(all: Part, part: Part, gap: number): void {
	if (!part.height) return;
	if (all.height) all.height += gap;
	move(part, 0, all.height);
	all.runs.push(...part.runs);
	all.marks.push(...part.marks);
	all.height += part.height;
}

function paragraph(ctx: Ctx, text: string, letter: Letter): Part {
	const style = styleOf(ctx, letter);
	const lines = wrap(ctx, shown(text, style), ctx.width, style);
	return {
		height: heightOf(lines, style),
		runs: stack(lines, { x: ctx.x, y: 0 }, style),
		marks: []
	};
}

/** Os itens numa linha corrida, separados por «·»; a linha só quebra entre um item e outro. */
function listed(ctx: Ctx, items: string[], letter: Letter, more: Partial<Style> = {}): Part {
	const style = styleOf(ctx, letter, more);
	const rows: string[] = [];
	let row = '';
	for (const item of items.map((item) => shown(item, style)).filter(Boolean)) {
		const joined = row ? `${row} · ${item}` : item;
		if (row && widthOf(ctx, joined, style) > ctx.width + 1e-9) {
			rows.push(row);
			row = item;
		} else row = joined;
	}
	if (row) rows.push(row);
	// um item sozinho mais largo que a coluna quebra por palavra
	const lines = rows.flatMap((line) => wrap(ctx, line, ctx.width, style));
	return {
		height: heightOf(lines, style),
		runs: stack(lines, { x: ctx.x, y: 0 }, style),
		marks: []
	};
}

/** O fio curto que fecha um título, na tinta de destaque. */
function ruleUnder(ctx: Ctx, part: Part): void {
	const s = ctx.scale;
	part.marks.push({
		kind: 'rule',
		x: ctx.x,
		y: part.height + RULE.gap * s,
		w: Math.min(RULE.width * s, ctx.width),
		h: RULE.height * s
	});
	part.height += (RULE.gap + RULE.height) * s;
}

/**
 * O título, sempre sem quebrar palavra, encolhendo se preciso, com um fio embaixo. O grande é o
 * nome que abre a exposição: uma palavra por linha, todas do tamanho em que a mais comprida cabe.
 */
function title(ctx: Ctx, block: Extract<Block, { kind: 'title' }>): Part {
	const { letters } = ctx.theme;
	const base = styleOf(ctx, block.big ? letters.titleBig : letters.title);
	const text = shown(block.text, base);
	if (!text) return empty();
	const lines = block.big ? text.split(' ') : [text];
	const style = { ...base, size: shrinkToFit(ctx, lines, ctx.width, base) };
	const part: Part = {
		height: heightOf(lines, style),
		// os títulos são o que salta da parede; o resto do texto fica chapado
		runs: stack(lines, { x: ctx.x, y: 0 }, style).map((run) => ({
			...run,
			raised: ctx.theme.relief > 0
		})),
		marks: []
	};
	ruleUnder(ctx, part);
	return part;
}

/** O texto de abertura; com arte, o texto fica numa coluna à esquerda e o desenho à direita dele. */
function lead(ctx: Ctx, block: Extract<Block, { kind: 'lead' }>): Part {
	const { art } = block;
	const cells = art ? Math.max(0, ...art.rows.map((row) => row.length)) : 0;
	if (!art || !cells) return paragraph(ctx, block.text, ctx.theme.letters.lead);
	const artW = ctx.width * ART.share;
	const artH = (artW * art.rows.length) / cells;
	const gap = ART.gap * ctx.scale;
	const column = { ...ctx, width: ctx.width - artW - gap };
	const part = paragraph(column, block.text, ctx.theme.letters.lead);
	const height = Math.max(part.height, artH);
	// o mais baixo dos dois fica no meio da altura do outro
	move(part, 0, (height - part.height) / 2);
	part.marks.push({
		kind: 'art',
		x: ctx.x + ctx.width - artW,
		y: (height - artH) / 2,
		w: artW,
		h: artH,
		icon: art
	});
	part.height = height;
	return part;
}

/** Reparte a largura em até `limit` colunas iguais para `count` itens, com uma folga entre elas. */
function columnsOf(ctx: Ctx, count: number, limit: number) {
	const columns = Math.max(1, Math.min(count, limit));
	const gap = COLUMN_GAP * ctx.scale;
	const width = (ctx.width - gap * (columns - 1)) / columns;
	return { columns, width, at: (column: number) => ctx.x + column * (width + gap) };
}

/** Os números grandes, lado a lado: o valor em cima, a legenda em versais embaixo. */
function stats(ctx: Ctx, items: { value: string; label: string }[]): Part {
	const part = empty();
	if (!items.length) return part;
	const { letters } = ctx.theme;
	const { width, at } = columnsOf(ctx, items.length, items.length);
	const base = styleOf(ctx, letters.figure);
	const label = styleOf(ctx, letters.label);
	const cells = items.map((item) => {
		const text = shown(item.value, base);
		// cada número escolhe o seu tamanho: o algarismo fica grande, a palavra comprida encolhe
		let value = { ...base, size: shrinkToFit(ctx, text.split(' '), width, base) };
		let values = wrap(ctx, text, width, value);
		if (values.length > 1) {
			// duas linhas ocupam pouco mais que a altura de uma linha cheia
			value = { ...value, size: Math.min(value.size, (base.size * 1.15) / values.length) };
			values = wrap(ctx, text, width, value);
		}
		return { value, values, labels: wrap(ctx, shown(item.label, label), width, label) };
	});
	// os valores se alinham por baixo: assim as legendas de todas as colunas começam na mesma linha
	const below = Math.max(...cells.map((cell) => heightOf(cell.values, cell.value)));
	const gap = ctx.theme.gaps.label * ctx.scale;
	cells.forEach(({ value, values, labels }, i) => {
		const x = at(i);
		part.runs.push(
			...stack(values, { x, y: below - heightOf(values, value) }, value),
			...stack(labels, { x, y: below + gap }, label)
		);
		part.height = Math.max(part.height, below + gap + heightOf(labels, label));
	});
	return part;
}

type GroupBlock = Extract<Block, { kind: 'group' }>;

/**
 * Os grupos em colunas, como num currículo: o nome em versais e, embaixo, os itens numa linha
 * corrida. Seguem a ordem, descendo cada coluna, repartidos para as colunas ficarem parelhas.
 */
function groups(ctx: Ctx, blocks: GroupBlock[]): Part {
	const { letters, gaps, columns: limit } = ctx.theme;
	const { columns, width, at } = columnsOf(ctx, blocks.length, limit);
	const column: Ctx = { ...ctx, x: 0, width };
	const parts = blocks.map((block) => {
		const part = paragraph(column, block.title, letters.label);
		append(part, listed(column, block.items, letters.text), gaps.label * ctx.scale);
		return part;
	});
	const gap = gaps.block * ctx.scale;
	// quantos grupos vão em cada coluna se nenhuma passar de `tallest` de altura
	const fill = (tallest: number): number[] => {
		const counts = [0];
		let height = 0;
		for (const part of parts) {
			const next = height ? height + gap + part.height : part.height;
			if (height && next > tallest + 1e-9) {
				counts.push(1);
				height = part.height;
			} else {
				counts[counts.length - 1]++;
				height = next;
			}
		}
		return counts;
	};
	// a menor altura de coluna que ainda acomoda todos é a que as deixa parelhas
	const total = parts.reduce((sum, part) => sum + part.height, 0) + gap * (parts.length - 1);
	let [low, high] = [Math.max(0, ...parts.map((part) => part.height)), total];
	for (let i = 0; i < 30; i++) {
		const middle = (low + high) / 2;
		if (fill(middle).length <= columns) high = middle;
		else low = middle;
	}
	const all = empty();
	let index = 0;
	fill(high).forEach((count, c) => {
		const stacked = empty();
		for (const part of parts.slice(index, index + count)) append(stacked, part, gap);
		index += count;
		move(stacked, at(c), 0);
		all.runs.push(...stacked.runs);
		all.marks.push(...stacked.marks);
		all.height = Math.max(all.height, stacked.height);
	});
	return all;
}

/** Os passos, um embaixo do outro: o número grande à esquerda, o nome em versais e o texto ao lado. */
function steps(ctx: Ctx, block: Extract<Block, { kind: 'steps' }>): Part {
	const { letters, gaps } = ctx.theme;
	const s = ctx.scale;
	const numeral = styleOf(ctx, letters.date);
	const indent = STEP_COLUMN * s;
	const column: Ctx = { ...ctx, x: ctx.x + indent, width: ctx.width - indent };
	const all = empty();
	block.items.forEach((item, i) => {
		const part = paragraph(column, item.title, letters.heading);
		append(part, paragraph(column, item.text, letters.text), gaps.label * s);
		if (!part.height) return;
		// o número senta na linha do nome: as duas caixas de linha têm o mesmo meio, e o texto desce
		// o que for preciso para o número, mais alto, não sair por cima
		const first = part.runs[0].line * part.runs[0].size;
		const drop = Math.max(0, (lineOf(numeral) - first) / 2);
		move(part, 0, drop);
		part.height += drop;
		const y = drop + (first - lineOf(numeral)) / 2;
		part.runs.unshift(...stack([String(block.start + i)], { x: ctx.x, y }, numeral));
		part.height = Math.max(part.height, y + lineOf(numeral));
		append(all, part, gaps.block * s);
	});
	return all;
}

/** Uma pessoa: a marca dela e o nome em versais na mesma linha, o texto embaixo e as notas numa linha miúda. */
function card(ctx: Ctx, block: Extract<Block, { kind: 'card' }>): Part {
	const { letters, gaps } = ctx.theme;
	const s = ctx.scale;
	const side = ICON.side * s;
	const indent = side + ICON.gap * s;
	const beside: Ctx = { ...ctx, x: ctx.x + indent, width: ctx.width - indent };
	const name = paragraph(beside, block.title, letters.heading);
	const part = empty();
	const height = Math.max(side, name.height);
	// o nome fica no meio da altura da marca
	move(name, 0, (height - name.height) / 2);
	part.runs.push(...name.runs);
	part.marks.push({
		kind: 'icon',
		x: ctx.x,
		y: (height - side) / 2,
		w: side,
		h: side,
		icon: block.icon
	});
	part.height = height;
	append(part, paragraph(ctx, block.text, letters.caption), gaps.tight * s);
	append(
		part,
		listed(ctx, block.notes, letters.caption, { ink: 'muted', italic: true }),
		gaps.label * s
	);
	return part;
}

/** Uma peça datada: a data com peso, o título, o cargo em versais, os materiais numa linha e o texto. */
function work(ctx: Ctx, block: Extract<Block, { kind: 'work' }>): Part {
	const { letters, gaps } = ctx.theme;
	const s = ctx.scale;
	const part = paragraph(ctx, block.date, letters.date);
	append(part, title(ctx, { kind: 'title', text: block.title }), gaps.label * s);
	if (block.role) append(part, paragraph(ctx, block.role, letters.label), gaps.title * s);
	append(
		part,
		listed(ctx, block.materials, letters.caption, { italic: true }),
		(block.role ? gaps.label : gaps.title) * s
	);
	block.texts.forEach((text, i) => {
		append(part, paragraph(ctx, text, letters.text), (i ? gaps.tight : gaps.block) * s);
	});
	return part;
}

function place(ctx: Ctx, block: Exclude<Block, GroupBlock>): Part {
	const { letters } = ctx.theme;
	switch (block.kind) {
		case 'title':
			return title(ctx, block);
		case 'heading':
			return paragraph(ctx, block.text, letters.heading);
		case 'lead':
			return lead(ctx, block);
		case 'text':
			return paragraph(ctx, block.text, letters.text);
		case 'note':
			return paragraph(ctx, block.text, letters.label);
		case 'quote':
			return paragraph(ctx, block.text, letters.quote);
		case 'stats':
			return stats(ctx, block.items);
		case 'steps':
			return steps(ctx, block);
		case 'card':
			return card(ctx, block);
		case 'work':
			return work(ctx, block);
	}
}

/** Empilha os blocos numa dada escala. Bloco sem conteúdo não ocupa espaço. */
function compose(ctx: Ctx, blocks: Block[]): Part {
	const { gaps } = ctx.theme;
	const all = empty();
	let previous: Block['kind'] | undefined;
	for (let i = 0; i < blocks.length; i++) {
		const block = blocks[i];
		let part: Part;
		if (block.kind === 'group') {
			// grupos seguidos repartem-se em colunas
			const row: GroupBlock[] = [];
			for (let next = blocks[i]; next?.kind === 'group'; next = blocks[++i]) row.push(next);
			i--;
			part = groups(ctx, row);
		} else part = place(ctx, block);
		if (!part.height) continue;
		const gap =
			previous === 'title'
				? gaps.title
				: block.kind === 'text' && previous === 'note'
					? gaps.label
					: block.kind === 'text' && previous === 'text'
						? gaps.tight
						: gaps.block;
		append(all, part, gap * ctx.scale);
		previous = block.kind;
	}
	return all;
}

export function layoutPanel(
	blocks: Block[],
	max: { width: number; height: number },
	measure: Measure,
	theme: Theme
): PanelLayout {
	// em centésimos, para os passos de 0.03 não acumularem erro
	let percent = 100;
	for (;;) {
		const scale = percent / 100;
		const width = Math.min(max.width - 2 * theme.inset, theme.measure);
		const ctx: Ctx = { theme, scale, measure, x: theme.inset, width };
		const body = move(compose(ctx, blocks), 0, theme.inset);
		const height = body.height + 2 * theme.inset;
		if (height <= max.height + 1e-9 || percent === 40) {
			return {
				width: max.width,
				height,
				scale,
				cramped: scale < MIN_SCALE || height > max.height + 1e-9,
				material: theme.material,
				relief: theme.relief,
				runs: body.runs,
				marks: body.marks
			};
		}
		percent = Math.max(40, percent - 3);
	}
}
