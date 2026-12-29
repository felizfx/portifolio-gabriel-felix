<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { NeutralToneMapping, PCFShadowMap } from 'three';
	import type { SceneQuality } from '../scene/quality';
	import { motion } from '../state/motion.svelte';
	import House from './House.svelte';

	type Props = {
		quality: SceneQuality;
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
		oncut?: () => void;
	};
	let { quality, staticIndex, onready, onlost, oncut }: Props = $props();

	// Com animações ligadas o laço roda todo quadro; pausado, só desenha quando algo muda.
	let renderMode = $derived<'always' | 'on-demand'>(motion.enabled ? 'always' : 'on-demand');
</script>

<!-- o tom neutro só amacia os estouros de luz (sol no chão, lâmpadas): as cores não mudam -->
<Canvas
	{renderMode}
	dpr={[1, quality.maxDpr]}
	toneMapping={NeutralToneMapping}
	shadows={quality.shadows ? PCFShadowMap : false}
>
	<House {quality} {staticIndex} {onready} {onlost} {oncut} />
</Canvas>
