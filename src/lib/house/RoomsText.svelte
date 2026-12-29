<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Container, Heading, Tag, Text } from '../design-system/index';
	import type { SceneStatus } from '../scene/Scene.svelte';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';
	import { placeAt, scrollFor, type Place, type SectionLayout } from './anchor';
	import ContactActions from './ContactActions.svelte';
	import { STOPS } from './content';
	import { LEG_SCREENS } from './path';

	/**
	 * O conteúdo de /casa em HTML, uma seção por parada do tour. Com a cena 3D, as seções são o trilho
	 * de rolagem da câmera e o texto fica só para o leitor de tela; sem ela (ou sem JavaScript), é a
	 * própria página.
	 */
	let { status }: { status: SceneStatus } = $props();

	let main: HTMLElement;
	/** Falso até o onMount da página ter lido a escolha de pausar e o navegador ter posto a rolagem no lugar. */
	let settled = $state(false);

	// ---- a pessoa não sai do lugar quando a altura das seções muda (janela, pausa, modo página) ----
	/** As seções como estavam na última vez em que `place` foi lido; null antes da primeira. */
	let layout: SectionLayout | null = null;
	let place: Place = { index: 0, t: 0 };
	/** A rolagem que nós mesmos pusemos: enquanto for ela, `place` não acumula arredondamentos. */
	let restoredY = NaN;

	/** As seções medidas até a linha em que uma âncora para, que no modo página fica abaixo do topo. */
	function measure(): SectionLayout {
		const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
		const rects = [...main.querySelectorAll('[data-section]')].map((section) =>
			section.getBoundingClientRect()
		);
		return {
			tops: rects.map((rect) => rect.top + window.scrollY - line),
			heights: rects.map((rect) => rect.height)
		};
	}

	const sameSizes = (a: number[], b: number[]) =>
		a.length === b.length && a.every((value, i) => Math.abs(value - b[i]) < 0.5);

	/** Com as seções como estavam, anota onde a pessoa está; se elas mudaram, devolve a pessoa ao lugar. */
	function keepPlace(event?: Event): void {
		const now = measure();
		const changed =
			layout !== null &&
			!(sameSizes(layout.tops, now.tops) && sameSizes(layout.heights, now.heights));
		layout = now;
		if (!changed) {
			if (Math.abs(window.scrollY - restoredY) < 1) return;
			restoredY = NaN;
			place = placeAt(window.scrollY, now);
			return;
		}
		window.scrollTo({ top: scrollFor(place, now), behavior: 'instant' });
		restoredY = window.scrollY;
		// `scroll` mede as seções no 'resize': pede outra medida já, senão a câmera sairia do cômodo
		if (event?.type !== 'resize') window.dispatchEvent(new Event('resize'));
	}

	/** Leva a pessoa ao começo de uma parada, com as seções já do tamanho novo. */
	function goTo(index: number): void {
		place = { index, t: 0 };
		layout = { tops: [], heights: [] };
		keepPlace();
	}

	onMount(() => {
		// sem 3D desde a abertura, as seções encolhem logo depois daqui: quem chegou por uma âncora volta a
		// ela; quem recarregou já tem a rolagem da página de texto, devolvida pelo navegador
		const start = measure();
		const target = STOPS.findIndex((stop) => location.hash === `#parada-${stop.id}`);
		const atAnchor = target >= 0 && Math.abs(start.tops[target] - window.scrollY) < 1;
		const timer = setTimeout(() => {
			settled = true;
			if (atAnchor && status === 'fallback') goTo(target);
			else keepPlace();
		});
		// na captura, para corrigir a rolagem antes de `scroll` medir as seções com a janela nova
		const early = { capture: true, passive: true };
		const onScroll = () => {
			if (settled) keepPlace();
		};
		const onResize = (event: Event) => {
			if (settled) keepPlace(event);
		};
		window.addEventListener('scroll', onScroll, early);
		window.addEventListener('resize', onResize, early);
		const observer = new ResizeObserver(onScroll);
		observer.observe(main);
		return () => {
			clearTimeout(timer);
			window.removeEventListener('scroll', onScroll, early);
			window.removeEventListener('resize', onResize, early);
			observer.disconnect();
			document.documentElement.classList.remove('casa-pausada');
		};
	});

	// Pausado, a câmera salta de parada em parada e cada uma volta a ter uma tela só. Quem abre a
	// página já pausada recebe a classe do script do <head>, antes de o navegador rolar até a âncora;
	// daqui em diante ela acompanha o botão. Pausar, religar ou virar página de texto leva ao começo da
	// parada que estava na tela.
	let wasFallback = false;
	$effect(() => {
		const paused = !motion.enabled;
		const fallback = status === 'fallback';
		const { classList } = document.documentElement;
		const textNow = fallback && !wasFallback;
		wasFallback = fallback;
		if (!settled) return;
		const toggled = classList.contains('casa-pausada') !== paused;
		if (!toggled && !textNow) return;
		untrack(() => {
			if (toggled) classList.toggle('casa-pausada', paused);
			// `scroll` ainda está com as medidas de antes da mudança
			goTo(scroll.active);
		});
	});
</script>

