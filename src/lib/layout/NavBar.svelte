<script lang="ts">
	import { SECTIONS } from '../content/site';
	import { scroll } from '../state/scroll.svelte';
	import MotionToggle from './MotionToggle.svelte';
</script>

<header class="bar">
	<a class="brand" href="#inicio" aria-label="Gabriel Felix, voltar ao início">GF</a>
	<nav aria-label="Seções">
		<ul>
			{#each SECTIONS as section, index (section.id)}
				<li>
					<a href="#{section.id}" aria-current={scroll.active === index ? 'true' : undefined}>
						{section.label}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
	<MotionToggle />
</header>

<style>
	.bar {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 50;
		display: flex;
		align-items: center;
		gap: var(--space-3);
		height: var(--size-nav);
		padding-inline: var(--space-4);
		background: color-mix(in srgb, var(--bg-deep) 62%, transparent);
		border-bottom: 1px solid var(--border);
		backdrop-filter: blur(12px);
	}
	.brand {
		display: grid;
		place-items: center;
		flex: none;
		min-width: var(--size-touch);
		min-height: var(--size-touch);
		font-family: var(--font-display);
		font-size: var(--text-lg);
		font-weight: 800;
		text-decoration: none;
	}
	nav {
		flex: 1;
		min-width: 0;
		overflow-x: auto;
		scrollbar-width: none;
	}
	nav::-webkit-scrollbar {
		display: none;
	}
	ul {
		display: flex;
		gap: var(--space-1);
		width: max-content;
		margin-inline: auto;
	}
	nav a {
		display: grid;
		place-items: center;
		min-height: var(--size-touch);
		padding-inline: var(--space-3);
		border-radius: var(--radius-pill);
		color: var(--text-muted);
		font-size: var(--text-sm);
		font-weight: 600;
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
</style>
