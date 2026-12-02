<script lang="ts">
	import type { Snippet } from 'svelte';
	/** `label` é o nome acessível da seção; o título visível vem do conteúdo. */
	/** `last` reserva, no fim da seção, o espaço do rodapé que fica preso ao fim da página. */
	type Props = { id: string; label: string; last?: boolean; children: Snippet };
	let { id, label, last = false, children }: Props = $props();
</script>

<section {id} class:last aria-label={label} data-section={id} tabindex="-1">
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
	section.last {
		padding-bottom: calc(var(--size-footer) + var(--space-8));
	}
	@media (max-width: 899px) {
		/* tela estreita: menos respiro, para o conteúdo caber inteiro na parte visível da tela */
		section {
			padding-block: calc(var(--size-nav) + var(--space-4)) var(--space-8);
		}
		section.last {
			padding-bottom: calc(var(--size-footer) + var(--space-4));
		}
	}
</style>