{#snippet tags(items: string[])}
	<ul class="tags">
		{#each items as item (item)}<li><Tag>{item}</Tag></li>{/each}
	</ul>
{/snippet}

<main bind:this={main} id="conteudo" class="rooms" class:fallback={status === 'fallback'}>
	{#each STOPS as stop, i (stop.id)}
		<section
			id="parada-{stop.id}"
			data-section
			aria-label={stop.label}
			style:--screens={LEG_SCREENS[i]}
			class:new-room={i > 0 && STOPS[i - 1].blocks.length > 0 && stop.room !== STOPS[i - 1].room}
		>
			{#if stop.blocks.length}
				<div class="content">
					<Container width="narrow">
						<div class="blocks">
							{#if stop.blocks[0].kind !== 'title'}
								<Heading level={2}>{stop.title}</Heading>
							{/if}

							{#each stop.blocks as block, j (j)}
								{#if block.kind === 'title'}
									<Heading level={stop.id === 'entrada' ? 1 : 2}>{block.text}</Heading>
								{:else if block.kind === 'heading'}
									<Heading level={3}>{block.text}</Heading>
								{:else if block.kind === 'lead' || block.kind === 'text'}
									<Text>{block.text}</Text>
								{:else if block.kind === 'note'}
									{#if block.text}<Text size="sm" muted>{block.text}</Text>{/if}
								{:else if block.kind === 'quote'}
									<blockquote class="quote"><Text>{block.text}</Text></blockquote>
								{:else if block.kind === 'stats'}
									<dl class="stats">
										{#each block.items as item (item.label)}
											<div class="stat">
												<dt>{item.label}</dt>
												<dd>{item.value}</dd>
											</div>
										{/each}
									</dl>
								{:else if block.kind === 'group'}
									<div class="group">
										<h3>{block.title}</h3>
										{@render tags(block.items)}
									</div>
								{:else if block.kind === 'steps'}
									<ol class="steps" start={block.start}>
										{#each block.items as item (item.title)}
											<li>
												<Heading level={3}>{item.title}</Heading>
												<Text>{item.text}</Text>
											</li>
										{/each}
									</ol>
								{:else if block.kind === 'card'}
									<div class="card">
										<Heading level={3}>{block.title}</Heading>
										<Text>{block.text}</Text>
										<Text size="sm" muted>{block.notes.join(' · ')}</Text>
									</div>
								{:else if block.kind === 'work'}
									<Text size="sm" muted>{[block.date, block.role].filter(Boolean).join(' · ')}</Text>
									{@render tags(block.materials)}
									{#if block.texts.length}
										<ul class="list">
											{#each block.texts as text (text)}<li>{text}</li>{/each}
										</ul>
									{/if}
								{/if}
							{/each}

							{#if stop.id === 'contato'}
								<div class="contact-actions"><ContactActions /></div>
							{/if}
						</div>
					</Container>
				</div>
			{/if}
		</section>
	{/each}
</main>

<style>
	/* ---- modo página: sem JavaScript ou sem a cena 3D ---- */
	.content {
		padding-block: var(--space-8);
	}
	.rooms {
		padding-block: var(--space-8);
	}
	.new-room {
		border-top: 1px solid var(--border);
	}
	.blocks {
		display: grid;
		gap: var(--space-4);
		justify-items: start;
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	.list,
	.steps {
		display: grid;
		gap: var(--space-2);
		max-width: 60ch;
		padding-left: var(--space-5);
	}
	.list {
		list-style: disc;
	}
	.steps {
		gap: var(--space-4);
		list-style: decimal;
	}
	.steps li {
		display: grid;
		gap: var(--space-1);
	}
	.quote {
		margin: 0;
		padding-left: var(--space-4);
		border-left: 2px solid var(--border-strong);
		font-style: italic;
	}
	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-4) var(--space-10);
		margin: 0;
	}
	/* o valor aparece em cima; na leitura continua rótulo → valor */
	.stat {
		display: flex;
		flex-direction: column-reverse;
	}
	dt {
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	dd {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-xl);
		font-weight: 700;
		line-height: var(--leading-tight);
	}
	.group,
	.card {
		display: grid;
		gap: var(--space-2);
	}
	.group h3 {
		color: var(--text-muted);
		font-size: var(--text-sm);
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	/* ---- modo trilho: cada parada tem a altura do trecho até a seguinte (LEG_SCREENS) e o texto fica só para o leitor de tela ---- */
	/* sem NavBar aqui: a âncora para exatamente no topo da parada, de onde sai a posição da câmera */
	:global(html.casa-js:has(.rooms:not(.fallback))) {
		scroll-padding-top: 0;
		/* a câmera segue a rolagem: rolar suave até uma âncora distante seria voar pela casa inteira */
		scroll-behavior: auto;
	}
	:global(html.casa-js) .rooms:not(.fallback) {
		padding-block: 0;
	}
	/* invisíveis, os controles também saem da ordem do Tab; o endereço segue escrito nos blocos */
	:global(html.casa-js) .rooms:not(.fallback) .contact-actions {
		visibility: hidden;
	}
	:global(html.casa-js) .rooms:not(.fallback) section {
		position: relative;
		min-height: calc(var(--screens, 1) * 100svh);
		border: 0;
	}
	:global(html.casa-js.casa-pausada) .rooms:not(.fallback) section {
		min-height: 100svh;
	}
	/* mesmo recorte do design-system/VisuallyHidden (display: none esconderia também do leitor) */
	:global(html.casa-js) .rooms:not(.fallback) .content {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
</style>
