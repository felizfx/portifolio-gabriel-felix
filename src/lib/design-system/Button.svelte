<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		variant?: 'primary' | 'secondary' | 'ghost';
		size?: 'md' | 'lg';
		href?: string;
		external?: boolean;
		type?: 'button' | 'submit';
		disabled?: boolean;
		pressed?: boolean;
		title?: string;
		onclick?: (event: MouseEvent) => void;
		children: Snippet;
	};

	let {
		variant = 'primary',
		size = 'md',
		href,
		external = false,
		type = 'button',
		disabled = false,
		pressed,
		title,
		onclick,
		children
	}: Props = $props();
</script>

{#if href}
	<a
		class="btn {variant} {size}"
		{href}
		{title}
		{onclick}
		target={external ? '_blank' : undefined}
		rel={external ? 'noopener noreferrer' : undefined}
	>
		{@render children()}
	</a>
{:else}
	<button class="btn {variant} {size}" {type} {disabled} {title} {onclick} aria-pressed={pressed}>
		{@render children()}
	</button>
{/if}

<style>
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		min-height: var(--size-touch);
		padding: 0 var(--space-5);
		border: 1.5px solid transparent;
		border-radius: var(--radius-pill);
		font-family: var(--font-body);
		font-size: var(--text-md);
		font-weight: 600;
		line-height: 1;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color var(--duration-fast) var(--ease-out),
			border-color var(--duration-fast) var(--ease-out),
			transform var(--duration-fast) var(--ease-out);
	}

	.btn:active:not(:disabled) {
		transform: translateY(1px);
	}

	.lg {
		min-height: 52px;
		padding: 0 var(--space-8);
		font-size: var(--text-lg);
	}

	.primary {
		background: var(--accent);
		color: var(--accent-contrast);
	}
	.primary:hover:not(:disabled) {
		background: var(--accent-hover);
	}

	.secondary {
		background: var(--surface);
		border-color: var(--border-strong);
		color: var(--text);
	}
	.secondary:hover:not(:disabled) {
		background: var(--surface-strong);
		border-color: var(--accent);
	}

	.ghost {
		background: transparent;
		color: var(--text);
		padding: 0 var(--space-3);
	}
	.ghost:hover:not(:disabled) {
		background: var(--surface);
	}

	.btn:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}
</style>
