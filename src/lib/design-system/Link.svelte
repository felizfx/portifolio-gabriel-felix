<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import VisuallyHidden from './VisuallyHidden.svelte';

	type Props = { href: string; external?: boolean; children: Snippet };
	let { href, external = false, children }: Props = $props();
</script>

<a
	class="link"
	{href}
	target={external ? '_blank' : undefined}
	rel={external ? 'noopener noreferrer' : undefined}
>
	{@render children()}{#if external}<Icon name="external" size={14} /><VisuallyHidden>
			(abre em nova aba)</VisuallyHidden
		>{/if}
</a>

<style>
	.link {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		color: var(--text);
		font-weight: 600;
		text-decoration: underline;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 4px;
		text-decoration-color: var(--border-strong);
		transition: text-decoration-color var(--duration-fast) var(--ease-out);
	}
	.link:hover {
		text-decoration-color: var(--accent);
	}
</style>
