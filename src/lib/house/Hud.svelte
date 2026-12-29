<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { Icon, Link } from '../design-system/index';
	import MotionToggle from '../layout/MotionToggle.svelte';
	import type { SceneStatus } from '../scene/Scene.svelte';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';
	import ContactActions from './ContactActions.svelte';
	import { STOPS } from './content';
	import {
		currentRoom,
		entryOfRoom,
		listedRooms,
		roomAtProgress,
		roomEntries,
		sectionAtLine
	} from './hud';

	/**
	 * Interface fixa por cima da casa: volta ao site, pausa, cômodos, avisos e, na última parada,
	 * os contatos. Tudo fica nas bordas: o meio da tela é das paredes.
	 */
	let { status }: { status: SceneStatus } = $props();

	const allRooms = roomEntries(STOPS);
	const readable = listedRooms(allRooms, STOPS);
	let rooms = $derived(status === 'fallback' ? readable : allRooms);

	// No modo página as seções têm a altura do texto, menores que a tela: o ponto a 40% de
	// `scroll.active` cairia no cômodo seguinte. Vale a seção que chegou onde a âncora para.
	let pageStop = $state(0);
	$effect(() => {
		if (status !== 'fallback') return;
		void scroll.y;
		// no fim da rolagem a última seção é curta e não chega ao topo: vale ela
		if (scroll.page >= 0.999) {
			pageStop = STOPS.length - 1;
			return;
		}
		const sections = document.querySelectorAll<HTMLElement>('[data-section]');
		const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
		pageStop = sectionAtLine(
			[...sections].map((section) => section.getBoundingClientRect().top),
			line
		);
	});

	// A medida da mesma caixa em que a cena é desenhada (sem a barra de rolagem): com outra
	// proporção o percurso seria refeito a cada vez que a cena e esta interface o consultassem.
	let width = $state(0);
	let height = $state(0);

	// sem JavaScript não há cena para esperar nem movimento para pausar
	let mounted = $state(false);
	onMount(() => (mounted = true));

	// Com a cena em movimento vale onde a câmera está; pausada, ela salta de parada em parada.
	let current = $derived.by(() => {
		// antes de montar (ou sem JavaScript) a página é de texto: a vez é do primeiro cômodo com texto
		if (!mounted) return rooms.indexOf(readable[0]);
		if (status === 'fallback') return currentRoom(rooms, pageStop);
		if (!motion.enabled) return currentRoom(rooms, scroll.active);
		return entryOfRoom(rooms, STOPS, roomAtProgress(scroll.index + scroll.t, width / height));
	});

	let dismissed = $state(false);

	let showHint = $derived(status === 'ready' && scroll.y < 40);
	let showContacts = $derived(status === 'ready' && scroll.active === STOPS.length - 1);
</script>

<div class="frame" aria-hidden="true" bind:clientWidth={width} bind:clientHeight={height}></div>

<div class="back piece">
	<Link href={resolve('/')}><Icon name="arrow-up" size={16} /> Voltar ao site</Link>
</div>

