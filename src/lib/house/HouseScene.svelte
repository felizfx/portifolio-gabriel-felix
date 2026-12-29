<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import type { SceneStatus } from '../scene/Scene.svelte';
	import { sceneQuality, supportsWebGL, type SceneQuality } from '../scene/quality';
	import { staticFade } from '../scene/static-fade';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';

	/** A casa em 3D, fixa atrás das paradas. Sem WebGL, ou se a cena falhar, a página vira texto. */
	let { status = $bindable('loading') }: { status?: SceneStatus } = $props();

	const FADE_MS = 240;
	// Prazo para a cena ficar pronta antes de a página virar texto. São 12 s porque a cena pode esperar
	// até 3 s pelas fontes antes de ficar pronta, além de baixar o pedaço grande do three.js; sem prazo,
	// um download parado ou um erro no laço de quadros deixaria a página em branco para sempre.
	const READY_DEADLINE_MS = 12_000;

	type CanvasProps = {
		quality: SceneQuality;
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
		oncut?: () => void;
	};
	let HouseCanvas = $state<Component<CanvasProps> | null>(null);
	let quality = $state<SceneQuality>(sceneQuality(0));

	// Com animações pausadas, a câmera salta de parada em parada com um fade.
	let staticIndex = $state(0);
	let fading = $state(false);

	$effect(() => {
		const next = staticFade({
			motionOn: motion.enabled,
			wanted: scroll.active,
			shown: staticIndex
		});
		staticIndex = next.shown;
		fading = next.fading;
		if (next.swapTo === null) return;
		const target = next.swapTo;
		const timer = setTimeout(() => {
			staticIndex = target;
			fading = false;
		}, FADE_MS);
		return () => clearTimeout(timer);
	});

	let sceneElement = $state<HTMLElement>();
	/** Andando, um salto para longe (um cômodo escolhido na lista) é um corte: a cena reaparece no destino. */
	function softenCut(): void {
		if (status !== 'ready') return;
		sceneElement?.animate({ opacity: [0, 1] }, { duration: FADE_MS, easing: 'ease-out' });
	}

	// O prazo só conta com a página visível: numa aba em segundo plano (um link aberto para depois) o
	// laço de quadros não roda, a cena não teria como ficar pronta e a pessoa acharia só o texto.
	// Ao voltar para a aba, o prazo recomeça inteiro. Sair de 'loading' ou desmontar cancela tudo.
	$effect(() => {
		if (status !== 'loading') return;
		let deadline: ReturnType<typeof setTimeout> | undefined;
		const restart = () => {
			clearTimeout(deadline);
			if (document.visibilityState !== 'visible') return;
			deadline = setTimeout(() => (status = 'fallback'), READY_DEADLINE_MS);
		};
		restart();
		document.addEventListener('visibilitychange', restart);
		return () => {
			clearTimeout(deadline);
			document.removeEventListener('visibilitychange', restart);
		};
	});

	onMount(() => {
		if (!supportsWebGL()) {
			status = 'fallback';
			return;
		}
		quality = sceneQuality(window.innerWidth);
		staticIndex = scroll.active;
		// three.js só é baixado aqui, depois do conteúdo
		import('./HouseCanvas.svelte')
			.then((module) => (HouseCanvas = module.default))
			.catch(() => (status = 'fallback'));
	});
</script>

{#if HouseCanvas && status !== 'fallback'}
	<div bind:this={sceneElement} class="scene" class:ready={status === 'ready'} class:fading aria-hidden="true">
		<!-- se o renderizador ou a cena falharem ao iniciar, a página segue como texto -->
		<svelte:boundary onerror={() => (status = 'fallback')}>
			<HouseCanvas
				{quality}
				{staticIndex}
				onready={() => (status = 'ready')}
				onlost={() => (status = 'fallback')}
				oncut={softenCut}
			/>
			{#snippet failed()}{/snippet}
		</svelte:boundary>
	</div>
{/if}

<style>
	.scene {
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		overflow: hidden;
		opacity: 0;
		transition: opacity var(--duration-base) var(--ease-out);
	}
	.scene.ready {
		opacity: 1;
	}
	.scene.ready.fading {
		opacity: 0;
	}
</style>
