<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { NoToneMapping, PCFSoftShadowMap } from 'three';
	import { motion } from '../state/motion.svelte';
	import type { SceneQuality } from './quality';
	import World from './World.svelte';

	type Props = {
		quality: SceneQuality;
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
	};
	let { quality, staticIndex, onready, onlost }: Props = $props();

	// Com animações ligadas o laço roda todo quadro; pausado, só desenha quando algo muda.
	let renderMode = $derived<'always' | 'on-demand'>(motion.enabled ? 'always' : 'on-demand');
</script>

<Canvas
	{renderMode}
	dpr={[1, quality.maxDpr]}
	toneMapping={NoToneMapping}
	shadows={quality.shadows ? PCFSoftShadowMap : false}
>
	<World {quality} {staticIndex} {onready} {onlost} />
</Canvas>
