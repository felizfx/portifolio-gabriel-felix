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
	role: string;
	period: string;
	current: boolean;
	highlights: string[];
};

export type SkillGroup = { name: string; items: string[] };

export const site = {
	name: 'Gabriel Felix',
	role: 'Engenheiro de Software',
	tagline: '19 anos, 4 de mercado. Construo backends que aguentam o tranco.',
	about: [
		'Comecei a trabalhar com software aos 15 e não parei mais. Passei pelo PicPay e hoje estou na Benup.',
		'Meu lugar é o backend: APIs, dados e cloud, com código testado para dormir tranquilo depois do deploy.'
	],
	jobs: [
		{
			company: 'Benup',
			role: 'TODO: cargo',
			period: 'TODO: período',
			current: true,
			highlights: ['TODO: o que você fez na Benup']
		},
		{
			company: 'PicPay',
			role: 'TODO: cargo',
			period: 'TODO: período',
			current: false,
			highlights: ['TODO: o que você fez no PicPay']
		}
	] satisfies Job[],
	skills: [
		{ name: 'Linguagens', items: ['TypeScript', 'JavaScript', 'Java', 'SQL'] },
		{ name: 'Backend', items: ['Node.js', 'Deno', 'Spring Boot'] },
		{ name: 'Dados', items: ['MongoDB', 'SQL'] },
		{ name: 'Cloud', items: ['AWS'] },
		{ name: 'Qualidade', items: ['Testes unitários'] }
	] satisfies SkillGroup[],
	contact: {
		email: 'TODO: e-mail',
		linkedin: 'https://www.linkedin.com/in/gabriel-felix-9b8397264/',
		github: 'TODO: URL do GitHub'
	}
};

/** Conteúdo ainda não informado. */
export function isTodo(value: string): boolean {
	return value.startsWith('TODO');
}
