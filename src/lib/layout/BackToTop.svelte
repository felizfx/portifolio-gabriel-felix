<script lang="ts">
	import { Button, Icon } from '../design-system/index';
	import { SECTIONS } from '../content/site';
	import { COUNCIL_STATION } from '../scene/stations';
	import { scroll } from '../state/scroll.svelte';

	// no conselho a tela inteira é palco (órbita e cartão): o botão sai para não cobrir nada
	let visible = $derived(scroll.active >= 2 && scroll.active !== COUNCIL_STATION);
	// na última tela o rodapé entra por baixo: o botão sobe e fica logo acima dele, sem cobri-lo
	let lifted = $derived(scroll.active === SECTIONS.length - 1);

	function focusTop() {
		// o foco acompanha o salto, para quem navega por teclado continuar do início
		document.getElementById('inicio')?.focus({ preventScroll: true });
	}
</script>

<div class="wrap" class:visible class:lifted inert={!visible}>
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
		transition:
			opacity var(--duration-base) var(--ease-out),
			transform var(--duration-slow) var(--ease-out);
	}
	.wrap.lifted {
		transform: translateY(calc(-1 * var(--size-footer)));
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
