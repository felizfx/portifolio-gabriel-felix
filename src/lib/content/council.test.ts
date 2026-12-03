import { expect, test } from 'vitest';
import { council } from './council';

test('o conselho tem cinco revisores e um verificador, na ordem do documento', () => {
	expect(council.members.map((m) => m.name)).toEqual([
		'Cético',
		'Questionador',
		'Plantonista',
		'Garimpeiro',
		'Novato',
		'Verificador'
	]);
});

test('cada membro diz para o que olha, o poder que tem e o modelo que usa', () => {
	for (const member of council.members) {
		expect(member.looksAt.length, member.name).toBeGreaterThan(10);
		expect(member.power.length, member.name).toBeGreaterThan(3);
		expect(member.model, member.name).toMatch(/^Claude (Opus|Sonnet|Haiku)$/);
	}
	const model = (name: string) => council.members.find((m) => m.name === name)?.model;
	expect(model('Cético')).toBe('Claude Opus');
	expect(model('Plantonista')).toBe('Claude Sonnet');
	expect(model('Novato')).toBe('Claude Haiku');
});

test('só o Cético e o Plantonista bloqueiam sozinhos', () => {
	const blockers = council.members.filter((m) => m.power === 'Bloqueia').map((m) => m.name);
	expect(blockers).toEqual(['Cético', 'Plantonista']);
});

test('o texto explica os três vereditos e que quem decide são regras em código', () => {
	expect(council.verdicts.map((v) => v.label)).toEqual(['Aprovado', 'Escalar', 'Bloqueado']);
	expect(council.rule).toMatch(/regras em código/i);
	expect(council.result).toMatch(/11/);
	expect(council.result).toMatch(/13/);
});

test('nada interno da empresa vaza para o site público', () => {
	const everything = JSON.stringify(council);
	for (const internal of ['benup-api', 'benup-benefits', 'bendex', 'benup.md', '#344', 'veredito.ts', 'calibracao']) {
		expect(everything, internal).not.toContain(internal);
	}
});

test('o passo a passo de como funciona vai da coleta ao veredito', () => {
	expect(council.steps.map((s) => s.title)).toEqual(['Coleta', 'Rodada cega', 'Revisão cruzada', 'Verificação', 'Veredito']);
	for (const step of council.steps) expect(step.text.length, step.title).toBeGreaterThan(40);
	expect(council.shadow).toMatch(/90%/);
});

test('a chamada no alto é curta: a explicação completa fica no painel', () => {
	expect(council.lead.length).toBeLessThan(110);
});