{#if mounted && status !== 'fallback'}
	<div class="tool"><MotionToggle /></div>
{/if}

<div class="house-dock">
	<div class="slot">
		{#if mounted && status === 'loading'}
			<p class="note piece" role="status">Abrindo a casa…</p>
		{:else if status === 'fallback' && !dismissed}
			<p class="note piece" role="status">
				Não foi possível abrir o tour 3D. O conteúdo está todo aqui.
				<button type="button" onclick={() => (dismissed = true)} aria-label="Dispensar aviso">
					<Icon name="close" size={14} />
				</button>
			</p>
		{:else if showHint}
			<p class="note hint piece" class:moving={motion.enabled}>
				<Icon name="arrow-down" size={16} /> Role para andar
			</p>
		{/if}

		{#if status !== 'fallback'}
			<div class="contacts piece" class:shown={showContacts} inert={!showContacts}>
				<ContactActions />
			</div>
		{/if}
	</div>

	<!-- sobre a cena, o trilho: só quadradinhos, para não cobrir o que está nas paredes -->
	<nav class="piece" class:rail={status !== 'fallback'} aria-label="Cômodos">
		<!-- quando os links são só quadradinhos, o nome do cômodo atual vem escrito aqui -->
		<p class="current" aria-hidden="true">{rooms[current].label}</p>
		<ol>
			{#each rooms as entry, i (entry.href)}
				<li class:empty={!readable.includes(entry)}>
					<a
						href={entry.href}
						class:passed={i <= current}
						aria-current={i === current ? 'true' : undefined}
					>
						<span class="dot" aria-hidden="true"></span>
						<span class="label">{entry.label}</span>
					</a>
				</li>
			{/each}
		</ol>
	</nav>
</div>

<style>
	/* fundo das peças: legível sobre a parede vinho, o creme e o céu claro */
	.piece {
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--scrim);
		backdrop-filter: blur(8px);
	}
	/* invisível, só para medir a tela */
	.frame {
		position: fixed;
		inset: 0;
		visibility: hidden;
		pointer-events: none;
	}
	.back {
		position: fixed;
		top: var(--space-3);
		left: var(--space-3);
		z-index: 40;
		display: flex;
		font-size: var(--text-sm);
	}
	.back :global(a) {
		min-height: var(--size-touch);
		padding-inline: var(--space-3);
		text-decoration: none;
	}
	.back :global(a:hover) {
		text-decoration: underline;
	}
	/* a seta para cima do design system, virada para a esquerda */
	.back :global(svg) {
		transform: rotate(-90deg);
	}
	.tool {
		position: fixed;
		top: var(--space-3);
		right: var(--space-3);
		z-index: 40;
		display: flex;
	}
	/* o botão do site tem 38 px; aqui ele precisa do alvo de toque mínimo */
	.tool :global(.pixel) {
		height: var(--size-touch);
	}
	@media (max-width: 1099px) {
		.tool :global(.pixel) {
			width: var(--size-touch);
		}
	}

	/* a base da tela: aviso ou dica, contatos e, em tela estreita, os cômodos, empilhados */
	.house-dock {
		position: fixed;
		right: var(--space-1);
		bottom: calc(var(--space-3) + env(safe-area-inset-bottom));
		left: var(--space-1);
		z-index: 40;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		pointer-events: none;
	}
	.house-dock .piece {
		pointer-events: auto;
	}
	/* dica e contatos nunca aparecem juntos: dividem o mesmo lugar */
	.slot {
		display: grid;
		justify-items: center;
		align-items: end;
	}
	.slot > * {
		grid-area: 1 / 1;
	}
	.note {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		max-width: 24rem;
		padding: var(--space-2) var(--space-3);
		font-size: var(--text-sm);
	}
	.note button {
		display: grid;
		place-items: center;
		flex: none;
		width: var(--size-touch);
		height: var(--size-touch);
		border: 0;
		border-radius: var(--radius-sm);
		background: transparent;
		cursor: pointer;
	}
	.note button:hover {
		background: var(--surface);
	}
	/* embaixo, o aviso de "copiado" cobriria os botões e os cômodos: nesta página ele sai no alto */
	:global(html:has(.house-dock) .region) {
		top: var(--space-16);
		bottom: auto;
	}
	.contacts {
		max-width: 100%;
		padding: var(--space-3);
		visibility: hidden;
	}
	.contacts.shown {
		visibility: visible;
	}
	.contacts :global(.actions) {
		justify-content: center;
	}

	nav {
		padding: var(--space-1) 0;
	}
	.current {
		padding-top: var(--space-1);
		font-size: var(--text-sm);
		font-weight: 600;
		line-height: 1;
		text-align: center;
	}
	/* sem JavaScript a página também é de texto: a fachada não tem o que mostrar */
	:global(html:not(.casa-js)) li.empty {
		display: none;
	}
	ol {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, var(--size-touch));
	}
	a {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		min-height: var(--size-touch);
		color: var(--text-muted);
		font-size: var(--text-sm);
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
		text-decoration: none;
		transition: color var(--duration-fast) var(--ease-out);
	}
	/* o quadradinho mora numa caixa de tamanho fixo, para nada pular quando ele cresce */
	.dot {
		position: relative;
		flex: none;
		width: 16px;
		height: 16px;
	}
	.dot::before {
		content: '';
		position: absolute;
		inset: 4px;
		background: var(--highlight);
		transition:
			inset var(--duration-base) var(--ease-out),
			background-color var(--duration-base) var(--ease-out);
	}
	a.passed .dot::before,
	a:hover .dot::before {
		background: var(--accent);
	}
	a:hover,
	a[aria-current='true'] {
		color: var(--text);
	}
	a[aria-current='true'] .dot::before {
		inset: 0;
		box-shadow: 3px 3px 0 var(--color-red-700);
	}

	/* modo página (ou sem JavaScript): o fim do texto não fica atrás do aviso nem da fila */
	:global(main.rooms.fallback),
	:global(html:not(.casa-js) main.rooms) {
		padding-bottom: 8rem;
	}

	@media (max-width: 899px) {
		.label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
	}
	@media (min-width: 900px) {
		/* com espaço, os cômodos viram uma coluna na lateral direita */
		nav {
			position: fixed;
			top: 50%;
			right: var(--space-3);
			padding: var(--space-2) var(--space-3);
			transform: translateY(-50%);
		}
		.current {
			display: none;
		}
		ol {
			grid-auto-flow: row;
			grid-auto-columns: auto;
		}
		a {
			justify-content: flex-start;
		}
		/* linha tracejada ligando os quadradinhos, como o trilho da home */
		li + li a::before {
			content: '';
			position: absolute;
			bottom: calc(50% + 10px);
			left: 7px;
			width: 2px;
			height: calc(100% - 20px);
			background: repeating-linear-gradient(to bottom, var(--border-strong) 0 6px, transparent 6px 12px);
		}
		/* sem a fachada, a linha acima da primeira entrada visível não liga a nada */
		:global(html:not(.casa-js)) li.empty + li a::before {
			display: none;
		}
	}
	/* sobre a cena, em tela larga: o nome do atual vira uma legenda na base, como na tela estreita,
	   e a coluna encolhe para um trilho. Sem cena (ou sem JavaScript) os nomes ficam à vista. */
	@media (min-width: 900px) {
		/* a moldura sai do nav: com o desfoque nele, o trilho não poderia se fixar à tela */
		:global(html.casa-js) nav.rail {
			position: static;
			padding: 0;
			border: 0;
			background: none;
			backdrop-filter: none;
			transform: none;
		}
		:global(html.casa-js) nav.rail .current,
		:global(html.casa-js) nav.rail ol {
			border: 1px solid var(--border);
			border-radius: var(--radius-md);
			background: var(--scrim);
			backdrop-filter: blur(8px);
		}
		:global(html.casa-js) nav.rail .current {
			display: block;
			padding: var(--space-2) var(--space-3);
		}
		:global(html.casa-js) nav.rail ol {
			/* no canto de baixo: no meio da lateral passa o texto das paredes largas */
			position: fixed;
			right: var(--space-1);
			bottom: var(--space-3);
			grid-auto-columns: var(--size-touch);
		}
		:global(html.casa-js) nav.rail a {
			justify-content: center;
			width: var(--size-touch);
		}
		:global(html.casa-js) nav.rail li + li a::before {
			left: calc(50% - 1px);
		}
		/* o nome continua para o leitor de tela e só aparece ao passar o mouse ou focar */
		:global(html.casa-js) nav.rail .label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		:global(html.casa-js) nav.rail a:hover .label,
		:global(html.casa-js) nav.rail a:focus-visible .label {
			right: calc(100% + var(--space-2));
			width: auto;
			height: auto;
			padding: var(--space-2) var(--space-3);
			border: 1px solid var(--border);
			border-radius: var(--radius-sm);
			background: var(--scrim);
			color: var(--text);
			clip-path: none;
		}
	}
	@media (min-width: 900px) and (max-width: 1099px) {
		/* modo página em tela média: o texto abre espaço para a coluna */
		:global(main.rooms.fallback),
		:global(html:not(.casa-js) main.rooms) {
			padding-inline: 10rem;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.hint.moving :global(svg) {
			animation: nudge 1.6s var(--ease-out) infinite;
		}
	}
	@keyframes nudge {
		50% {
			transform: translateY(4px);
		}
	}
</style>
