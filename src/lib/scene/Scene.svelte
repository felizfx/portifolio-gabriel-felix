<script lang="ts" module>
	export type SceneStatus = 'loading' | 'ready' | 'fallback';
</script>

<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';
	import EyeFallback from './EyeFallback.svelte';
	import { sceneQuality, supportsWebGL, type SceneQuality } from './quality';

	/** Cena 3D fixa atrás da página. É decoração: o conteúdo nunca depende dela. */
	let { status = $bindable('loading') }: { status?: SceneStatus } = $props();

	const FADE_MS = 240;

	type CanvasProps = {
		quality: SceneQuality;
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
	};
	let SceneCanvas = $state<Component<CanvasProps> | null>(null);
	let quality = $state<SceneQuality>(sceneQuality(0));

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
		quality = sceneQuality(window.innerWidth);
		staticIndex = scroll.active;
		// three.js só é baixado aqui, depois do conteúdo
		import('./SceneCanvas.svelte')
			.then((module) => (SceneCanvas = module.default))
			.catch(() => (status = 'fallback'));
	});

	// no celular a forma fica atrás do texto: esmaece fora do início para não atrapalhar a leitura
	let dim = $derived(scroll.index + scroll.t > 0.35);
	let showFallbackEye = $derived(status !== 'ready' && scroll.active === 0);
</script>

<div class="scene" aria-hidden="true">
	{#if SceneCanvas && status !== 'fallback'}
		<div class="canvas" class:ready={status === 'ready'} class:fading class:dim>
			<SceneCanvas
				{quality}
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
		.fallback {
			top: 50%;
			left: 73%;
			width: min(36vw, 480px);
			transform: translate(-50%, -50%);
		}
	}
</style>
