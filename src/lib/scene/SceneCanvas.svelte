<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { NoToneMapping } from 'three';
	import { motion } from '../state/motion.svelte';
	import World from './World.svelte';

	type Props = {
		maxDpr: number;
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
	};
	let { maxDpr, staticIndex, onready, onlost }: Props = $props();

	// Com animações ligadas o laço roda todo quadro; pausado, só desenha quando algo muda.
	let renderMode = $derived<'always' | 'on-demand'>(motion.enabled ? 'always' : 'on-demand');
</script>

<Canvas {renderMode} dpr={[1, maxDpr]} toneMapping={NoToneMapping} shadows={false}>
	<World {staticIndex} {onready} {onlost} />
</Canvas>
