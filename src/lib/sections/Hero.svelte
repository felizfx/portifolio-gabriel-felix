<script lang="ts">
	import { resolve } from '$app/paths';
	import { site } from '../content/site';
	import { Button, Heading, Icon, Link, Section, Text } from '../design-system/index';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';
	import SectionBody from './SectionBody.svelte';

	let showHint = $derived(scroll.y < 40);
	// com as animações pausadas o olho sai de cena: o nome e o resumo deslizam para o meio da tela
	let expanded = $derived(!motion.enabled);
</script>

<Section id="inicio" label="Início">
	<SectionBody panel={false} wide={expanded}>
		<div class="intro" class:expanded>
			<Heading level={1}>{site.name}</Heading>
			<Text size="lg"><strong>{site.role}</strong></Text>
			<Text size="lg">{site.tagline}</Text>
			<div class="actions">
				<Button href="#trajetoria" size="lg">Ver trajetória</Button>
				<Button href="#contato" size="lg" variant="secondary">Contato</Button>
			</div>
			<Link href={resolve('/casa')}>Visitar a casa</Link>
		</div>
	</SectionBody>
	<p class="hint" class:hidden={!showHint} aria-hidden={!showHint}>
		<Icon name="arrow-down" size={16} /> Role para ver
	</p>
</Section>

<style>
	.intro {
		position: relative;
		left: 0;
		display: grid;
		gap: var(--space-5);
		justify-items: start;
		transition:
			left var(--duration-slow) var(--ease-out),
			transform var(--duration-slow) var(--ease-out);
	}
	/* sem o olho: o texto vai para o meio da tela, no mesmo tamanho */
	.intro.expanded {
		width: 100%;
		justify-items: center;
		text-align: center;
	}
	.intro.expanded .actions {
		justify-content: center;
	}
	@media (min-width: 600px) {
		/* com espaço, o bloco desliza até o centro e o nome fica numa linha só */
		.intro.expanded {
			left: 50%;
			width: max-content;
			max-width: 100%;
			transform: translateX(-50%);
		}
		.intro.expanded :global(h1) {
			white-space: nowrap;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.intro {
			transition: none;
		}
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
		margin-top: var(--space-2);
	}
	.hint {
		position: absolute;
		bottom: var(--space-6);
		left: 50%;
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		color: var(--text-muted);
		font-size: var(--text-sm);
		transform: translateX(-50%);
		transition: opacity var(--duration-base) var(--ease-out);
	}
	.hint.hidden {
		opacity: 0;
	}
	@media (max-width: 899px) {
		.hint {
			bottom: var(--space-3);
		}
		/* no celular o nome fica por cima da cena: um fundo suave garante a leitura */
		.intro {
			padding: var(--space-4);
			margin-inline: calc(-1 * var(--space-4));
			border-radius: var(--radius-md);
			background: radial-gradient(closest-side, color-mix(in srgb, var(--bg-deep) 55%, transparent), transparent);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.hint :global(svg) {
			animation: nudge 1.6s var(--ease-out) infinite;
		}
	}
	@keyframes nudge {
		50% {
			transform: translateY(4px);
		}
	}
</style>
