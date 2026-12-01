<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		Button,
		Card,
		Container,
		Heading,
		Icon,
		IconLink,
		Link,
		Panel,
		Tag,
		Text,
		Timeline,
		TimelineItem,
		showToast,
		type IconName
	} from '#lib/design-system/index.ts';

	const colors = [
		{ token: '--color-red-300', hex: '#c96a6a', use: 'Destaques e hover' },
		{ token: '--color-red-500', hex: '#992e2e', use: 'Cor base' },
		{ token: '--color-red-700', hex: '#661e1e', use: 'Fundo intermediário, íris' },
		{ token: '--color-red-900', hex: '#240b0b', use: 'Fundo de leitura' },
		{ token: '--color-cream', hex: '#fbeee0', use: 'Texto, esclera' },
		{ token: '--color-ink', hex: '#0d0a0a', use: 'Pupila, sombras' }
	];
	const semantic = ['--bg', '--bg-mid', '--bg-deep', '--surface', '--surface-strong', '--accent', '--highlight', '--border-strong'];
	const spaces = ['1', '2', '3', '4', '6', '8', '12', '16'];
	const icons: IconName[] = ['github', 'linkedin', 'mail', 'copy', 'external', 'pause', 'play', 'arrow-up', 'arrow-down', 'close'];
</script>

<svelte:head>
	<title>Design system · Gabriel Felix</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main id="conteudo" class="page">
	<Container>
		<Link href={resolve('/')}>← Voltar ao site</Link>
		<div class="intro">
			<Heading level={1} size="xl">Design system</Heading>
			<Text size="lg" muted>Tokens e componentes usados no portfólio. Tudo aqui é reutilizável.</Text>
		</div>

		<section aria-labelledby="ds-cores">
			<Heading level={2} size="lg" id="ds-cores">Cores</Heading>
			<ul class="swatches">
				{#each colors as color (color.token)}
					<li>
						<span class="swatch" style="background: var({color.token})"></span>
						<strong>{color.hex}</strong>
						<code>{color.token}</code>
						<span class="use">{color.use}</span>
					</li>
				{/each}
			</ul>
			<Heading level={3}>Semânticas</Heading>
			<ul class="swatches small">
				{#each semantic as token (token)}
					<li>
						<span class="swatch" style="background: var({token})"></span>
						<code>{token}</code>
					</li>
				{/each}
			</ul>
		</section>

		<section aria-labelledby="ds-tipo">
			<Heading level={2} size="lg" id="ds-tipo">Tipografia</Heading>
			<div class="stack">
				<Heading level={3} size="display">Display</Heading>
				<Heading level={3} size="xl">Título XL</Heading>
				<Heading level={3} size="lg">Título LG</Heading>
				<Heading level={3} size="md">Título MD</Heading>
				<Text size="lg">Texto grande para aberturas de seção.</Text>
				<Text>Texto padrão, usado no corpo do site.</Text>
				<Text size="sm" muted>Texto pequeno e discreto, para metadados.</Text>
			</div>
		</section>

		<section aria-labelledby="ds-espaco">
			<Heading level={2} size="lg" id="ds-espaco">Espaçamento</Heading>
			<ul class="spaces">
				{#each spaces as step (step)}
					<li>
						<span class="bar" style="width: var(--space-{step})"></span>
						<code>--space-{step}</code>
					</li>
				{/each}
			</ul>
		</section>

		<section aria-labelledby="ds-botoes">
			<Heading level={2} size="lg" id="ds-botoes">Botões</Heading>
			<div class="row">
				<Button>Primário</Button>
				<Button variant="secondary">Secundário</Button>
				<Button variant="ghost">Fantasma</Button>
				<Button size="lg">Grande</Button>
				<Button disabled>Desabilitado</Button>
				<Button variant="secondary" href={resolve('/')}>Como link</Button>
			</div>
			<div class="row">
				<Button variant="secondary" onclick={() => showToast('E-mail copiado')}>
					<Icon name="copy" /> Disparar toast
				</Button>
				<Button variant="secondary" onclick={() => showToast('Não foi possível copiar.', 'error')}>
					Toast de erro
				</Button>
			</div>
		</section>

		<section aria-labelledby="ds-links">
			<Heading level={2} size="lg" id="ds-links">Links, tags e ícones</Heading>
			<div class="row">
				<Link href={resolve('/')}>Link interno</Link>
				<Link href="https://svelte.dev" external>Link externo</Link>
				<IconLink href="https://github.com" icon="github" label="GitHub" external />
			</div>
			<div class="row">
				<Tag>TypeScript</Tag>
				<Tag>Node.js</Tag>
				<Tag>AWS</Tag>
			</div>
			<div class="row">
				{#each icons as name (name)}
					<span class="icon-cell"><Icon {name} /><code>{name}</code></span>
				{/each}
			</div>
		</section>

		<section aria-labelledby="ds-blocos">
			<Heading level={2} size="lg" id="ds-blocos">Card, painel e linha do tempo</Heading>
			<div class="grid">
				<Card>
					<div class="stack">
						<Heading level={3}>Card</Heading>
						<Text muted>Superfície para agrupar conteúdo sobre a cena 3D.</Text>
					</div>
				</Card>
				<Panel eyebrow="01 · Rótulo">
					<Heading level={3}>Panel</Heading>
					<Text muted>Faixa de texto das seções: barra de destaque e fundo que se desfaz.</Text>
				</Panel>
				<Timeline>
					<TimelineItem title="Empresa atual" subtitle="Cargo" period="2025 — hoje" current>
						<Text muted>Descrição curta do que foi feito.</Text>
					</TimelineItem>
					<TimelineItem title="Empresa anterior" subtitle="Cargo" period="2023 — 2025" />
				</Timeline>
			</div>
		</section>
	</Container>
</main>


<style>
	.page {
		padding-block: var(--space-12) var(--space-24);
		background: var(--bg-deep);
		min-height: 100vh;
	}
	.intro {
		display: grid;
		gap: var(--space-3);
		margin-block: var(--space-8) var(--space-12);
	}
	section {
		display: grid;
		gap: var(--space-6);
		padding-block: var(--space-10);
		border-top: 1px solid var(--border);
	}
	.stack {
		display: grid;
		gap: var(--space-4);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-4);
	}
	.grid {
		display: grid;
		gap: var(--space-8);
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		align-items: start;
	}
	.swatches {
		display: grid;
		gap: var(--space-4);
		grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
	}
	.swatches li {
		display: grid;
		gap: var(--space-1);
		font-size: var(--text-sm);
	}
	.swatch {
		height: 72px;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
	}
	.small .swatch {
		height: 44px;
	}
	.use {
		color: var(--text-muted);
	}
	code {
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
	.spaces {
		display: grid;
		gap: var(--space-2);
	}
	.spaces li {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.bar {
		height: 12px;
		border-radius: 2px;
		background: var(--accent);
	}
	.icon-cell {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
	}
</style>
