<script lang="ts">
	import { Button, Icon } from '../design-system/index';
	import { scroll } from '../state/scroll.svelte';

	let visible = $derived(scroll.active >= 2);

	function focusTop() {
		// o foco acompanha o salto, para quem navega por teclado continuar do início
		document.getElementById('inicio')?.focus({ preventScroll: true });
	}
</script>

<div class="wrap" class:visible inert={!visible}>
	<Button href="#inicio" variant="secondary" onclick={focusTop}>
		<Icon name="arrow-up" size={16} /> <span class="label">Voltar ao topo</span>
	</Button>
</div>

<style>
	.wrap {
		position: fixed;
		right: var(--space-4);
		bottom: var(--space-4);
		z-index: 40;
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--duration-base) var(--ease-out);
	}
	.wrap.visible {
		opacity: 1;
		pointer-events: auto;
	}
	@media (max-width: 899px) {
		/* no celular vira só a seta, para não cobrir o texto; o nome continua para leitores de tela */
		.label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.wrap :global(.btn) {
			width: var(--size-touch);
			padding: 0;
		}
	}
</style>
