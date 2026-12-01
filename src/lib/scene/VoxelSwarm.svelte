<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onMount, untrack } from 'svelte';
	import {
		BoxGeometry,
		Color,
		Group,
		InstancedMesh,
		MeshStandardMaterial,
		Object3D,
		SRGBColorSpace
	} from 'three';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';
	import { BLINK_MS, blinkClosed, isDoubleBlink, lidCovers, nextBlinkDelay } from './blink';
	import { gazeOffset, idleGaze } from './gaze';
	import { morphSlot, type Pose } from './morph';
	import { RED_500 } from './shapes/colors';
	import { EYE_HALF_HEIGHT, SECTION_SHAPES, SHAPES } from './shapes/index';
	import { fitShape, mulberry32, scatterSlots } from './slots';
	import type { ShapeId, Slot } from './types';

	type Props = {
		/** quantidade de cubos (fixa durante a vida do componente) */
		count: number;
		/** seção mostrada quando as animações estão pausadas */
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
	};
	let { count: countProp, staticIndex, onready, onlost }: Props = $props();
	// o número de cubos define os buffers da GPU: vale o valor da montagem
	const count = untrack(() => countProp);

	const CAMERA_Z = 44;
	const CAMERA_FOV = 32;
	const CUBE_SIZE = 0.9;
	const DESKTOP_MIN_WIDTH = 900;
	const INTRO_MS = 1600;
	const SCATTER_START_RADIUS = 14;
	const POINTER_IDLE_MS = 4000;
	const DOUBLE_BLINK_GAP_MS = 120;
	const IRIS_PARTS = new Set(['iris', 'pupil', 'glint']);

	const { renderer, size, invalidate } = useThrelte();

	// ---- dados: cada forma ajustada ao mesmo número de cubos, com cor em espaço linear ----
	const scratchColor = new Color();
	const toLinear = (slot: Slot): Slot => {
		scratchColor.setRGB(slot.r, slot.g, slot.b, SRGBColorSpace);
		return { ...slot, r: scratchColor.r, g: scratchColor.g, b: scratchColor.b };
	};
	const fitted = (id: ShapeId) => fitShape(SHAPES[id].voxels, count).map(toLinear);
	const slots: Record<ShapeId, Slot[]> = {
		eye: fitted('eye'),
		code: fitted('code'),
		stairs: fitted('stairs'),
		cube: fitted('cube')
	};
	const scatter = scatterSlots(count, SCATTER_START_RADIUS, mulberry32(7)).map(toLinear);
	const lid = new Color(RED_500);
	const lastSection = SECTION_SHAPES.length - 1;

	// ---- objetos three, criados uma vez ----
	const geometry = new BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
	const material = new MeshStandardMaterial({ roughness: 0.55, metalness: 0 });
	const mesh = new InstancedMesh(geometry, material, count);
	mesh.frustumCulled = false;
	const group = new Group();
	group.add(mesh);
	const dummy = new Object3D();
	const pose: Pose = { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, scale: 0, rotX: 0, rotY: 0 };

	// ---- estado da animação (fora da reatividade: muda todo quadro) ----
	const rng = mulberry32(Date.now() >>> 0);
	let position = 0; // posição contínua entre seções: 1.5 = meio do caminho da seção 1 para a 2
	let introStart = -1;
	let blinkStart = -1;
	let nextBlinkAt = 0;
	let pendingDouble = false;
	let pointerX = 0;
	let pointerY = 0;
	let lastPointerAt = -Infinity;
	let finePointer = true;
	let tiltX = 0;
	let tiltY = 0;
	let spin = 0;
	let clock = 0;
	let announced = false;

	const isDesktop = () => size.current.width >= DESKTOP_MIN_WIDTH;

	/** Coloca o conjunto na tela: à direita no desktop, no alto e menor no celular. */
	function layout(): void {
		const { width, height } = size.current;
		if (width === 0 || height === 0) return;
		const visibleHeight = 2 * CAMERA_Z * Math.tan((CAMERA_FOV * Math.PI) / 360);
		const visibleWidth = visibleHeight * (width / height);
		const desktop = isDesktop();
		const scale = Math.min(
			(visibleWidth * (desktop ? 0.4 : 0.78)) / 24,
			(visibleHeight * (desktop ? 0.55 : 0.34)) / 16
		);
		group.scale.setScalar(scale);
		group.position.x = desktop ? visibleWidth * 0.23 : 0;
		group.userData.baseY = desktop ? 0 : visibleHeight * 0.2;
	}

	function scheduleBlink(now: number): void {
		nextBlinkAt = now + nextBlinkDelay(rng);
		pendingDouble = isDoubleBlink(rng);
	}

	/** Quanto o olho está fechado agora; cuida da agenda de piscadas. */
	function currentBlink(now: number): number {
		if (blinkStart < 0 && now >= nextBlinkAt) blinkStart = now;
		if (blinkStart < 0) return 0;
		const elapsed = now - blinkStart;
		if (elapsed <= BLINK_MS) return blinkClosed(elapsed);
		blinkStart = -1;
		if (pendingDouble) {
			pendingDouble = false;
			nextBlinkAt = now + DOUBLE_BLINK_GAP_MS;
		} else {
			scheduleBlink(now);
		}
		return 0;
	}

	/**
	 * Escreve a posição e a cor de todos os cubos.
	 * `eyeLife` (0..1) liga as partes vivas do olho: olhar e piscada.
	 */
	function writeInstances(
		from: Slot[],
		to: Slot[],
		t: number,
		eyeWeight: number,
		gazeX: number,
		gazeY: number,
		closed: number
	): void {
		const eye = slots.eye;
		for (let i = 0; i < count; i++) {
			morphSlot(from[i], to[i], t, i, pose);
			const part = eye[i].part;

			if (eyeWeight > 0 && IRIS_PARTS.has(part)) {
				pose.x += gazeX * eyeWeight;
				pose.y += gazeY * eyeWeight;
			}
			if (closed > 0 && part !== 'frame' && eye[i].scale > 0 && lidCovers(eye[i].y, EYE_HALF_HEIGHT, closed)) {
				pose.r = lid.r;
				pose.g = lid.g;
				pose.b = lid.b;
			}

			dummy.position.set(pose.x, pose.y, pose.z);
			dummy.rotation.set(pose.rotX, pose.rotY, 0);
			dummy.scale.setScalar(pose.scale);
			dummy.updateMatrix();
			mesh.setMatrixAt(i, dummy.matrix);
			mesh.setColorAt(i, scratchColor.setRGB(pose.r, pose.g, pose.b));
		}
		mesh.instanceMatrix.needsUpdate = true;
		if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

		if (!announced) {
			announced = true;
			onready?.();
		}
	}

	/** Um quadro da animação. */
	function animate(delta: number): void {
		const now = performance.now();
		clock += delta;

		// rolagem suavizada
		const target = scroll.index + scroll.t;
		position += (target - position) * (1 - Math.exp(-delta * 9));
		if (Math.abs(target - position) < 0.0005) position = target;
		const index = Math.min(lastSection - 1, Math.max(0, Math.floor(position)));
		const t = Math.min(1, Math.max(0, position - index));
		const fromId = SECTION_SHAPES[index];
		const toId = SECTION_SHAPES[index + 1];

		// entrada: cubos soltos formam o olho (só se a página abriu no topo)
		let intro = 1;
		if (introStart >= 0) {
			intro = Math.min(1, (now - introStart) / INTRO_MS);
			if (intro >= 1 || position > 0.02) {
				introStart = -1;
				intro = 1;
				scheduleBlink(now);
			}
		}

		const eyeWeight = intro < 1 ? 0 : fromId === 'eye' ? 1 - t : toId === 'eye' ? t : 0;

		// olhar: segue o ponteiro; sem ponteiro recente, passeia
		let gazeX = 0;
		let gazeY = 0;
		if (eyeWeight > 0) {
			const followsPointer = finePointer && now - lastPointerAt < POINTER_IDLE_MS;
			const gaze = followsPointer ? gazeOffset(pointerX, pointerY) : idleGaze(now);
			gazeX = gaze.dx;
			gazeY = gaze.dy;
		}
		const closed = eyeWeight > 0.9 ? currentBlink(now) : 0;

		if (intro < 1) writeInstances(scatter, slots.eye, intro, 0, 0, 0, 0);
		else writeInstances(slots[fromId], slots[toId], t, eyeWeight, gazeX, gazeY, closed);

		// conjunto: flutua, inclina na direção do ponteiro e gira devagar fora do olho
		const ease = 1 - Math.exp(-delta * 5);
		const followTilt = finePointer && now - lastPointerAt < POINTER_IDLE_MS;
		tiltY += ((followTilt ? pointerX * 0.25 : 0) - tiltY) * ease;
		tiltX += ((followTilt ? -pointerY * 0.18 : 0) - tiltX) * ease;
		// fora do olho as formas balançam de leve (continuam legíveis); só o cubo dá a volta completa
		spin = (spin + delta * 0.35) % (Math.PI * 2);
		const settled = intro < 1 ? 0 : 1 - eyeWeight;
		const cubeWeight = fromId === 'cube' ? 1 - t : toId === 'cube' ? t : 0;
		const sway = Math.sin(clock * 0.6) * 0.4;
		// perto das outras formas o giro do cubo volta a zero pelo caminho mais curto
		const turn = spin > Math.PI ? spin - Math.PI * 2 : spin;
		group.rotation.set(
			tiltX + 0.2 * settled,
			tiltY + sway * settled * (1 - cubeWeight) + turn * cubeWeight,
			0
		);
		group.position.y = (group.userData.baseY ?? 0) + Math.sin(clock * 1.2) * 0.3 * group.scale.x;
	}

	/** Forma parada, para quando as animações estão pausadas. */
	function drawStatic(sectionIndex: number): void {
		const id = SECTION_SHAPES[Math.min(lastSection, Math.max(0, sectionIndex))];
		writeInstances(slots[id], slots[id], 0, 0, 0, 0, 0);
		group.rotation.set(id === 'eye' ? 0 : 0.2, id === 'eye' ? 0 : -0.4, 0);
		group.position.y = group.userData.baseY ?? 0;
		position = sectionIndex;
		invalidate();
	}

	const { start, stop } = useTask(animate, { autoStart: false });

	$effect(() => {
		// depende do tamanho do canvas: reposiciona ao redimensionar ou girar o aparelho
		void size.current;
		layout();
		if (!motion.enabled) drawStatic(staticIndex);
	});

	$effect(() => {
		if (motion.enabled) {
			start();
			return stop;
		}
		drawStatic(staticIndex);
	});

	onMount(() => {
		position = scroll.index + scroll.t;
		const now = performance.now();
		if (motion.enabled && scroll.y < 10) introStart = now;
		else scheduleBlink(now);

		try {
			finePointer = window.matchMedia('(pointer: fine)').matches;
		} catch {
			finePointer = true;
		}

		const onPointerMove = (event: PointerEvent) => {
			// posição relativa ao centro do conjunto na tela
			const centerX = window.innerWidth * (isDesktop() ? 0.73 : 0.5);
			const centerY = window.innerHeight * (isDesktop() ? 0.5 : 0.3);
			pointerX = (event.clientX - centerX) / (window.innerWidth * 0.5);
			pointerY = -(event.clientY - centerY) / (window.innerHeight * 0.5);
			lastPointerAt = performance.now();
		};
		const canvas = renderer.domElement;
		const onContextLost = (event: Event) => {
			event.preventDefault();
			onlost?.();
		};
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		canvas.addEventListener('webglcontextlost', onContextLost);

		return () => {
			window.removeEventListener('pointermove', onPointerMove);
			canvas.removeEventListener('webglcontextlost', onContextLost);
			geometry.dispose();
			material.dispose();
			mesh.dispose();
		};
	});
</script>

<T.PerspectiveCamera makeDefault fov={CAMERA_FOV} position={[0, 0, CAMERA_Z]} near={1} far={200} />
<T.AmbientLight intensity={1.5} />
<T.DirectionalLight position={[-8, 14, 20]} intensity={2.2} />
<T is={group} />
