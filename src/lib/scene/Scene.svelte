<script lang="ts" module>
	export type SceneStatus = 'loading' | 'ready' | 'fallback';
</script>

<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';
	import EyeFallback from './EyeFallback.svelte';
	import { maxPixelRatio, supportsWebGL } from './quality';

	/** Cena 3D fixa atrás da página. É decoração: o conteúdo nunca depende dela. */
	let { status = $bindable('loading') }: { status?: SceneStatus } = $props();

	const FADE_MS = 240;

	type CanvasProps = {
		maxDpr: number;
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
	};
	let SceneCanvas = $state<Component<CanvasProps> | null>(null);
	let maxDpr = $state(1);

	// Com animações pausadas, a forma troca com fade quando a seção muda.
	let staticIndex = $state(0);
	let fading = $state(false);

	$effect(() => {
		const wanted = scroll.active;
		if (motion.enabled) {
			staticIndex = wanted;
			fading = false;
			return;
		}
		if (wanted === staticIndex) return;
		fading = true;
		const timer = setTimeout(() => {
			staticIndex = wanted;
			fading = false;
		}, FADE_MS);
		return () => clearTimeout(timer);
	});

	onMount(() => {
		if (!supportsWebGL()) {
			status = 'fallback';
			return;
		}
		maxDpr = maxPixelRatio(window.innerWidth);
		staticIndex = scroll.active;
		// three.js só é baixado aqui, depois do conteúdo
		import('./SceneCanvas.svelte')
			.then((module) => (SceneCanvas = module.default))
			.catch(() => (status = 'fallback'));
	});

	// no celular a forma fica atrás do texto: esmaece fora do início para não atrapalhar a leitura
	let dim = $derived(scroll.index + scroll.t > 0.35);
	// a sombra atrás do olho só existe no início, onde o fundo é vermelho como a moldura
	let haloOpacity = $derived(Math.max(0, 1 - (scroll.index + scroll.t) * 2.5) * 0.55);
	let showFallbackEye = $derived(status !== 'ready' && scroll.active === 0);
</script>

<div class="scene" aria-hidden="true">
	<div class="halo" style:opacity={haloOpacity}></div>
	{#if SceneCanvas && status !== 'fallback'}
		<div class="canvas" class:ready={status === 'ready'} class:fading class:dim>
			<SceneCanvas
				{maxDpr}
				{staticIndex}
				onready={() => (status = 'ready')}
				onlost={() => (status = 'fallback')}
			/>
		</div>
	{/if}
	<div class="fallback" class:visible={showFallbackEye} class:waiting={status === 'loading'}>
		<EyeFallback blink={status === 'fallback' && motion.enabled} />
	</div>
</div>

<style>
	.scene {
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		overflow: hidden;
	}
	/* sombra suave atrás da forma: destaca a moldura vermelha do fundo vermelho */
	.halo {
		position: absolute;
		top: 30%;
		left: 50%;
		width: min(120vw, 640px);
		aspect-ratio: 3 / 2;
		border-radius: 50%;
		background: radial-gradient(closest-side, var(--bg-deep), transparent);
		transform: translate(-50%, -50%);
	}
	.canvas {
		position: absolute;
		inset: 0;
		opacity: 0;
		transition: opacity var(--duration-base) var(--ease-out);
	}
	.canvas.ready {
		opacity: 1;
	}
	.canvas.ready.dim {
		opacity: 0.6;
	}
	.canvas.ready.fading {
		opacity: 0;
	}
	.fallback {
		position: absolute;
		top: 16%;
		left: 50%;
		width: min(70vw, 300px);
		opacity: 0;
		transform: translateX(-50%);
		transition: opacity var(--duration-base) var(--ease-out);
	}
	.fallback.visible {
		opacity: 1;
	}
	.fallback.visible.waiting {
		opacity: 0.35;
	}
	@media (min-width: 900px) {
		.canvas.ready.dim {
			opacity: 1;
		}
		.halo {
			top: 50%;
			left: 73%;
			width: min(58vw, 900px);
		}
		.fallback {
			top: 50%;
			left: 73%;
			width: min(36vw, 480px);
			transform: translate(-50%, -50%);
		}
	}
</style>
