<script lang="ts">
	import type { Snippet } from 'svelte';
	let { as = 'div', children }: { as?: string; children: Snippet } = $props();
</script>

<svelte:element this={as} class="card">{@render children()}</svelte:element>

<style>
	.card {
		padding: var(--space-6);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--scrim);
		box-shadow: var(--shadow-md);
		backdrop-filter: blur(6px);
	}
</style>
