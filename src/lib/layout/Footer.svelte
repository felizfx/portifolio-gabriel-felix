<script lang="ts">
	import { resolve } from '$app/paths';
	import { site } from '../content/site';
	import { Container, Link } from '../design-system/index';
</script>

<footer>
	<Container>
		<div class="row">
			<span>© {new Date().getFullYear()} {site.name}</span>
			<Link href={resolve('/design-system')}>Design system</Link>
		</div>
	</Container>
</footer>

<style>
	footer {
		scroll-snap-align: end;
		position: relative;
		z-index: 1;
		padding-block: var(--space-6);
		background: var(--scrim);
		border-top: 1px solid var(--border);
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-4);
		padding-right: 11rem; /* espaço do botão "Voltar ao topo" */
	}
</style>
