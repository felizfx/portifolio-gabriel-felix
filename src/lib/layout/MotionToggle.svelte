<script lang="ts">
	import { motion, toggleMotion } from '../state/motion.svelte';

	let label = $derived(motion.enabled ? 'Pausar animações' : 'Retomar animações');
</script>

<!-- Botão em pixel art, como os cubos da cena: cantos em degrau, sombra dura e ícone feito de quadradinhos. -->
<button
	type="button"
	class="pixel"
	onclick={toggleMotion}
	title="Liga ou desliga o movimento da cena 3D. Sua escolha fica salva neste navegador."
>
	<svg viewBox="0 0 12 12" width="14" height="14" shape-rendering="crispEdges" aria-hidden="true">
		{#if motion.enabled}
			<rect x="1" y="0" width="4" height="12" />
			<rect x="7" y="0" width="4" height="12" />
		{:else}
			<rect x="1" y="0" width="3" height="12" />
			<rect x="4" y="2" width="3" height="8" />
			<rect x="7" y="4" width="3" height="4" />
		{/if}
	</svg>
	<span class="label">{label}</span>
</button>

<style>
	.pixel {
		--edge: 3px; /* tamanho do "pixel" da borda */
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
		height: 38px;
		margin: var(--edge) calc(var(--edge) * 2) calc(var(--edge) * 2) var(--edge);
		padding: 0 var(--space-3);
		border: 0;
		border-radius: 0;
		background: var(--bg-deep);
		color: var(--text);
		cursor: pointer;
		/* quatro faixas sem os cantos formam a borda em degrau; a última é a sombra dura */
		box-shadow:
			0 calc(var(--edge) * -1) 0 0 var(--accent),
			0 var(--edge) 0 0 var(--accent),
			calc(var(--edge) * -1) 0 0 0 var(--accent),
			var(--edge) 0 0 0 var(--accent),
			calc(var(--edge) * 2) calc(var(--edge) * 2) 0 0 var(--color-red-700);
		transition:
			background-color var(--duration-fast) var(--ease-out),
			color var(--duration-fast) var(--ease-out);
	}
	.pixel:hover {
		background: var(--accent);
		color: var(--accent-contrast);
	}
	/* ao apertar, o botão "afunda" sobre a sombra */
	.pixel:active {
		transform: translate(var(--edge), var(--edge));
		box-shadow:
			0 calc(var(--edge) * -1) 0 0 var(--accent),
			0 var(--edge) 0 0 var(--accent),
			calc(var(--edge) * -1) 0 0 0 var(--accent),
			var(--edge) 0 0 0 var(--accent),
			var(--edge) var(--edge) 0 0 var(--color-red-700);
	}
	.pixel:focus-visible {
		outline-offset: 6px;
		border-radius: 0;
	}
	svg {
		flex: none;
		fill: currentColor;
	}
	.label {
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		line-height: 1;
		text-transform: uppercase;
		white-space: nowrap;
	}
	@media (max-width: 1099px) {
		/* em tela estreita fica só o ícone; o nome continua disponível para leitores de tela */
		.pixel {
			justify-content: center;
			width: 38px;
			padding: 0;
		}
		.label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
	}
</style>
