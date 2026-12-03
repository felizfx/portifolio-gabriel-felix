<script lang="ts">
	import { isTodo, site } from '../content/site';
	import { Button, Heading, Icon, IconLink, Section, showToast, Text } from '../design-system/index';
	import { copyText } from '../layout/clipboard';
	import Pending from './Pending.svelte';
	import SectionBody from './SectionBody.svelte';

	const { email, linkedin, github } = site.contact;

	async function copyEmail() {
		const copied = await copyText(email, typeof navigator === 'undefined' ? undefined : navigator.clipboard);
		if (copied) showToast('E-mail copiado', 'success');
		else showToast('Não foi possível copiar. Selecione o endereço acima.', 'error');
	}
</script>

<Section id="contato" label="Contato" last>
	<SectionBody eyebrow="05 · Vamos conversar">
		<Heading level={2}>Contato</Heading>
		<Text size="lg">Quer conversar sobre uma vaga, um projeto ou só trocar ideia? Me chama.</Text>

		<div class="email">
			<Icon name="mail" />
			{#if isTodo(email)}
				<Pending text={email} />
			{:else}
				<a class="address" href="mailto:{email}">{email}</a>
			{/if}
			<Button variant="secondary" onclick={copyEmail} disabled={isTodo(email)}>
				<Icon name="copy" size={16} /> Copiar e-mail
			</Button>
		</div>

		<ul class="links">
			<li>
				{#if isTodo(linkedin)}<Pending text={linkedin} />{:else}<IconLink href={linkedin} icon="linkedin" label="LinkedIn" external />{/if}
			</li>
			<li>
				{#if isTodo(github)}<Pending text={github} />{:else}<IconLink href={github} icon="github" label="GitHub" external />{/if}
			</li>
		</ul>
	</SectionBody>
</Section>

<style>
	.email {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
	}
	.address {
		font-size: var(--text-lg);
		font-weight: 600;
		text-underline-offset: 4px;
		user-select: all;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
	}
</style>
