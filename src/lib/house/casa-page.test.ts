// Confere o HTML pré-renderizado de /casa: rode `npm run build` antes, senão esses testes são
// pulados. Os do script do <head> rodam também sobre o fonte da página.

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test, vi } from 'vitest';
import { council } from '../content/council';
import { site } from '../content/site';
import { resolveMotion } from '../state/motion.svelte';
import { STOPS } from './content';

const file = ['build/casa.html', 'build/casa/index.html'].find((path) => existsSync(path));

/** Desfaz o escape do Svelte e tira os comentários de hidratação, para comparar com o texto original. */
const unescape = (html: string) =>
	html
		.replace(/<!--.*?-->/gs, '')
		.replaceAll('&lt;', '<')
		.replaceAll('&quot;', '"')
		.replaceAll('&#39;', "'")
		.replaceAll('&amp;', '&');

test.skipIf(!file)(
	'a página pré-renderizada traz todo o conteúdo em HTML, sem depender de JavaScript',
	() => {
		const html = unescape(readFileSync(file!, 'utf8'));
		// só o <main>: o que está no <head> (meta description) não conta como conteúdo
		const main = html.match(/<main[^>]*id="conteudo"[^>]*>(.*)<\/main>/s)?.[1] ?? '';

		const headings = [...main.matchAll(/<h1[^>]*>(.*?)<\/h1>/gs)].map((m) => m[1].trim());
		expect(headings).toEqual([site.name]);

		const content = [
			...site.about,
			...site.skills.flatMap((group) => group.items),
			...site.jobs.map((job) => job.company),
			council.lead,
			...council.members.map((member) => member.name),
			site.contact.email
		];
		for (const text of content) expect(main).toContain(text);

		const ids = [...main.matchAll(/<section\b[^>]*>/g)]
			.map((m) => m[0])
			.filter((tag) => tag.includes('data-section'))
			.map((tag) => tag.match(/\sid="([^"]*)"/)?.[1]);
		expect(ids).toEqual(STOPS.map((stop) => `parada-${stop.id}`));

		expect(html).not.toContain('TODO');
	}
);

/** O script inline do <head> que liga o `casa-js`, no HTML pré-renderizado ou no fonte da página. */
const headScript = (path: string) =>
	[...readFileSync(path, 'utf8').matchAll(/<script>(.*?)<\/script>/gs)]
		.map((m) => m[1])
		.find((code) => code.includes('casa-js'))!;

/** Roda o script do <head> com um documento e um navegador de mentira; devolve as classes do <html>. */
function runHeadScript(script: string, getItem: () => string | null, prefersReduced = false) {
	const classes = new Set<string>();
	const classList = {
		add: (name: string) => classes.add(name),
		remove: (name: string) => classes.delete(name)
	};
	new Function('document', 'window', 'localStorage', 'matchMedia', script)(
		{ documentElement: { classList } },
		{},
		{ getItem },
		(query: string) => ({
			matches: query === '(prefers-reduced-motion: reduce)' && prefersReduced
		})
	);
	return classes;
}

const blocked = () => {
	throw new Error('armazenamento bloqueado');
};

// o fonte vale sem build; o pré-renderizado confere o que de fato vai para o ar
const SCRIPTS = [
	{ origin: 'fonte', path: 'src/routes/casa/+page.svelte' },
	{ origin: 'pré-renderizado', path: file }
];

describe.each(SCRIPTS)('script do <head> ($origin)', ({ path }) => {
	test.skipIf(!path)('se o app não montar em 6 s, devolve a página de texto', () => {
		vi.useFakeTimers();
		try {
			const classes = runHeadScript(headScript(path!), () => null);
			vi.advanceTimersByTime(5999);
			expect(classes.has('casa-js')).toBe(true);
			vi.advanceTimersByTime(1);
			expect(classes.has('casa-js')).toBe(false);
		} finally {
			vi.useRealTimers();
		}
	});

	const CASES = [
		{ name: 'escolha salva "off"', stored: 'off', getItem: () => 'off' },
		{ name: 'escolha salva "on"', stored: 'on', getItem: () => 'on' },
		{ name: 'sem escolha salva', stored: null, getItem: () => null },
		{ name: 'armazenamento que lança erro', stored: null, getItem: blocked }
	];

	test
		.skipIf(!path)
		.each(CASES.flatMap((c) => [false, true].map((reduced) => ({ ...c, reduced }))))(
		'começa pausado como resolveMotion: $name, movimento reduzido = $reduced',
		({ stored, getItem, reduced }) => {
			vi.useFakeTimers();
			try {
				const classes = runHeadScript(headScript(path!), getItem, reduced);
				expect(classes.has('casa-pausada')).toBe(!resolveMotion(stored, reduced));
			} finally {
				vi.useRealTimers();
			}
		}
	);
});
