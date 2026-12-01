<script lang="ts">
	import type { Snippet } from 'svelte';
	type Props = { size?: 'lg' | 'md' | 'sm'; muted?: boolean; children: Snippet };
	let { size = 'md', muted = false, children }: Props = $props();
</script>

<p class="text {size}" class:muted>{@render children()}</p>

<style>
	.text {
		color: var(--text);
		line-height: var(--leading-normal);
		max-width: 60ch;
		text-wrap: pretty;
	}
	.lg {
		font-size: var(--text-lg);
	}
	.md {
		font-size: var(--text-md);
	}
	.sm {
		font-size: var(--text-sm);
	}
	.muted {
		color: var(--text-muted);
	}
</style>
