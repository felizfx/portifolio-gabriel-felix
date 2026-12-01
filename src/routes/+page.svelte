<script lang="ts">
	import { onMount } from 'svelte';
	import { site } from '#lib/content/site.ts';
	import BackToTop from '#lib/layout/BackToTop.svelte';
	import Footer from '#lib/layout/Footer.svelte';
	import NavBar from '#lib/layout/NavBar.svelte';
	import SceneStatusNote from '#lib/layout/SceneStatus.svelte';
	import ScrollProgress from '#lib/layout/ScrollProgress.svelte';
	import Scene, { type SceneStatus } from '#lib/scene/Scene.svelte';
	import About from '#lib/sections/About.svelte';
	import Contact from '#lib/sections/Contact.svelte';
	import Experience from '#lib/sections/Experience.svelte';
	import Hero from '#lib/sections/Hero.svelte';
	import Skills from '#lib/sections/Skills.svelte';
	import { initMotion } from '#lib/state/motion.svelte.ts';
	import { trackScroll } from '#lib/state/scroll.svelte.ts';

	let status = $state<SceneStatus>('loading');

	onMount(() => {
		initMotion();
		return trackScroll();
	});
</script>

<svelte:head>
	<title>{site.name} · {site.role}</title>
	<meta name="description" content="{site.name}, {site.role}. {site.tagline}" />
</svelte:head>

<ScrollProgress />
<NavBar />

<div class="backdrop"></div>
<Scene bind:status />

<main id="conteudo">
	<Hero />
	<About />
	<Experience />
	<Skills />
	<Contact />
</main>

<Footer />
<BackToTop />
<SceneStatusNote {status} />

<style>
	/* camadas: fundo (visível só sem a cena 3D) → cena 3D (fixa) → conteúdo */
	.backdrop {
		position: absolute;
		inset: 0;
		z-index: 0;
		background: linear-gradient(to bottom, var(--bg) 0, var(--bg) 55vh, var(--bg-deep) 150vh);
	}
	main {
		position: relative;
		z-index: 1;
	}
</style>
