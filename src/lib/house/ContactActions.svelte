<script lang="ts">
	import { site } from '../content/site';
	import { Button, Icon, IconLink, showToast } from '../design-system/index';
	import { copyText } from '../layout/clipboard';
	import { contactLinks } from './content';

	/** Ações da parada de contato. O endereço em si já está escrito nos blocos da parada. */
	const { email, linkedin, github } = contactLinks(site);

	async function copyEmail() {
		if (!email) return;
		const copied = await copyText(email, typeof navigator === 'undefined' ? undefined : navigator.clipboard);
		if (copied) showToast('E-mail copiado', 'success');
		else showToast('Não foi possível copiar. Selecione o endereço acima.', 'error');
	}
</script>

<div class="actions">
	{#if email}
		<a class="address" href="mailto:{email}">{email}</a>
		<Button variant="secondary" onclick={copyEmail}>
			<Icon name="copy" size={16} /> Copiar e-mail
		</Button>
	{/if}
	{#if linkedin}<IconLink href={linkedin} icon="linkedin" label="LinkedIn" external />{/if}
	{#if github}<IconLink href={github} icon="github" label="GitHub" external />{/if}
</div>

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
	}
	.address {
		display: inline-flex;
		align-items: center;
		min-height: var(--size-touch);
		font-weight: 600;
		text-underline-offset: 4px;
		overflow-wrap: anywhere;
		user-select: all;
	}
</style>
