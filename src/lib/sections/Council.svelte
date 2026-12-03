<script lang="ts">
	import { onMount } from 'svelte';
	import { council } from '../content/council';
	import { Container, Heading, Icon, Section, Tag } from '../design-system/index';
	import { councilStage } from '../scene/council-bridge.svelte';
	import { COUNCIL_PALETTE, COUNCIL_SPRITES } from '../scene/shapes/council';
	import { motion } from '../state/motion.svelte';

	/**
	 * Seção do Conselho. Com a cena 3D ligada, os membros giram em volta do olho e cada botão
	 * daqui fica preso em cima do seu membro (a cena informa a posição a cada quadro). Clicar num
	 * membro traz ele para a frente e abre o detalhe logo abaixo. Sem a cena, ou com as animações
	 * pausadas, os mesmos botões viram uma fileira com o desenho em pixel art.
	 * A explicação completa fica num painel que abre a partir do canto da tela.
	 */
	let orbiting = $derived(councilStage.live && motion.enabled);
	let member = $derived(councilStage.selected >= 0 ? council.members[councilStage.selected] : null);
	let howOpen = $state(false);

	let ring = $state<HTMLElement>();
	let detail = $state<HTMLElement>();
	const items: HTMLElement[] = [];

	function choose(index: number) {
		councilStage.selected = councilStage.selected === index ? -1 : index;
		if (councilStage.selected >= 0) howOpen = false;
	}

	function toggleHow() {
		howOpen = !howOpen;
		if (howOpen) councilStage.selected = -1;
	}

	/** Só o mouse segura o giro: no toque não existe "sair de cima". */
	function hover(event: PointerEvent, on: boolean) {
		if (event.pointerType === 'mouse') councilStage.hold = on;
	}

	let how = $state<HTMLElement>();

	/** Clicar fora do painel "Como funciona" ou do detalhe de um membro fecha o que estiver aberto. */
	function onWindowClick(event: MouseEvent) {
		// composedPath guarda o caminho do clique mesmo se o botão clicado já saiu da página
		const path = event.composedPath();
		if (howOpen && how && !path.includes(how)) howOpen = false;
		if (councilStage.selected < 0) return;
		// cliques no próprio detalhe ou num membro (que já troca a escolha sozinho) não contam como "fora"
		const inside = path.some((node) => node === detail || (node instanceof Element && node.classList.contains('member')));
		if (!inside) councilStage.selected = -1;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		howOpen = false;
		councilStage.selected = -1;
	}

	const cells = (rows: string[]) =>
		rows.flatMap((row, y) => [...row].flatMap((char, x) => (COUNCIL_PALETTE[char] ? [{ x, y, color: COUNCIL_PALETTE[char] }] : [])));

	onMount(() => {
		let frame = 0;
		const tick = () => {
			frame = requestAnimationFrame(tick);
			if (!ring || !councilStage.live || !motion.enabled) return;
			const presence = councilStage.presence;
			const shown = presence > 0.5;
			ring.style.opacity = String(presence);
			ring.style.visibility = shown ? 'visible' : 'hidden';
			councilStage.spots.forEach((spot, i) => {
				const item = items[i];
				if (!item) return;
				item.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
				item.style.setProperty('--size', `${spot.size}px`);
				item.style.zIndex = spot.front ? '2' : '1';
				// quem passa por trás do olho leva o nome em cima, para não cobri-lo
				item.dataset.side = spot.front ? 'front' : 'back';
			});
			// o detalhe abre logo abaixo do membro escolhido, sem sair da tela
			const chosen = councilStage.selected;
			if (detail && chosen >= 0) {
				const spot = councilStage.spots[chosen];
				const half = detail.offsetWidth / 2;
				const x = Math.min(Math.max(spot.x, half + 16), window.innerWidth - half - 16);
				detail.style.left = `${x}px`;
				detail.style.top = `${spot.y + spot.size / 2 + 12}px`;
				detail.style.opacity = String(presence);
				detail.style.visibility = shown ? 'visible' : 'hidden';
			}
		};
		frame = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(frame);
			councilStage.hold = false;
		};
	});

	// ao voltar para a fileira parada, limpa o que o giro escreveu nos elementos
	$effect(() => {
		if (orbiting) return;
		if (ring) ring.style.opacity = ring.style.visibility = '';
		detail?.removeAttribute('style');
		for (const item of items) {
			item?.removeAttribute('style');
			item?.removeAttribute('data-side');
		}
	});
