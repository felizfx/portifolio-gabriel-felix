<script lang="ts">
	// as fontes da casa só entram aqui: quem não chega à cena 3D (a home, a página de texto) não as baixa
	import '@fontsource/alfa-slab-one/latin-400.css';
	import '@fontsource/jost/latin-500.css';
	import '@fontsource/jost/latin-600.css';
	import '@fontsource/source-serif-4/latin-400.css';
	import '@fontsource/source-serif-4/latin-400-italic.css';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onMount, untrack } from 'svelte';
	import {
		BackSide,
		DirectionalLight,
		DoubleSide,
		Fog,
		Group,
		HemisphereLight,
		Mesh,
		MeshBasicMaterial,
		MeshStandardMaterial,
		PerspectiveCamera,
		PlaneGeometry,
		PointLight,
		Vector3
	} from 'three';
	import { pointerToNdc } from '../scene/gaze';
	import type { SceneQuality } from '../scene/quality';
	import { motion } from '../state/motion.svelte';
	import { scroll } from '../state/scroll.svelte';
	import {
		boxesToGeometry,
		floorGeometry,
		floorTexture,
		hillsGeometry,
		joinGeometries,
		roofsToGeometry,
		shadowGeometry,
		shadowTexture,
		skyGeometry,
		type FloorKind
	} from './build';
	import {
		CREAM,
		LAMPLIGHT,
		LAWN,
		LIGHT_ABOVE,
		LIGHT_BELOW,
		SKY_HORIZON,
		SUNLIGHT
	} from './colors';
	import { STOPS, wallLetters } from './content';
	import { whenFontsReady } from './fonts';
	import { FURNITURE } from './furniture';
	import { lampBoxes, LAMPS } from './lamps';
	import { OUTSIDE, YARD } from './outside';
	import { disposeTree, wallPanels } from './panels';
	import { CUT_JUMP, followProgress, frontDoorAngle, tourPose, viewFor } from './path';
	import { OPENINGS, ROOMS } from './plan';
	import { footprints } from './shadows';
	import { frontDoorLeaf, roofs, shellBoxes, type Box } from './shell';
	import { FACES } from './themes';

	/**
	 * A casa em 3D e a caminhada por ela. A planta, os móveis e o caminho vêm de módulos puros e
	 * testados (plan, shell, furniture, path); aqui só ligamos isso ao three.js.
	 */
	type Props = {
		quality: SceneQuality;
		/** parada mostrada quando as animações estão pausadas */
		staticIndex: number;
		onready?: () => void;
		onlost?: () => void;
		/** a câmera saltou para longe, sem passar pelo caminho */
		oncut?: () => void;
	};
	let { quality: qualityProp, staticIndex, onready, onlost, oncut }: Props = $props();
	// o nível de detalhe define sombras e texturas: vale o valor da montagem
	const quality = untrack(() => qualityProp);

	/** Quanto o mouse vira a cabeça, em radianos, e depois de quanto tempo parado ela volta. */
	const HEAD = { yaw: 0.14, pitch: 0.07, ease: 5, idleMs: 4000 };
	/** Para onde fica o sol: baixo, a sudeste, entrando pelas janelas do leste e pela porta. */
	const SUN_DIRECTION = new Vector3(0.75, 0.45, 0.5).normalize();
	const SUN_DISTANCE = 60;
	/** O que a sombra do sol precisa cobrir: a casa e o jardim em volta. */
	const SHADOW_BOUNDS = { x: [-10, 6], y: [0, 6], z: [-22, 4] } as const;
	const SKY_RADIUS = 500;
	/** Quanto esperar pelas fontes da casa antes de pintar as paredes com as do sistema. */
	const FONT_WAIT_MS = 3000;
	/** Fontes que chegam atrasadas quase juntas dão uma repintura só. */
	const REPAINT_AFTER_MS = 150;
	/** Pixels por metro das texturas de texto: no celular a tela é menor e a memória também. */
	const PAINT_PX_PER_METER = { desktop: 512, mobile: 256 };

	const { renderer, scene, size, invalidate, renderStage, autoRenderTask } = useThrelte();

	const disposables: { dispose(): void }[] = [];
	const keep = <Item extends { dispose(): void }>(item: Item): Item => {
		disposables.push(item);
		return item;
	};

	const camera = new PerspectiveCamera(55, 1, 0.1, SKY_RADIUS * 1.5);
	camera.rotation.order = 'YXZ';

	const world = new Group();

	// ---- casca, móveis e jardim: um mesh só, com a cor nos vértices ----
	const boxes: Box[] = [...shellBoxes(), ...FURNITURE, ...lampBoxes(), ...OUTSIDE];
	const matte = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
	const house = new Mesh(
		keep(
			joinGeometries([
				boxesToGeometry(boxes.filter((box) => !box.glow)),
				roofsToGeometry(roofs())
			])
		),
		matte
	);
	house.castShadow = house.receiveShadow = quality.shadows;
	world.add(house);

	// cúpulas, telas e nuvens acendem sozinhas: não dependem da luz do cômodo nem somem na névoa
	const glow = keep(new MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }));
	world.add(new Mesh(keep(boxesToGeometry(boxes.filter((box) => box.glow))), glow));

	// ---- pisos: um plano por cômodo, uma textura por tipo ----
	const floors = new Map<FloorKind, MeshStandardMaterial>();
	for (const r of ROOMS) {
		if (!floors.has(r.floor)) {
			const map = keep(floorTexture(r.floor));
			map.anisotropy = renderer.capabilities.getMaxAnisotropy();
			floors.set(r.floor, keep(new MeshStandardMaterial({ map, roughness: 0.78 })));
		}
		const floor = new Mesh(keep(floorGeometry(r)), floors.get(r.floor));
		floor.receiveShadow = quality.shadows;
		world.add(floor);
	}

	// ---- sombras de contato: as lâmpadas não projetam sombra, e sem isto os móveis flutuam ----
	const contact = keep(
		new MeshBasicMaterial({
			map: keep(shadowTexture()),
			transparent: true,
			opacity: 0.5,
			depthWrite: false,
			toneMapped: false
		})
	);
	world.add(new Mesh(keep(shadowGeometry(footprints([...FURNITURE, ...YARD]))), contact));

	// ---- porta da frente: a folha gira na dobradiça conforme a rolagem ----
	const leaf = frontDoorLeaf();
	const hinge = new Group();
	hinge.position.set(leaf.hinge.x, 0, leaf.hinge.z);
	const door = new Mesh(keep(boxesToGeometry(leaf.boxes)), matte);
	door.castShadow = door.receiveShadow = quality.shadows;
	hinge.add(door);
	world.add(hinge);

	// ---- vidro das janelas ----
	const panes = OPENINGS.filter((o) => o.kind === 'window').map((o) => {
		const pane = new PlaneGeometry(o.width, o.y1 - o.y0);
		if (o.axis === 'x') pane.rotateY(Math.PI / 2);
		const y = (o.y0 + o.y1) / 2;
		return o.axis === 'z'
			? pane.translate(o.center, y, o.line)
			: pane.translate(o.line, y, o.center);
	});
	const glass = keep(
		new MeshBasicMaterial({
			color: CREAM,
			transparent: true,
			opacity: 0.14,
			side: DoubleSide,
			depthWrite: false,
			fog: false,
			toneMapped: false
		})
	);
	world.add(new Mesh(keep(joinGeometries(panes)), glass));

	// ---- lado de fora: gramado, serra ao longe e céu de fim de tarde ----
	const lawn = new Mesh(
		keep(new PlaneGeometry(SKY_RADIUS * 2, SKY_RADIUS * 2).rotateX(-Math.PI / 2)),
		keep(new MeshStandardMaterial({ color: LAWN, roughness: 1 }))
	);
	lawn.position.y = -0.02;
	lawn.receiveShadow = quality.shadows;
	world.add(lawn);

	const silhouette = keep(
		new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false, toneMapped: false })
	);
	const hills = joinGeometries([
		hillsGeometry({ cx: -2.5, cz: -9, radius: 150, height: [2, 11], haze: 0.5, seed: 3 }),
		hillsGeometry({ cx: -2.5, cz: -9, radius: 230, height: [8, 26], haze: 0.78, seed: 8 })
	]);
	world.add(new Mesh(keep(hills), silhouette));

	const sky = new Mesh(
		keep(skyGeometry(SKY_RADIUS)),
		keep(
			new MeshBasicMaterial({
				vertexColors: true,
				side: BackSide,
				fog: false,
				depthWrite: false,
				toneMapped: false
			})
		)
	);
	sky.renderOrder = -1;
	sky.frustumCulled = false;
	world.add(sky);

	const fog = new Fog(SKY_HORIZON, 20, 300);

	// ---- luz: ambiente quente, o sol (única sombra) e uma lâmpada por cômodo: 8 no total ----
	world.add(new HemisphereLight(LIGHT_ABOVE, LIGHT_BELOW, 1.4));

	// sem sombra o sol atravessaria o telhado e clarearia tudo por igual: aí ele fica mais fraco
	const sun = new DirectionalLight(SUNLIGHT, quality.shadows ? 3.2 : 1.6);
	{
		const { x, y, z } = SHADOW_BOUNDS;
		sun.target.position.set((x[0] + x[1]) / 2, 0, (z[0] + z[1]) / 2);
		sun.position.copy(sun.target.position).addScaledVector(SUN_DIRECTION, SUN_DISTANCE);
		world.add(sun, sun.target);
		if (quality.shadows) {
			sun.castShadow = true;
			sun.shadow.mapSize.set(4096, 4096);
			sun.shadow.bias = -0.0004;
			sun.shadow.normalBias = 0.03;
			// a câmera da sombra enquadra só a caixa da casa, vista da direção do sol
			const shadowCamera = sun.shadow.camera;
			shadowCamera.position.copy(sun.position);
			shadowCamera.lookAt(sun.target.position);
			shadowCamera.updateMatrixWorld();
			const corner = new Vector3();
			const low = new Vector3(Infinity, Infinity, Infinity);
			const high = new Vector3(-Infinity, -Infinity, -Infinity);
			for (const cx of x) {
				for (const cy of y) {
					for (const cz of z) {
						corner.set(cx, cy, cz).applyMatrix4(shadowCamera.matrixWorldInverse);
						low.min(corner);
						high.max(corner);
					}
				}
			}
			shadowCamera.left = low.x;
			shadowCamera.right = high.x;
			shadowCamera.bottom = low.y;
			shadowCamera.top = high.y;
			shadowCamera.near = -high.z - 1;
			shadowCamera.far = -low.z + 1;
			shadowCamera.updateProjectionMatrix();
			// a casa não se mexe: a sombra só é refeita quando a porta da frente gira
			sun.shadow.autoUpdate = false;
			sun.shadow.needsUpdate = true;
		}
	}

	for (const lamp of LAMPS) {
		const light = new PointLight(LAMPLIGHT, 7.5, 9, 1.3);
		light.position.set(lamp.x, lamp.y, lamp.z);
		world.add(light);
	}

	// ---- caminhada ----
	let pointerX = 0; // ponteiro em coordenadas de tela normalizadas (-1..1)
	let pointerY = 0;
	let lastPointerAt = -Infinity;
	let finePointer = false;
	let headYaw = 0;
	let headPitch = 0;
	/** Progresso mostrado, correndo atrás do da rolagem; null até o primeiro quadro. */
	let shown: number | null = null;
	let posed = false;
	/** O que está pendurado nas paredes; null até a primeira pintura, e antes dela a casa não é mostrada. */
	let walls: Group | null = null;
	let announced = $state(false);

	/** Põe a câmera e a porta da frente no ponto `s` do percurso; sem tamanho de tela, não faz nada. */
	function place(s: number): boolean {
		const { width, height } = size.current;
		// com o canvas ainda em 0×0 o aspecto é NaN, e o percurso inteiro sairia NaN
		if (!(width > 0 && height > 0)) return false;
		const view = viewFor(width / height);
		if (camera.aspect !== view.aspect || camera.fov !== view.vfov) {
			camera.aspect = view.aspect;
			camera.fov = view.vfov;
			camera.updateProjectionMatrix();
		}
		const pose = tourPose(s, view);
		camera.position.set(pose.x, pose.y, pose.z);
		camera.rotation.set(pose.pitch + headPitch, pose.yaw + headYaw, 0);

		const angle = -frontDoorAngle(s);
		if (hinge.rotation.y !== angle) {
			hinge.rotation.y = angle;
			if (quality.shadows) sun.shadow.needsUpdate = true;
		}
		posed = true;
		return true;
	}

	/** Um quadro da caminhada: a câmera segue a rolagem e o mouse vira um pouco a cabeça. */
	function walk(delta: number): void {
		const target = scroll.index + scroll.t;
		if (shown !== null && Math.abs(target - shown) > CUT_JUMP) oncut?.();
		shown = followProgress(shown, target, delta);
		const looking = finePointer && performance.now() - lastPointerAt < HEAD.idleMs;
		const ease = 1 - Math.exp(-delta * HEAD.ease);
		headYaw += ((looking ? -pointerX * HEAD.yaw : 0) - headYaw) * ease;
		headPitch += ((looking ? pointerY * HEAD.pitch : 0) - headPitch) * ease;
		place(shown);
	}

	/** Quadro parado numa parada, para quando as animações estão pausadas. */
	function drawStatic(stop: number): void {
		headYaw = headPitch = 0;
		shown = null; // ao religar as animações, a caminhada recomeça de onde a rolagem está
		if (place(stop)) invalidate();
	}

	useTask(walk, { running: () => motion.enabled });

	$effect(() => {
		if (!motion.enabled) drawStatic(staticIndex);
	});

	/**
	 * Pinta o texto nas paredes; chamada de novo (fonte atrasada), troca a pintura antiga pela nova.
	 * Se a primeira pintura falhar, a página vira texto: casa sem texto não serve. Se a que falhar
	 * for uma repintura, a antiga continua na parede.
	 */
	function paintWalls(): void {
		try {
			const fresh = wallPanels({
				pxPerMeter: quality.shadows ? PAINT_PX_PER_METER.desktop : PAINT_PX_PER_METER.mobile,
				anisotropy: renderer.capabilities.getMaxAnisotropy(),
				shadows: quality.shadows
			});
			// as texturas sobem já, e não uma a uma no meio da caminhada
			fresh.traverse((object) => {
				const map = object instanceof Mesh ? object.material.map : null;
				if (map) renderer.initTexture(map);
			});
			if (walls) {
				world.remove(walls);
				disposeTree(walls);
			}
			walls = fresh;
			world.add(walls);
			// molduras, prateleiras e potes também fazem sombra ao sol
			if (quality.shadows) sun.shadow.needsUpdate = true;
			// pausado, nada mais pediria o quadro com as paredes pintadas
			invalidate();
		} catch (error) {
			console.error(error);
			if (!walls) onlost?.();
		}
	}

	// avisa que a cena está pronta, uma vez só, depois do primeiro quadro com as paredes pintadas
	useTask(
		() => {
			if (!posed || !walls) return;
			announced = true;
			onready?.();
		},
		{
			stage: renderStage,
			after: autoRenderTask,
			autoInvalidate: false,
			running: () => !announced
		}
	);

	onMount(() => {
		scene.fog = fog;
		try {
			finePointer = window.matchMedia('(pointer: fine)').matches;
		} catch {
			finePointer = false;
		}

		const onPointerMove = (event: PointerEvent) => {
			const { innerWidth, innerHeight } = window;
			const pointer = pointerToNdc(event.clientX, event.clientY, innerWidth, innerHeight);
			pointerX = pointer.x;
			pointerY = pointer.y;
			lastPointerAt = performance.now();
		};
		// pausado, redimensionar a janela ou girar o celular pede um quadro novo
		const stopWatchingSize = size.subscribe(() => {
			if (!motion.enabled) drawStatic(staticIndex);
		});

		const canvas = renderer.domElement;
		const onContextLost = (event: Event) => {
			event.preventDefault();
			onlost?.();
		};
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		canvas.addEventListener('webglcontextlost', onContextLost);

		let mounted = true;
		let repaint: ReturnType<typeof setTimeout> | undefined;
		// passado o prazo as paredes são pintadas com o que houver; cada fonte que chegar depois repinta
		const onLate = () => {
			clearTimeout(repaint);
			repaint = setTimeout(() => mounted && walls && paintWalls(), REPAINT_AFTER_MS);
		};
		void whenFontsReady(document.fonts, FACES, FONT_WAIT_MS, {
			text: wallLetters(STOPS),
			onLate
		}).then(() => {
			if (mounted && !walls) paintWalls();
		});

		return () => {
			mounted = false;
			clearTimeout(repaint);
			window.removeEventListener('pointermove', onPointerMove);
			canvas.removeEventListener('webglcontextlost', onContextLost);
			stopWatchingSize();
			scene.fog = null;
			for (const item of disposables) item.dispose();
			if (walls) disposeTree(walls);
			sun.dispose();
		};
	});
</script>

<T is={camera} makeDefault manual />
<T is={world} />
