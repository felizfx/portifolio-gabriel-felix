/**
 * Todo o conteúdo do site fica aqui. Para atualizar textos, experiências, skills ou
 * links, edite só este arquivo. Valores que começam com "TODO" aparecem marcados
 * como pendentes na página e nunca viram link.
 */
export type SectionId = 'inicio' | 'sobre' | 'trajetoria' | 'conselho' | 'skills' | 'contato';

/** Seções da página, na ordem. Cada uma corresponde a uma estação da cena 3D. */
export const SECTIONS: { id: SectionId; label: string }[] = [
	{ id: 'inicio', label: 'Início' },
	{ id: 'sobre', label: 'Sobre' },
	{ id: 'trajetoria', label: 'Trajetória' },
	{ id: 'conselho', label: 'Conselho' },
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
		'Engenheiro de software full stack, com 4 anos de mercado. Passei três anos no PicPay e hoje estou na Benup.',
		'Sou dev full stack de ponta a ponta, da interface ao banco de dados e à cloud, focado na resolução de problemas.'
	],
	jobs: [
		{
			company: 'Benup',
			role: 'Engenheiro de Software',
			period: '2025 — hoje',
			current: true,
			stack: ['TypeScript', 'JavaScript', 'Deno', 'AWS', 'MongoDB', 'REST'],
			highlights: [
				'Atuo em um time de alta senioridade e maturidade.',
				'Criei o Conselho: cinco IAs revisam cada pull request e o veredito sai de regras em código.'
			]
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
		{ name: 'Linguagens', items: ['TypeScript', 'JavaScript', 'Java'] },
		{ name: 'Backend', items: ['APIs REST', 'Microsserviços', 'Mensageria e filas', 'Node.js', 'Deno'] },
		{ name: 'Cloud e entrega', items: ['AWS', 'Docker', 'CI/CD', 'Observabilidade'] },
		{ name: 'Dados', items: ['MongoDB', 'SQL relacional', 'Modelagem de dados', 'Redis'] },
		{ name: 'IA', items: ['IA aplicada e agentes', 'Code review automatizado'] },
		{ name: 'Como trabalho', items: ['Autonomia', 'Comunicação'] }
	] satisfies SkillGroup[],
	contact: {
		email: 'gabrielfelixpinho@gmail.com',
		linkedin: 'https://www.linkedin.com/in/gabriel-felix-9b8397264/',
		github: 'https://github.com/felizfx/'
	}
};

/** Conteúdo ainda não informado. */
export function isTodo(value: string): boolean {
	return value.startsWith('TODO');
}
