<script lang="ts">
	import type { Snippet } from 'svelte';
	/** `label` é o nome acessível da seção; o título visível vem do conteúdo. */
	let { id, label, children }: { id: string; label: string; children: Snippet } = $props();
</script>

<section {id} aria-label={label} data-section={id} tabindex="-1">
	{@render children()}
</section>

<style>
	section {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 100vh;
		min-height: 100svh;
		padding-block: calc(var(--size-nav) + var(--space-8)) var(--space-16);
		outline: none;
		/* encaixa no topo da tela; a barra de navegação fica por cima do respiro da própria seção */
		scroll-snap-align: start;
		scroll-margin-top: calc(-1 * var(--size-nav));
	}
	@media (max-width: 899px) {
		/* em tela estreita o conteúdo começa do alto, em posição previsível, em vez de centralizado */
		section {
			justify-content: flex-start;
			padding-bottom: var(--space-12);
		}
	}
</style>
