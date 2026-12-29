<script lang="ts">
	import { onMount } from 'svelte';
	import { site } from '#lib/content/site.ts';
	import HouseScene from '#lib/house/HouseScene.svelte';
	import Hud from '#lib/house/Hud.svelte';
	import RoomsText from '#lib/house/RoomsText.svelte';
	import type { SceneStatus } from '#lib/scene/Scene.svelte';
	import { initMotion } from '#lib/state/motion.svelte.ts';
	import { trackScroll } from '#lib/state/scroll.svelte.ts';

	let status = $state<SceneStatus>('loading');

	onMount(() => {
		initMotion();
		const stopTracking = trackScroll();
		// Só depois de tudo dar certo: se algo acima falhar, o timer do <head> ainda mostra o texto.
		// A classe volta aqui para quem montou depois dos 6 s ou chegou por navegação interna.
		clearTimeout((window as Window & { casaSemApp?: number }).casaSemApp);
		document.documentElement.classList.add('casa-js');
		return () => {
			stopTracking();
			document.documentElement.classList.remove('casa-js');
		};
	});
</script>

<svelte:head>
	<title>A casa · {site.name}</title>
	<meta name="description" content={site.tagline} />
	<!-- antes da primeira pintura, para o texto não piscar antes do 3D; se o app não montar, o texto volta -->
	<script>
		document.documentElement.classList.add('casa-js');
		// animações pausadas (mesma regra de resolveMotion): as paradas já nascem com uma tela cada
		// cada leitura no seu try: sem armazenamento, a preferência do sistema continua valendo
		var motion = null;
		var reduzido = false;
		try {
			motion = localStorage.getItem('motion');
		} catch (error) {}
		try {
			reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
		} catch (error) {}
		if (motion === 'off' || (motion !== 'on' && reduzido)) {
			document.documentElement.classList.add('casa-pausada');
		}
		window.casaSemApp = setTimeout(function () {
			document.documentElement.classList.remove('casa-js');
		}, 6000);
	</script>
</svelte:head>

<HouseScene bind:status />
<Hud {status} />
<RoomsText {status} />
