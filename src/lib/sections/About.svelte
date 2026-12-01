<script lang="ts">
	import { site } from '../content/site';
	import { Heading, Section, Text } from '../design-system/index';
	import SectionBody from './SectionBody.svelte';
</script>

<Section id="sobre" label="Sobre">
	<SectionBody>
		<Heading level={2}>Sobre</Heading>
		{#each site.about as paragraph (paragraph)}
			<Text size="lg">{paragraph}</Text>
		{/each}
	</SectionBody>
</Section>
