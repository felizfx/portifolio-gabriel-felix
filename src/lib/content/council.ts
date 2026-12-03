/**
 * Conteúdo da seção "O Conselho": a revisão automática de pull requests feita na Benup.
 * Só entra aqui o que pode ser público: nada de nomes de repositórios, arquivos ou PRs internos.
 */
export type MemberId = 'cetico' | 'questionador' | 'plantonista' | 'garimpeiro' | 'novato' | 'verificador';

export type Member = {
	id: MemberId;
	name: string;
	/** para o que este membro olha no pull request */
	looksAt: string;
	/** o que ele pode fazer com o que encontra */
	power: string;
	/** detalhe do poder, quando há */
	powerNote?: string;
	model: string;
};

export type Verdict = { id: 'aprovado' | 'escalar' | 'bloqueado'; label: string; note: string };

export const council = {
	title: 'O Conselho',
	eyebrow: '03 · Projeto na Benup',
	summary:
		'Revisão automática de pull requests que criei na Benup. Cinco IAs com papéis, modelos e contextos diferentes revisam o código sem ver a opinião das outras, e um Verificador tenta provar cada bloqueio lendo o código.',
	/** chamada curta no alto da seção; a explicação completa fica no painel "Como funciona" */
	lead: 'Cinco IAs revisam cada pull request e um Verificador prova cada bloqueio no código.',
	/** uma rodada, do começo ao fim */
	steps: [
		{
			title: 'Coleta',
			text: 'Um script acha o pull request e baixa o código numa cópia isolada. Os PRs relacionados da mesma entrega entram como contexto.'
		},
		{
			title: 'Rodada cega',
			text: 'Os cinco membros revisam em paralelo, sem ver uns aos outros. Achado sem arquivo, linha e cenário concreto é descartado: é a defesa contra alucinação.'
		},
		{
			title: 'Revisão cruzada',
			text: 'Cada membro recebe os achados dos outros, sem saber quem escreveu, e confirma ou contesta.'
		},
		{
			title: 'Verificação',
			text: 'Para cada bloqueio, um Verificador novo recebe só o local e o cenário e lê o código. Se não consegue provar, o bloqueio cai para revisão humana.'
		},
		{
			title: 'Veredito',
			text: 'Os membros só respondem fatos sobre cada achado: que dano causa, se acontece em produção, se nasce neste PR. Uma tabela de regras em código transforma isso em decisão.'
		}
	],
	shadow:
		'Hoje roda em modo sombra, sem bloquear nada. Só ganha poder de barrar o merge quando pelo menos 90% dos bloqueios forem reais, numa amostra de 30 PRs ou mais.',
	rule: 'O veredito sai de uma tabela de regras em código. Nenhum modelo diz "aprovado".',
	verdicts: [
		{ id: 'aprovado', label: 'Aprovado', note: 'nada a bloquear nem a escalar' },
		{ id: 'escalar', label: 'Escalar', note: 'um humano precisa olhar' },
		{ id: 'bloqueado', label: 'Bloqueado', note: 'há um bloqueio provado no código' }
	] satisfies Verdict[],
	result: 'Em 13 PRs de teste com problemas conhecidos, acertou 11, sem nenhum bloqueio falso.',
	hint: 'Clique em um membro para ver o papel dele.',
	members: [
		{
			id: 'cetico',
			name: 'Cético',
			looksAt: 'Bugs, casos de borda e tudo o que pode quebrar em produção.',
			power: 'Bloqueia',
			model: 'Claude Opus'
		},
		{
			id: 'questionador',
			name: 'Questionador',
			looksAt: 'Se é o problema certo, se existe um jeito mais simples e se o código respeita a filosofia da casa.',
			power: 'Pede revisão humana',
			powerNote: 'só bloqueia cliente fixo no código',
			model: 'Claude Opus'
		},
		{
			id: 'plantonista',
			name: 'Plantonista',
			looksAt: 'Feature flag, migration, rollback, logs, infra e deploy: o que acorda alguém de madrugada.',
			power: 'Bloqueia',
			model: 'Claude Sonnet'
		},
		{
			id: 'garimpeiro',
			name: 'Garimpeiro',
			looksAt: 'O mesmo padrão em outros lugares do código e o que dá para reaproveitar.',
			power: 'Só sugere follow-up',
			model: 'Claude Sonnet'
		},
		{
			id: 'novato',
			name: 'Novato',
			looksAt: 'A clareza para quem chegou ontem. Lê só o diff e o guia da casa.',
			power: 'Só comenta',
			model: 'Claude Haiku'
		},
		{
			id: 'verificador',
			name: 'Verificador',
			looksAt: 'Cada bloqueio: recebe só o local e o cenário, lê o código e tenta provar ou derrubar.',
			power: 'Decide se o bloqueio vale',
			model: 'Claude Opus'
		}
	] satisfies Member[]
};
