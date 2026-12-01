<script lang="ts">
	import { site } from '../content/site';
	import { Heading, Section, Text } from '../design-system/index';
	import SectionBody from './SectionBody.svelte';
</script>

<Section id="sobre" label="Sobre">
	<SectionBody eyebrow="01 · Quem sou">
		<Heading level={2}>Sobre</Heading>
		<div class="text">
			{#each site.about as paragraph (paragraph)}
				<Text size="lg">{paragraph}</Text>
			{/each}
		</div>
		<dl class="facts">
			{#each site.facts as fact (fact.label)}
				<div class="fact">
					<dt>{fact.label}</dt>
					<dd>{fact.value}</dd>
				</div>
			{/each}
		</dl>
	</SectionBody>
</Section>

<style>
	.text {
		display: grid;
		gap: var(--space-3);
	}
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-4) var(--space-8);
		margin: 0;
		padding-top: var(--space-4);
		border-top: 1px solid var(--border);
		width: 100%;
	}
	.fact {
		display: flex;
		flex-direction: column-reverse;
		gap: var(--space-1);
	}
	dt {
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	dd {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-xl);
		font-weight: 700;
		line-height: var(--leading-tight);
	}
</style>
