<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		level: 1 | 2 | 3;
		size?: 'display' | 'xl' | 'lg' | 'md';
		id?: string;
		children: Snippet;
	};
	let { level, size, id, children }: Props = $props();

	const fallback = { 1: 'display', 2: 'xl', 3: 'md' } as const;
	let resolved = $derived(size ?? fallback[level]);
</script>

<svelte:element this={`h${level}`} {id} class="heading {resolved}">
	{@render children()}
</svelte:element>

<style>
	.heading {
		font-family: var(--font-display);
		font-weight: 700;
		line-height: var(--leading-tight);
		letter-spacing: -0.02em;
		color: var(--text);
		text-wrap: balance;
	}
	.display {
		font-size: var(--text-display);
		font-weight: 800;
		letter-spacing: -0.035em;
	}
	.xl {
		font-size: var(--text-2xl);
	}
	.lg {
		font-size: var(--text-xl);
	}
	.md {
		font-size: var(--text-lg);
		letter-spacing: -0.01em;
	}
</style>
