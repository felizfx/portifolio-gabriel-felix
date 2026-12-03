<script lang="ts">
	import { isTodo, site } from '../content/site';
	import { Heading, Section, Tag, Timeline, TimelineItem } from '../design-system/index';
	import Pending from './Pending.svelte';
	import SectionBody from './SectionBody.svelte';

	/** conteúdo ainda não informado simplesmente não aparece */
	const known = (value: string) => (isTodo(value) ? undefined : value);
</script>

<Section id="trajetoria" label="Trajetória">
	<SectionBody eyebrow="02 · Por onde passei">
		<Heading level={2}>Trajetória</Heading>
		<Timeline>
			{#each site.jobs as job (job.company)}
				<TimelineItem title={job.company} subtitle={known(job.role)} period={job.period} current={job.current}>
					<ul class="stack" aria-label="Tecnologias usadas na {job.company}">
						{#each job.stack as tech (tech)}
							<li><Tag>{tech}</Tag></li>
						{/each}
					</ul>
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
	.stack {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	.highlights {
		display: grid;
		gap: var(--space-2);
		margin-top: var(--space-2);
		color: var(--text);
	}
	.highlights:empty {
		display: none;
	}
</style>
