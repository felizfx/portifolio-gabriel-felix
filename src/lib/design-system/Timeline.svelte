<script lang="ts">
	import type { Snippet } from 'svelte';
	let { children }: { children: Snippet } = $props();
</script>

<ol class="timeline">{@render children()}</ol>

<style>
	.timeline {
		display: grid;
		gap: var(--space-8);
		padding-left: var(--space-6);
		border-left: 2px solid var(--border);
	}
</style>
