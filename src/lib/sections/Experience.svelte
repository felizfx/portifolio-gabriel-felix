<script lang="ts">
	import { isTodo, site } from '../content/site';
	import { Heading, Section, Timeline, TimelineItem } from '../design-system/index';
	import Pending from './Pending.svelte';
	import SectionBody from './SectionBody.svelte';

	const shown = (value: string) => (isTodo(value) ? value.replace(/^TODO:\s*/, 'falta ') : value);
</script>

<Section id="trajetoria" label="Trajetória">
	<SectionBody eyebrow="02 · Por onde passei">
		<Heading level={2}>Trajetória</Heading>
		<Timeline>
			{#each site.jobs as job (job.company)}
				<TimelineItem title={job.company} subtitle={shown(job.role)} period={shown(job.period)} current={job.current}>
					<ul class="highlights">
						{#each job.highlights as highlight (highlight)}
							<li>
								{#if isTodo(highlight)}<Pending text={highlight} />{:else}{highlight}{/if}
							</li>
						{/each}
					</ul>
				</TimelineItem>
			{/each}
		</Timeline>
	</SectionBody>
</Section>

<style>
	.highlights {
		display: grid;
		gap: var(--space-2);
		color: var(--text);
	}
</style>
