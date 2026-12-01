<script lang="ts">
	import { toasts } from './toast-store.svelte';
</script>

<div class="region" role="status" aria-live="polite">
	{#each toasts as item (item.id)}
		<div class="toast {item.kind}">{item.message}</div>
	{/each}
</div>

<style>
	.region {
		position: fixed;
		left: 50%;
		bottom: var(--space-6);
		z-index: 90;
		display: grid;
		gap: var(--space-2);
		width: max-content;
		max-width: calc(100vw - var(--space-8));
		transform: translateX(-50%);
		pointer-events: none;
	}
	.toast {
		padding: var(--space-3) var(--space-5);
		border-radius: var(--radius-md);
		background: var(--accent);
		color: var(--accent-contrast);
		font-weight: 600;
		box-shadow: var(--shadow-md);
		animation: rise var(--duration-base) var(--ease-out);
	}
	.error {
		background: var(--bg-deep);
		color: var(--text);
		border: 1.5px solid var(--border-strong);
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.toast {
			animation: none;
		}
	}
</style>
