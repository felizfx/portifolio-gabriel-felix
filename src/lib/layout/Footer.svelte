<script lang="ts">
	import { resolve } from '$app/paths';
	import { SECTIONS, site } from '../content/site';
	import { Link } from '../design-system/index';
	import { scroll } from '../state/scroll.svelte';

	let shown = $derived(scroll.active === SECTIONS.length - 1);
</script>

<!-- Preso à base da janela, e não à página: entra quando a última seção chega e nunca rola
     junto com o conteúdo (a seção reserva o espaço dele com --size-footer). -->
<footer class:shown inert={!shown}>
	<div class="row">
		<span>© {new Date().getFullYear()} {site.name}</span>
		<span class="made">Feito com Svelte e Three.js</span>
		<Link href={resolve('/design-system')}>Design system</Link>
	</div>
</footer>

<style>
	footer {
		position: fixed;
		inset: auto 0 0 0;
		z-index: 45;
		display: flex;
		align-items: center;
		min-height: var(--size-footer);
		padding-inline: var(--space-4);
		background: var(--scrim);
		border-top: 1px solid var(--border);
		color: var(--text-muted);
		font-size: var(--text-sm);
		backdrop-filter: blur(12px);
		transform: translateY(100%);
		transition: transform var(--duration-slow) var(--ease-out);
	}
	footer.shown {
		transform: none;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2) var(--space-4);
		width: 100%;
	}
	@media (max-width: 899px) {
		/* tela estreita: os três itens não cabem numa linha, então empilham centralizados */
		.row {
			justify-content: center;
			gap: 0 var(--space-4);
			padding-block: var(--space-2);
		}
		.made {
			order: 3;
			width: 100%;
			text-align: center;
		}
	}
	@media (min-width: 900px) {
		footer {
			padding-inline: var(--space-8);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		footer {
			transition: none;
		}
	}
</style>
