<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button, Container, Heading, Text } from '#lib/design-system/index.ts';
	import EyeFallback from '#lib/scene/EyeFallback.svelte';

	let notFound = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{notFound ? 'Página não encontrada' : 'Algo deu errado'} · Gabriel Felix</title>
</svelte:head>

<main id="conteudo" class="page">
	<Container width="narrow">
		<div class="stack">
			<div class="eye"><EyeFallback /></div>
			<Heading level={1} size="xl">{notFound ? 'Página não encontrada' : 'Algo deu errado'}</Heading>
			<Text size="lg" muted>
				{notFound
					? 'O endereço que você abriu não existe aqui. O início tem tudo.'
					: 'Não foi possível abrir esta página. Tente de novo pelo início.'}
			</Text>
			<Button href={resolve('/')} size="lg">Voltar ao início</Button>
		</div>
	</Container>
</main>

<style>
	.page {
		display: grid;
		align-items: center;
		min-height: 100vh;
		background: var(--bg);
	}
	.stack {
		display: grid;
		gap: var(--space-5);
		justify-items: start;
	}
	.eye {
		width: min(60vw, 260px);
	}
</style>
