<script lang="ts">
	import { SECTIONS } from '../content/site';
	import { scroll } from '../state/scroll.svelte';
	import MotionToggle from './MotionToggle.svelte';
</script>

<!-- Navegação em trilho de progresso: um quadradinho por seção, como os cubos da cena, ligados por
     uma linha que se preenche conforme a página rola. As seções têm a mesma altura, então a linha
     cheia chega em cada quadradinho junto com a seção dele. -->
<header>
	<nav aria-label="Seções">
		<div class="track" aria-hidden="true">
			<div class="fill" style:transform="scaleX({scroll.page})"></div>
		</div>
		<ol>
			{#each SECTIONS as section, index (section.id)}
				<li>
					<a
						href="#{section.id}"
						class:passed={index <= scroll.active}
						aria-current={scroll.active === index ? 'true' : undefined}
					>
						<span class="dot" aria-hidden="true"></span>
						<span class="label">{section.label}</span>
					</a>
				</li>
			{/each}
		</ol>
	</nav>
	<div class="tool"><MotionToggle /></div>
</header>

<style>
	nav {
		--col: 84px; /* largura de cada parada do trilho */
		position: fixed;
		top: var(--space-1);
		left: 50%;
		z-index: 50;
		transform: translateX(-50%);
	}
	/* a linha vai do centro do primeiro quadradinho ao centro do último */
	.track {
		position: absolute;
		top: 17px;
		left: calc(var(--col) / 2);
		right: calc(var(--col) / 2);
		height: 2px;
		background: repeating-linear-gradient(to right, var(--border-strong) 0 6px, transparent 6px 12px);
	}
	.fill {
		height: 100%;
		background: var(--accent);
		transform-origin: left;
	}
	ol {
		position: relative;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: var(--col);
	}
	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		height: 52px;
		padding-top: 10px;
		color: var(--text-muted);
		font-size: var(--text-sm);
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
		text-decoration: none;
		text-shadow: 0 1px 10px var(--color-red-900);
		transition: color var(--duration-fast) var(--ease-out);
	}
	/* o quadradinho mora numa caixa de tamanho fixo, para nada pular quando ele cresce */
	.dot {
		position: relative;
		flex: none;
		width: 16px;
		height: 16px;
	}
	.dot::before {
		content: '';
		position: absolute;
		inset: 4px;
		background: var(--highlight);
		transition:
			inset var(--duration-base) var(--ease-out),
			background-color var(--duration-base) var(--ease-out);
	}
	a.passed .dot::before,
	a:hover .dot::before {
		background: var(--accent);
	}
	a:hover,
	a[aria-current='true'] {
		color: var(--text);
	}
	a[aria-current='true'] .dot::before {
		inset: 0;
		box-shadow: 3px 3px 0 var(--color-red-700);
	}
	.tool {
		position: fixed;
		top: var(--space-2);
		right: var(--space-3);
		z-index: 50;
		display: flex;
	}
	@media (min-width: 900px) {
		.tool {
			right: var(--space-6);
		}
	}
	@media (min-width: 1100px) {
		nav {
			--col: 96px;
		}
	}
	@media (max-width: 899px) {
		/* tela estreita: o trilho encosta à esquerda e só a seção atual mostra o nome */
		nav {
			--col: min(50px, calc((100vw - 84px) / 6));
			left: var(--space-3);
			transform: none;
		}
		a:not([aria-current='true']) .label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
	}
</style>
