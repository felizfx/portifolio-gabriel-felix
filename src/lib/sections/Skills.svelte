<script lang="ts">
	import { site } from '../content/site';
	import { Heading, Section, Tag } from '../design-system/index';
	import SectionBody from './SectionBody.svelte';
</script>

<Section id="skills" label="Skills">
	<SectionBody eyebrow="03 · Com o que trabalho">
		<Heading level={2}>Skills</Heading>
		<dl class="groups">
			{#each site.skills as group (group.name)}
				<div class="group">
					<dt>{group.name}</dt>
					<dd>
						{#each group.items as item (item)}<Tag>{item}</Tag>{/each}
					</dd>
				</div>
			{/each}
		</dl>
	</SectionBody>
</Section>

<style>
	.groups {
		display: grid;
		gap: var(--space-4);
		margin: 0;
		width: 100%;
	}
	.group {
		display: grid;
		gap: var(--space-2);
	}
	dt {
		color: var(--text-muted);
		font-size: var(--text-sm);
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	dd {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0;
	}
</style>
