import { expect, test } from 'vitest';
import { STATIONS } from '../scene/stations';
import { isTodo, SECTIONS, site } from './site';

test('há uma seção para cada estação da cena 3D, na ordem certa', () => {
	expect(SECTIONS.map((s) => s.id)).toEqual(['inicio', 'sobre', 'trajetoria', 'skills', 'contato']);
	expect(SECTIONS).toHaveLength(STATIONS.length);
});

test('todas as tecnologias informadas aparecem em algum grupo', () => {
	const all = site.skills.flatMap((group) => group.items);
	for (const tech of ['AWS', 'Node.js', 'TypeScript', 'JavaScript', 'Deno', 'MongoDB', 'SQL', 'Java', 'Spring Boot', 'Testes unitários']) {
		expect(all, tech).toContain(tech);
	}
	expect(site.skills.every((group) => group.items.length > 0)).toBe(true);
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

test('toda tecnologia usada numa empresa também aparece nas skills', () => {
	const skills = site.skills.flatMap((group) => group.items);
	for (const tech of site.jobs.flatMap((job) => job.stack)) expect(skills, tech).toContain(tech);
});

test('os períodos de cada empresa estão preenchidos', () => {
	const [benup, picpay] = site.jobs;
	expect(benup.period).toBe('2025 — hoje');
	expect(picpay.period).toBe('2022 — 2025');
});

test('os contatos estão preenchidos', () => {
	expect(site.contact.email).toBe('garielfelixpinho@gmail.com');
	expect(site.contact.github).toBe('https://github.com/felizfx/');
});
