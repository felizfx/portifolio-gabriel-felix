<script lang="ts">
	import Icon, { type IconName } from './Icon.svelte';
	import VisuallyHidden from './VisuallyHidden.svelte';

	type Props = { href: string; icon: IconName; label: string; external?: boolean };
	let { href, icon, label, external = false }: Props = $props();
</script>

<a
	class="icon-link"
	{href}
	target={external ? '_blank' : undefined}
	rel={external ? 'noopener noreferrer' : undefined}
>
	<Icon name={icon} />
	<span>{label}</span>
	{#if external}
		<Icon name="external" size={14} />
		<VisuallyHidden>(abre em nova aba)</VisuallyHidden>
	{/if}
</a>

<style>
	.icon-link {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--size-touch);
		padding: 0 var(--space-4);
		border: 1.5px solid var(--border-strong);
		border-radius: var(--radius-pill);
		background: var(--surface);
		color: var(--text);
		font-weight: 600;
		text-decoration: none;
		transition:
			background-color var(--duration-fast) var(--ease-out),
			border-color var(--duration-fast) var(--ease-out);
	}
	.icon-link:hover {
		background: var(--surface-strong);
		border-color: var(--accent);
	}
</style>
