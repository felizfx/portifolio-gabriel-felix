<script lang="ts">
	import type { Snippet } from 'svelte';
	import Tag from './Tag.svelte';

	type Props = {
		title: string;
		subtitle?: string;
		period: string;
		current?: boolean;
		children?: Snippet;
	};
	let { title, subtitle, period, current = false, children }: Props = $props();
</script>

<li class="item" class:current>
	<div class="head">
		<h3 class="title">{title}</h3>
		{#if current}<Tag>Atual</Tag>{/if}
	</div>
	<p class="meta">{#if subtitle}{subtitle} · {/if}{period}</p>
	{#if children}<div class="body">{@render children()}</div>{/if}
</li>

<style>
	.item {
		position: relative;
	}
	.item::before {
		content: '';
		position: absolute;
		left: calc(-1 * var(--space-6) - 7px);
		top: 0.45em;
		width: 12px;
		height: 12px;
		border: 2px solid var(--accent);
		border-radius: 2px;
		background: var(--bg-deep);
	}
	.current::before {
		background: var(--accent);
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
	}
	.title {
		font-family: var(--font-display);
		font-size: var(--text-xl);
		font-weight: 700;
		line-height: var(--leading-tight);
	}
	.meta {
		margin-top: var(--space-1);
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	.body {
		margin-top: var(--space-3);
	}
</style>
