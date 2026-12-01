<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Card, Container } from '../design-system/index';

	/**
	 * Coluna de texto de uma seção. No desktop ocupa a esquerda (a cena 3D fica à direita);
	 * no celular fica abaixo da cena. `panel` põe o texto sobre uma superfície, para ler bem
	 * por cima do cenário.
	 */
	let { panel = true, children }: { panel?: boolean; children: Snippet } = $props();
</script>

<Container>
	<div class="body">
		{#if panel}
			<Card>
				<div class="stack">{@render children()}</div>
			</Card>
		{:else}
			<div class="stack plain">{@render children()}</div>
		{/if}
	</div>
</Container>

<style>
	.body {
		margin-top: 30svh;
	}
	.stack {
		display: grid;
		gap: var(--space-5);
		justify-items: start;
	}
	.plain {
		text-shadow: 0 2px 18px color-mix(in srgb, var(--color-red-900) 55%, transparent);
	}
	@media (min-width: 900px) {
		.body {
			margin-top: 0;
			max-width: 38%;
		}
	}
</style>
