<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * Faixa de texto sobre a cena 3D. Não é uma caixa fechada: tem uma barra de destaque
	 * à esquerda e um fundo que se desfaz para a direita, deixando o cenário aparecer.
	 */
	let { eyebrow, children }: { eyebrow?: string; children: Snippet } = $props();
</script>

<div class="panel">
	{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
	{@render children()}
</div>

<style>
	.panel {
		position: relative;
		display: grid;
		gap: var(--space-5);
		justify-items: start;
		padding: var(--space-6) var(--space-8) var(--space-6) var(--space-6);
		background: linear-gradient(
			90deg,
			color-mix(in srgb, var(--bg-deep) 88%, transparent) 0%,
			color-mix(in srgb, var(--bg-deep) 74%, transparent) 62%,
			transparent 100%
		);
	}
	/* barra de destaque em "pixels" */
	.panel::before {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: 4px;
		background: repeating-linear-gradient(to bottom, var(--accent) 0 12px, transparent 12px 16px);
	}
	.eyebrow {
		color: var(--highlight);
		font-size: var(--text-sm);
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	@media (max-width: 899px) {
		/* no celular o texto ocupa a largura toda: fundo uniforme, para ler bem */
		.panel {
			gap: var(--space-4);
			padding: var(--space-4) var(--space-5);
			background: color-mix(in srgb, var(--bg-deep) 86%, transparent);
		}
	}
</style>
