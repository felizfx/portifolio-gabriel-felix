<script lang="ts">
	import { onMount } from 'svelte';
	import { Icon } from '../design-system/index';
	import type { SceneStatus } from '../scene/Scene.svelte';

	/** Avisa o estado da cena 3D: carregando, ou indisponível (com opção de dispensar). */
	let { status }: { status: SceneStatus } = $props();
	let dismissed = $state(false);
	// só aparece depois que o JavaScript roda: sem ele não há cena para carregar
	let mounted = $state(false);
	onMount(() => (mounted = true));
</script>

{#if !mounted}
	<!-- nada a avisar ainda -->
{:else if status === 'loading'}
	<p class="note" role="status">Carregando cena 3D…</p>
{:else if status === 'fallback' && !dismissed}
	<p class="note" role="status">
		Animação 3D indisponível neste dispositivo. O conteúdo está todo aqui.
		<button type="button" onclick={() => (dismissed = true)} aria-label="Dispensar aviso">
			<Icon name="close" size={14} />
		</button>
	</p>
{/if}

<style>
	.note {
		position: fixed;
		left: var(--space-4);
		bottom: var(--space-4);
		z-index: 40;
		display: flex;
		align-items: center;
		gap: var(--space-2);
		max-width: min(22rem, calc(100vw - var(--space-8)));
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--scrim);
		color: var(--text-muted);
		font-size: var(--text-sm);
		backdrop-filter: blur(8px);
	}
	button {
		display: grid;
		place-items: center;
		flex: none;
		width: 32px;
		height: 32px;
		border: 0;
		border-radius: var(--radius-sm);
		background: transparent;
		cursor: pointer;
	}
	button:hover {
		background: var(--surface);
	}
</style>
