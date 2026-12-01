<script lang="ts">
	import type { Snippet } from 'svelte';
	let { width = 'wide', children }: { width?: 'narrow' | 'wide'; children: Snippet } = $props();
</script>

<div class="container {width}">{@render children()}</div>

<style>
	.container {
		width: 100%;
		margin-inline: auto;
		padding-inline: var(--space-5);
	}
	.wide {
		max-width: var(--width-wide);
	}
	.narrow {
		max-width: var(--width-narrow);
	}
	@media (min-width: 900px) {
		.container {
			padding-inline: var(--space-10);
		}
	}
</style>