</script>

<svelte:window onkeydown={onKeydown} onclick={onWindowClick} />

<Section id="conselho" label={council.title}>
	<Container>
		<div class="stage" class:orbiting>
			<header class="intro">
				<p class="eyebrow">{council.eyebrow}</p>
				<Heading level={2}>{council.title}</Heading>
				<p class="lead">{council.lead}</p>
				<p class="hint">{council.hint}</p>
			</header>

			<ul class="ring" bind:this={ring} aria-label="Membros do conselho">
				{#each council.members as person, index (person.id)}
					<li bind:this={items[index]}>
						<button
							type="button"
							class="member"
							class:active={councilStage.selected === index}
							aria-expanded={councilStage.selected === index}
							aria-controls="conselho-detalhe"
							onclick={() => choose(index)}
							onpointerenter={(event) => hover(event, true)}
							onpointerleave={(event) => hover(event, false)}
						>
							<svg class="icon" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">
								{#each cells(COUNCIL_SPRITES[person.id]) as cell (`${cell.x},${cell.y}`)}
									<rect x={cell.x} y={cell.y} width="1" height="1" fill={cell.color} />
								{/each}
							</svg>
							<span class="name">{person.name}</span>
						</button>
					</li>
				{/each}
			</ul>

			<div id="conselho-detalhe" class="slot" aria-live="polite">
				{#if member}
					{#key member.id}
						<div class="detail box" bind:this={detail}>
							<p class="who">
								<strong>{member.name}</strong>
								<Tag>{member.model}</Tag>
								<button type="button" class="close" onclick={() => (councilStage.selected = -1)} aria-label="Fechar">
									<Icon name="close" size={16} />
								</button>
							</p>
							<p>{member.looksAt}</p>
							<p class="power">
								<span class="key">Poder</span>
								{member.power}{#if member.powerNote}<span class="note"> ({member.powerNote})</span>{/if}
							</p>
						</div>
					{/key}
				{/if}
			</div>
		</div>
	</Container>

	<!-- no canto da tela: um botão pequeno que se abre no painel com a explicação completa -->
	<div class="how" class:open={howOpen} bind:this={how}>
		{#if howOpen}
			<div id="conselho-como" class="panel box">
				<div class="head">
					<h3>Como o Conselho funciona</h3>
					<button type="button" class="close" onclick={() => (howOpen = false)} aria-label="Fechar">
						<Icon name="close" size={16} />
					</button>
				</div>
				<p>{council.summary}</p>
				<ol class="steps">
					{#each council.steps as step, index (step.title)}
						<li>
							<span class="num" aria-hidden="true">{index + 1}</span>
							<p><strong>{step.title}.</strong> {step.text}</p>
						</li>
					{/each}
				</ol>
				<ul class="verdicts">
					{#each council.verdicts as verdict (verdict.id)}
						<li>
							<span class="light {verdict.id}" aria-hidden="true"></span>
							<span><strong>{verdict.label}</strong>: {verdict.note}</span>
						</li>
					{/each}
				</ul>
				<p class="result">{council.result}</p>
				<p class="muted">{council.shadow}</p>
			</div>
		{:else}
			<button type="button" class="opener" onclick={toggleHow} aria-expanded="false">
				<span class="mark" aria-hidden="true">?</span>
				Como funciona
			</button>
		{/if}
	</div>
</Section>

<style>
	/* a seção inteira é um palco: título no alto, o olho e a órbita no meio */
	:global(section#conselho) {
		justify-content: stretch;
	}
	:global(section#conselho > :first-child) {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	.stage {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-5);
	}
	.intro {
		display: grid;
		gap: var(--space-2);
		justify-items: center;
		max-width: 40rem;
		text-align: center;
		text-shadow: 0 2px 14px var(--color-red-900);
	}
	.eyebrow {
		color: var(--highlight);
		font-size: var(--text-sm);
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	.lead {
		font-size: var(--text-md);
		line-height: 1.5;
	}
	.hint,
	.muted {
		color: var(--text-muted);
		font-size: var(--text-sm);
	}

	/* caixa em pixel art: borda em degrau e sombra dura */
	.box {
		background: color-mix(in srgb, var(--bg-deep) 94%, transparent);
		box-shadow:
			0 -3px 0 0 var(--accent),
			0 3px 0 0 var(--accent),
			-3px 0 0 0 var(--accent),
			3px 0 0 0 var(--accent),
			6px 6px 0 0 var(--color-red-700);
	}
	.close {
		display: grid;
		place-items: center;
		flex: none;
		width: 32px;
		height: 32px;
		margin-left: auto;
		border: 0;
		background: transparent;
		cursor: pointer;
	}
	.close:hover {
		background: var(--surface-strong);
	}

	/* ---- membros: fileira parada (sem cena 3D ou com as animações pausadas) ---- */
	.ring {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--space-4) var(--space-5);
		margin-top: auto;
	}
	.member {
		display: grid;
		justify-items: center;
		gap: var(--space-2);
		min-width: 5.5rem;
		padding: var(--space-2);
		border: 0;
		background: none;
		cursor: pointer;
	}
	.icon {
		width: 3.25rem;
		height: 3.25rem;
		transition: transform var(--duration-base) var(--ease-out);
	}
	.name {
		padding: 3px var(--space-2);
		background: var(--bg-deep);
		color: var(--text-muted);
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		line-height: 1.2;
		text-transform: uppercase;
		white-space: nowrap;
		box-shadow:
			0 -2px 0 0 var(--border),
			0 2px 0 0 var(--border),
			-2px 0 0 0 var(--border),
			2px 0 0 0 var(--border);
		transition:
			background-color var(--duration-fast) var(--ease-out),
			color var(--duration-fast) var(--ease-out);
	}
	.member:hover .name {
		color: var(--text);
		box-shadow:
			0 -2px 0 0 var(--accent),
			0 2px 0 0 var(--accent),
			-2px 0 0 0 var(--accent),
			2px 0 0 0 var(--accent);
	}
	.member.active .name {
		background: var(--accent);
		color: var(--accent-contrast);
		box-shadow:
			0 -2px 0 0 var(--accent),
			0 2px 0 0 var(--accent),
			-2px 0 0 0 var(--accent),
			2px 0 0 0 var(--accent);
	}
	.member.active .icon {
		transform: scale(1.2);
	}
	.member:focus-visible {
		border-radius: 0;
	}

	/* ---- detalhe do membro escolhido ---- */
	.slot {
		width: min(100%, 26rem);
		min-height: 9rem;
		margin-bottom: auto;
	}
	.detail {
		display: grid;
		gap: var(--space-2);
		padding: var(--space-3) var(--space-4);
		font-size: 0.9375rem;
		line-height: 1.5;
		transform-origin: top center;
		animation: grow var(--duration-base) var(--ease-out);
	}
	@keyframes grow {
		from {
			opacity: 0;
			scale: 0.4 0.2;
		}
	}
	.who {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}
	.who strong {
		font-family: var(--font-display);
		font-size: var(--text-xl);
		font-weight: 800;
		line-height: 1.1;
	}
	.key {
		margin-right: var(--space-2);
		color: var(--highlight);
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.note {
		color: var(--text-muted);
	}

	/* ---- membros em órbita: cada botão fica preso em cima do seu desenho 3D ---- */
	.orbiting .ring {
		position: fixed;
		inset: 0;
		z-index: 5;
		display: block;
		margin: 0;
		pointer-events: none;
		visibility: hidden;
	}
	.orbiting .ring li {
		position: absolute;
		top: 0;
		left: 0;
		will-change: transform;
	}
	.orbiting .member {
		--hit: max(var(--size, 44px), 44px);
		position: absolute;
		top: calc(var(--hit) / -2);
		left: calc(var(--hit) / -2);
		display: block;
		width: var(--hit);
		height: var(--hit);
		min-width: 0;
		padding: 0;
		pointer-events: auto;
	}
	/* o desenho quem faz é a cena 3D */
	.orbiting .icon {
		display: none;
	}
	.orbiting .name {
		position: absolute;
		top: calc(50% + var(--size, 44px) / 2 + 6px);
		left: 50%;
		transform: translateX(-50%);
	}
	.orbiting li:global([data-side='back']) .name {
		top: auto;
		bottom: calc(50% + var(--size, 44px) / 2 + 6px);
	}
	/* escolhido: o nome vai para dentro do detalhe, que abre no lugar dele */
	.orbiting .member.active .name {
		display: none;
	}
	.orbiting .slot {
		min-height: 0;
	}
	.orbiting .detail {
		position: fixed;
		z-index: 6;
		width: min(26rem, calc(100vw - 2rem));
		translate: -50% 0;
		visibility: hidden;
	}

	/* ---- "Como funciona": botão no canto que se abre num painel ---- */
	.how {
		position: absolute;
		left: var(--space-4);
		bottom: var(--space-5);
		z-index: 8;
	}
	.opener {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
		height: 38px;
		padding: 0 var(--space-3);
		border: 0;
		background: var(--bg-deep);
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		box-shadow:
			0 -3px 0 0 var(--accent),
			0 3px 0 0 var(--accent),
			-3px 0 0 0 var(--accent),
			3px 0 0 0 var(--accent),
			6px 6px 0 0 var(--color-red-700);
		transition:
			background-color var(--duration-fast) var(--ease-out),
			color var(--duration-fast) var(--ease-out);
	}
	.opener:hover {
		background: var(--accent);
		color: var(--accent-contrast);
	}
	.opener:focus-visible {
		outline-offset: 6px;
		border-radius: 0;
	}
	.mark {
		display: grid;
		place-items: center;
		width: 18px;
		height: 18px;
		background: var(--accent);
		color: var(--accent-contrast);
		font-size: 0.8125rem;
		line-height: 1;
	}
	.opener:hover .mark {
		background: var(--accent-contrast);
		color: var(--accent);
	}
	.panel {
		display: grid;
		gap: var(--space-3);
		width: min(34rem, calc(100vw - 2 * var(--space-4) - 6px));
		max-height: calc(100svh - var(--size-nav) - 3rem);
		padding: var(--space-4) var(--space-5);
		overflow-y: auto;
		font-size: 0.9375rem;
		line-height: 1.5;
		transform-origin: bottom left;
		animation: unfold var(--duration-slow) var(--ease-out);
	}
	@keyframes unfold {
		from {
			opacity: 0;
			scale: 0.3 0.08;
		}
	}
	.head {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}
	h3 {
		font-family: var(--font-display);
		font-size: var(--text-xl);
		font-weight: 800;
		line-height: 1.15;
	}
	.steps {
		display: grid;
		gap: var(--space-2);
	}
	.steps li {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--space-3);
		align-items: start;
	}
	.num {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		margin-top: 1px;
		background: var(--accent);
		color: var(--accent-contrast);
		font-size: 0.8125rem;
		font-weight: 800;
		line-height: 1;
	}
	.verdicts {
		display: grid;
		gap: var(--space-1);
		padding-block: var(--space-2);
		border-block: 1px solid var(--border);
	}
	.verdicts li {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}
	/* as únicas cores fora da paleta: o semáforo do veredito */
	.light {
		flex: none;
		width: 12px;
		height: 12px;
		box-shadow: 2px 2px 0 0 var(--color-ink);
	}
	.light.aprovado {
		background: #7fd18b;
	}
	.light.escalar {
		background: #f0c95c;
	}
	.light.bloqueado {
		background: #ef5d57;
	}
	.result {
		font-weight: 700;
	}

	@media (prefers-reduced-motion: reduce) {
		.detail,
		.panel {
			animation: none;
		}
	}
	@media (min-width: 900px) {
		.how {
			left: var(--space-8);
			bottom: var(--space-8);
		}
	}
	@media (max-width: 899px) {
		.stage {
			gap: var(--space-3);
		}
		.lead,
		.detail,
		.panel {
			font-size: 0.875rem;
		}
		.panel {
			gap: var(--space-2);
			padding: var(--space-3) var(--space-4);
		}
		.name {
			font-size: 0.625rem;
			letter-spacing: 0.04em;
		}
		.ring {
			gap: var(--space-2);
		}
		.member {
			min-width: 4.75rem;
			padding: var(--space-1);
		}
		.icon {
			width: 2.25rem;
			height: 2.25rem;
		}
	}
</style>
