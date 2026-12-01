<script lang="ts">
	import { SECTIONS } from '../content/site';
	import { scroll } from '../state/scroll.svelte';
	import MotionToggle from './MotionToggle.svelte';
	import { centeredScrollLeft } from './nav-scroll';

	let nav = $state<HTMLElement>();

	// em tela estreita as seções rolam para o lado: a atual fica sempre à vista, no meio
	$effect(() => {
		const link = nav?.querySelector<HTMLElement>(`a[data-index="${scroll.active}"]`);
		if (!nav || !link) return;
		nav.scrollTo({ left: centeredScrollLeft(link.offsetLeft, link.offsetWidth, nav.clientWidth) });
	});
</script>

<header class="bar">
	<a class="brand" href="#inicio" aria-label="Gabriel Felix, voltar ao início">GF</a>
	<nav aria-label="Seções" bind:this={nav}>
		<ul>
			{#each SECTIONS as section, index (section.id)}
				<li>
					<a href="#{section.id}" data-index={index} aria-current={scroll.active === index ? 'true' : undefined}>
						{section.label}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
	<MotionToggle />
</header>

<style>
	/* três colunas: marca | seções (no centro exato da tela) | controle */
	.bar {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 50;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		gap: var(--space-2);
		height: var(--size-nav);
		padding-inline: var(--space-4);
		background: color-mix(in srgb, var(--bg-deep) 62%, transparent);
		border-bottom: 1px solid var(--border);
		backdrop-filter: blur(12px);
	}
	.bar > :global(:last-child) {
		justify-self: end;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		justify-self: start;
		height: var(--size-touch);
		padding-inline: var(--space-2);
		font-family: var(--font-display);
		font-size: var(--text-lg);
		font-weight: 800;
		line-height: 1;
		text-decoration: none;
	}
	nav {
		position: relative;
		min-width: 0;
		max-width: 100%;
		overflow-x: auto;
		scrollbar-width: none;
	}
	nav::-webkit-scrollbar {
		display: none;
	}
	ul {
		display: flex;
		align-items: center;
		gap: var(--space-1);
		width: max-content;
	}
	li {
		display: flex;
	}
	nav a {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding-inline: var(--space-3);
		border-radius: var(--radius-pill);
		color: var(--text-muted);
		font-size: var(--text-sm);
		font-weight: 600;
		line-height: 1;
		text-decoration: none;
		transition:
			color var(--duration-fast) var(--ease-out),
			background-color var(--duration-fast) var(--ease-out);
	}
	nav a:hover {
		color: var(--text);
		background: var(--surface);
	}
	nav a[aria-current='true'] {
		color: var(--accent-contrast);
		background: var(--accent);
	}
	@media (min-width: 900px) {
		.bar {
			padding-inline: var(--space-8);
		}
	}
	@media (max-width: 899px) {
		/* tela estreita: as seções ocupam o meio e rolam para o lado se não couberem */
		.bar {
			grid-template-columns: auto minmax(0, 1fr) auto;
		}
	}
	@media (pointer: coarse) {
		/* no toque, a área clicável volta a ter 44px */
		nav a {
			height: var(--size-touch);
		}
	}
</style>
