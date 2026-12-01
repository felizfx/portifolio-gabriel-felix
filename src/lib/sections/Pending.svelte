<script lang="ts">
	/** Marca visível para conteúdo que ainda falta preencher em content/site.ts. */
	let { text }: { text: string } = $props();
</script>

<span class="pending" title="Conteúdo pendente: edite src/lib/content/site.ts">{text.replace(/^TODO:\s*/, 'Falta: ')}</span>

<style>
	.pending {
		padding: 0 var(--space-2);
		border: 1.5px dashed var(--border-strong);
		border-radius: var(--radius-sm);
		color: var(--text-muted);
		font-style: italic;
	}
</style>
