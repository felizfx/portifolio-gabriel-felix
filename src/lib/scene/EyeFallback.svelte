<script lang="ts">
	import { EYE_CELLS, EYE_SIZE } from './shapes/index';

	/** Olho estático em SVG, desenhado a partir das mesmas células da cena 3D. */
	let { blink = false }: { blink?: boolean } = $props();

	const { width, height } = EYE_SIZE;
	const halfW = (width - 1) / 2;
	const halfH = (height - 1) / 2;
</script>

<svg viewBox="0 0 {width} {height}" class:blink aria-hidden="true" focusable="false">
	{#each EYE_CELLS as cell (`${cell.x},${cell.y}`)}
		<rect x={cell.x + halfW + 0.03} y={halfH - cell.y + 0.03} width="0.94" height="0.94" rx="0.1" fill={cell.color} />
	{/each}
	<rect class="lid" x="3" y="3" width={width - 6} height={height - 6} rx="5" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		filter: drop-shadow(0 0.6rem 1.2rem color-mix(in srgb, var(--color-ink) 45%, transparent));
	}
	.lid {
		fill: var(--bg);
		transform-box: fill-box;
		transform-origin: center;
		transform: scaleY(0);
	}
	.blink .lid {
		animation: blink 4.5s infinite;
	}
	@keyframes blink {
		0%,
		94%,
		100% {
			transform: scaleY(0);
		}
		97% {
			transform: scaleY(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.blink .lid {
			animation: none;
		}
	}
</style>
