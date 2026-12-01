<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Container, Panel } from '../design-system/index';

	/**
	 * Coluna de texto de uma seção. No desktop ocupa a esquerda (a cena 3D fica à direita);
	 * no celular fica abaixo da cena. `panel` põe o texto sobre uma faixa, para ler bem
	 * por cima do cenário; `eyebrow` é o rótulo pequeno acima do título; `wide` faz o texto
	 * ocupar a largura toda (para quando não há nada da cena ao lado).
	 */
	type Props = { panel?: boolean; eyebrow?: string; wide?: boolean; children: Snippet };
	let { panel = true, eyebrow, wide = false, children }: Props = $props();
</script>

<Container>
	<div class="body" class:wide>
		{#if panel}
			<Panel {eyebrow}>{@render children()}</Panel>
		{:else}
			<div class="plain">{@render children()}</div>
		{/if}
	</div>
</Container>

<style>
	/* no celular a cena 3D ocupa a faixa de cima da tela; o texto começa logo abaixo dela */
	.body {
		margin-top: 24svh;
	}
	.plain {
		display: grid;
		gap: var(--space-5);
		justify-items: start;
		text-shadow: 0 2px 18px color-mix(in srgb, var(--color-red-900) 55%, transparent);
	}
	.body.wide {
		margin-top: 0;
	}
	@media (min-width: 900px) {
		.body {
			margin-top: 0;
			max-width: 50%;
		}
		.plain {
			max-width: 80%;
		}
		.body.wide,
		.wide .plain {
			max-width: none;
		}
	}
</style>
