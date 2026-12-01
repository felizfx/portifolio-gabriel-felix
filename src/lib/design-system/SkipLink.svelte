<script lang="ts">
	let { href = '#conteudo' }: { href?: string } = $props();
</script>

<a class="skip" {href}>Pular para o conteúdo</a>

<style>
	.skip {
		position: fixed;
		top: var(--space-2);
		left: var(--space-2);
		z-index: 100;
		padding: var(--space-3) var(--space-4);
		border-radius: var(--radius-md);
		background: var(--accent);
		color: var(--accent-contrast);
		font-weight: 700;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus {
		transform: none;
	}
</style>
