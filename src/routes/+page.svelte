<script lang="ts">
	import { onMount } from 'svelte';
	import { Container, Heading, Section, Text } from '#lib/design-system/index.ts';
	import Scene from '#lib/scene/Scene.svelte';
	import { initMotion } from '#lib/state/motion.svelte.ts';
	import { trackScroll } from '#lib/state/scroll.svelte.ts';

	onMount(() => {
		initMotion();
		return trackScroll();
	});
</script>

<svelte:head>
	<title>Gabriel Felix · Engenheiro de Software</title>
</svelte:head>

<div class="backdrop"></div>
<Scene />

<main id="conteudo">
	<Section id="inicio" label="Início">
		<Container>
			<div class="copy">
				<Heading level={1}>Gabriel Felix</Heading>
				<Text size="lg">Engenheiro de Software</Text>
			</div>
		</Container>
	</Section>
	<Section id="sobre" label="Sobre">
		<Container>
			<div class="copy">
				<Heading level={2}>Sobre</Heading>
				<Text size="lg" muted>Conteúdo provisório.</Text>
			</div>
		</Container>
	</Section>
	<Section id="trajetoria" label="Trajetória">
		<Container>
			<div class="copy">
				<Heading level={2}>Trajetória</Heading>
				<Text size="lg" muted>Conteúdo provisório.</Text>
			</div>
		</Container>
	</Section>
	<Section id="skills" label="Skills">
		<Container>
			<div class="copy">
				<Heading level={2}>Skills</Heading>
				<Text size="lg" muted>Conteúdo provisório.</Text>
			</div>
		</Container>
	</Section>
	<Section id="contato" label="Contato">
		<Container>
			<div class="copy">
				<Heading level={2}>Contato</Heading>
				<Text size="lg" muted>Conteúdo provisório.</Text>
			</div>
		</Container>
	</Section>
</main>

<style>
	/* camadas: fundo (rola com a página) → cena 3D (fixa) → conteúdo */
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
	.copy {
		display: grid;
		gap: var(--space-4);
	}
	@media (min-width: 900px) {
		.copy {
			max-width: 46%;
		}
	}
</style>
