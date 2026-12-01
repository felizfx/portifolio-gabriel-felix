/**
 * Todo o conteúdo do site fica aqui. Para atualizar textos, experiências, skills ou
 * links, edite só este arquivo. Valores que começam com "TODO" aparecem marcados
 * como pendentes na página e nunca viram link.
 */
export type SectionId = 'inicio' | 'sobre' | 'trajetoria' | 'skills' | 'contato';

/** Seções da página, na ordem. Cada uma corresponde a uma estação da cena 3D. */
export const SECTIONS: { id: SectionId; label: string }[] = [
	{ id: 'inicio', label: 'Início' },
	{ id: 'sobre', label: 'Sobre' },
	{ id: 'trajetoria', label: 'Trajetória' },
	{ id: 'skills', label: 'Skills' },
	{ id: 'contato', label: 'Contato' }
];

export type Job = {
	company: string;
	/** cargo; enquanto for "TODO", não aparece na página */
	role: string;
	period: string;
	current: boolean;
	/** tecnologias usadas na empresa */
	stack: string[];
	/** frases curtas sobre o que foi feito (opcional) */
	highlights: string[];
};

export type SkillGroup = { name: string; items: string[] };

export const site = {
	name: 'Gabriel Felix',
	role: 'Engenheiro de Software',
	tagline: '19 anos, 4 de mercado. Full stack, do banco de dados à interface.',
	/** Fatos rápidos mostrados no "Sobre". */
	facts: [
		{ value: '19', label: 'anos' },
		{ value: '4', label: 'anos de mercado' },
		{ value: 'Full stack', label: 'do front ao back' }
	],
	about: [
		'Sou desenvolvedor full stack. Comecei a trabalhar com software aos 15, passei pelo PicPay e hoje estou na Benup.',
		'Cuido do produto de ponta a ponta: interface, API, banco de dados e cloud, com testes para manter tudo de pé.'
	],
	jobs: [
		{
			company: 'Benup',
			role: 'TODO: cargo',
			period: '2025 — hoje',
			current: true,
			stack: ['TypeScript', 'JavaScript', 'Deno', 'AWS', 'MongoDB', 'REST'],
			highlights: []
		},
		{
			company: 'PicPay',
			role: 'TODO: cargo',
			period: '2022 — 2025',
			current: false,
			stack: ['Java', 'Spring Boot', 'MongoDB', 'AWS'],
			highlights: []
		}
	] satisfies Job[],
	skills: [
		{ name: 'Linguagens', items: ['TypeScript', 'JavaScript', 'Java', 'SQL'] },
		{ name: 'Backend', items: ['Node.js', 'Deno', 'Spring Boot', 'REST'] },
		{ name: 'Dados', items: ['MongoDB', 'SQL'] },
		{ name: 'Cloud', items: ['AWS'] },
		{ name: 'Qualidade', items: ['Testes unitários'] }
	] satisfies SkillGroup[],
	contact: {
		email: 'garielfelixpinho@gmail.com',
		linkedin: 'https://www.linkedin.com/in/gabriel-felix-9b8397264/',
		github: 'https://github.com/felizfx/'
	}
};

/** Conteúdo ainda não informado. */
export function isTodo(value: string): boolean {
	return value.startsWith('TODO');
}
