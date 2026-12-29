import { expect, test } from 'vitest';
import { COUNCIL_STATION, STATIONS } from '../scene/stations';
import { isTodo, SECTIONS, site } from './site';

test('há uma seção para cada estação da cena 3D, na ordem certa', () => {
	expect(SECTIONS.map((s) => s.id)).toEqual(['inicio', 'sobre', 'trajetoria', 'conselho', 'skills', 'contato']);
	expect(SECTIONS[COUNCIL_STATION].id).toBe('conselho');
	expect(SECTIONS).toHaveLength(STATIONS.length);
});

test('as skills apresentam o currículo: o que o mercado procura, em grupos', () => {
	expect(site.skills.map((group) => group.name)).toEqual(['Linguagens', 'Backend', 'Cloud e entrega', 'Dados', 'IA', 'Como trabalho']);
	const all = site.skills.flatMap((group) => group.items);
	for (const item of ['TypeScript', 'JavaScript', 'Java', 'APIs REST', 'Microsserviços', 'Mensageria e filas', 'Node.js', 'Deno', 'AWS', 'Docker', 'CI/CD', 'Observabilidade', 'MongoDB', 'SQL relacional', 'Modelagem de dados', 'Redis', 'IA aplicada e agentes', 'Code review automatizado']) {
		expect(all, item).toContain(item);
	}
	expect(site.skills.every((group) => group.items.length > 0)).toBe(true);
});

test('as skills não listam frameworks nem o grupo de qualidade', () => {
	const all = site.skills.flatMap((group) => group.items);
	expect(all).not.toContain('Spring Boot');
	expect(all).not.toContain('Testes unitários');
	expect(site.skills.map((group) => group.name)).not.toContain('Qualidade');
});

test('a trajetória lista a empresa atual primeiro', () => {
	expect(site.jobs.map((job) => job.company)).toEqual(['Benup', 'PicPay']);
	expect(site.jobs[0].current).toBe(true);
	expect(site.jobs[1].current).toBe(false);
});

test('isTodo reconhece conteúdo pendente', () => {
	expect(isTodo('TODO: cargo')).toBe(true);
	expect(isTodo('a@b.c')).toBe(false);
	expect(isTodo('')).toBe(false);
});

test('o LinkedIn é um link de verdade', () => {
	expect(isTodo(site.contact.linkedin)).toBe(false);
	expect(site.contact.linkedin).toMatch(/^https:\/\/www\.linkedin\.com\/in\//);
});

test('o perfil se apresenta como full stack', () => {
	expect(site.about.join(' ')).toMatch(/full stack/i);
	expect(site.tagline).toMatch(/full stack/i);
	expect(site.about.join(' ')).not.toMatch(/meu lugar é o backend/i);
});

test('cada empresa lista as tecnologias usadas nela', () => {
	const [benup, picpay] = site.jobs;
	expect(benup.stack).toEqual(['TypeScript', 'JavaScript', 'Deno', 'AWS', 'MongoDB', 'REST']);
	expect(picpay.stack).toEqual(['Java', 'Spring Boot', 'MongoDB', 'AWS']);
});

test('os períodos de cada empresa estão preenchidos', () => {
	const [benup, picpay] = site.jobs;
	expect(benup.period).toBe('2025 — hoje');
	expect(picpay.period).toBe('2022 — 2025');
});

test('os contatos estão preenchidos', () => {
	expect(site.contact.email).toBe('gabrielfelixpinho@gmail.com');
	expect(site.contact.github).toBe('https://github.com/felizfx/');
});

test('a Benup aparece com o cargo e com o Conselho como entrega', () => {
	const [benup] = site.jobs;
	expect(isTodo(benup.role)).toBe(false);
	expect(benup.highlights.join(' ')).toMatch(/alta senioridade e maturidade/i);
	expect(benup.highlights.join(' ')).toMatch(/Conselho/);
});

test('as skills comportamentais informadas aparecem', () => {
	const all = site.skills.flatMap((group) => group.items);
	expect(all).toContain('Autonomia');
	expect(all).toContain('Comunicação');
});

test('o resumo fala de resolver problemas de ponta a ponta, sem clichê e sem citar o Conselho', () => {
	expect(site.about.join(' ')).toMatch(/de ponta a ponta/);
	expect(site.about.join(' ')).toMatch(/resolução de problemas/);
	expect(site.about.join(' ')).not.toMatch(/Conselho/);
	expect(site.about.join(' ')).not.toMatch(/novos desafios/i);
	expect(site.about.join(' ')).not.toMatch(/aos 15/);
});
