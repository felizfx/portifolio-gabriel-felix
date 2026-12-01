<script lang="ts">
	import { EYE_PALETTE, EYE_ROWS } from './shapes/index';

	/** Olho estático em SVG, desenhado a partir da mesma grade da cena 3D. */
	let { blink = false }: { blink?: boolean } = $props();

	const width = EYE_ROWS[0].length;
	const height = EYE_ROWS.length;
	const cells = EYE_ROWS.flatMap((row, y) =>
		[...row].flatMap((char, x) => (EYE_PALETTE[char] ? [{ x, y, part: EYE_PALETTE[char].part }] : []))
	);
</script>

<svg viewBox="0 0 {width} {height}" class:blink aria-hidden="true" focusable="false">
	{#each cells as cell (`${cell.x}-${cell.y}`)}
		<rect x={cell.x + 0.04} y={cell.y + 0.04} width="0.92" height="0.92" rx="0.08" class={cell.part} />
	{/each}
	<rect class="lid" x="2" y="2" width={width - 4} height={height - 4} />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.frame {
		fill: var(--highlight);
	}
	.sclera {
		fill: var(--color-cream);
	}
	.iris {
		fill: var(--color-red-700);
	}
	.pupil {
		fill: var(--color-ink);
	}
	.glint {
		fill: var(--color-white);
	}
	.lid {
		fill: var(--highlight);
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
