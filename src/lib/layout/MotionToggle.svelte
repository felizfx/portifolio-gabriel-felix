<script lang="ts">
	import { Button, Icon } from '../design-system/index';
	import { motion, toggleMotion } from '../state/motion.svelte';

	let label = $derived(motion.enabled ? 'Pausar animações' : 'Retomar animações');
</script>

<Button
	variant="ghost"
	onclick={toggleMotion}
	pressed={!motion.enabled}
	title="Liga ou desliga o movimento da cena 3D. Sua escolha fica salva neste navegador."
>
	<Icon name={motion.enabled ? 'pause' : 'play'} size={16} />
	<span class="label">{label}</span>
</Button>

<style>
	.label {
		font-size: var(--text-sm);
	}
	@media (max-width: 899px) {
		/* no celular fica só o ícone; o nome continua disponível para leitores de tela */
		.label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
</style>
