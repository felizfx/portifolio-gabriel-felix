<script lang="ts">
	import { site } from '../content/site';
	import { Button, Heading, Icon, Section, Text } from '../design-system/index';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';
	import SectionBody from './SectionBody.svelte';

	let showHint = $derived(scroll.y < 40);
	// com as animações pausadas o olho sai de cena: o nome e o resumo crescem e ocupam o lugar dele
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
		</div>
	</SectionBody>
	<p class="hint" class:hidden={!showHint} aria-hidden={!showHint}>
		<Icon name="arrow-down" size={16} /> Role para ver
	</p>
</Section>

<style>
	.intro {
		display: grid;
		gap: var(--space-5);
		justify-items: start;
	}
	/* sem o olho: nome de ponta a ponta e resumo maior */
	.intro.expanded :global(h1) {
		font-size: clamp(3.25rem, 12.5vw, 13rem);
	}
	.intro.expanded :global(p) {
		max-width: none;
		font-size: var(--text-2xl);
		line-height: 1.25;
	}
	.intro.expanded :global(p:first-of-type) {
		font-size: var(--text-xl);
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
