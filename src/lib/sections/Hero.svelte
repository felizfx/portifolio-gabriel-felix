<script lang="ts">
	import { site } from '../content/site';
	import { Button, Heading, Icon, Section, Text } from '../design-system/index';
	import { scroll } from '../state/scroll.svelte';
	import SectionBody from './SectionBody.svelte';

	let showHint = $derived(scroll.y < 40);
</script>

<Section id="inicio" label="Início">
	<SectionBody panel={false}>
		<Heading level={1}>{site.name}</Heading>
		<Text size="lg"><strong>{site.role}</strong></Text>
		<Text size="lg">{site.tagline}</Text>
		<div class="actions">
			<Button href="#trajetoria" size="lg">Ver trajetória</Button>
			<Button href="#contato" size="lg" variant="secondary">Contato</Button>
		</div>
	</SectionBody>
	<p class="hint" class:hidden={!showHint} aria-hidden={!showHint}>
		<Icon name="arrow-down" size={16} /> Role para ver
	</p>
</Section>

<style>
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
