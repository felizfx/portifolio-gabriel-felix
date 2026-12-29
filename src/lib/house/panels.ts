/**
 * O que vai nas paredes, montado no three.js: a face pintada de cada painel (letreiro direto na
 * parede ou folha dentro da moldura) e, nos quadros da galeria, a moldura e a luminária. Só
 * navegador.
 */

import {
	BufferGeometry,
	CanvasTexture,
	Color,
	DataTexture,
	Float32BufferAttribute,
	Group,
	LinearFilter,
	LinearMipmapLinearFilter,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	PlaneGeometry,
	RGBAFormat,
	SRGBColorSpace,
	type Object3D,
	type Texture
} from 'three';
import { boxesToGeometry } from './build';
import { CREAM, INK, OCHRE } from './colors';
import { STOPS, type Stop } from './content';
import { layoutPanel, type PanelLayout } from './layout';
import { canvasMeasure, inkFor, paintPanel, type Painted } from './paint';
import { room, slotCenter, type PanelSlot, type Side } from './plan';
import type { Box } from './shell';
import { faceOf, MATERIALS, THEMES, type Frame } from './themes';

type Range = [number, number];

/** Abaixo desta opacidade não há tinta que se veja (meio nível de 8 bits). */
const NO_PAINT = 0.5 / 255;
/**
 * A partir desta opacidade o pixel tem cor própria (a sombra das letras em relevo é escura e rala);
 * abaixo, é só o fim da borda suavizada de uma letra.
 */
const OWN_COLOR = 16;
/**
 * Letras em relevo: cópias do recorte do título empilhadas da parede para fora, cada uma só onde
 * há letra. As de trás, mais escuras, fazem o lado da letra; a da frente é a face. Com 3 mm entre
 * uma e outra, só de um ângulo impossível (mais de 80° de lado) daria para ver o vão entre elas.
 */
const RELIEF = { layers: 9, side: 0.5, cut: 0.5, front: 0.0005 };
/** A folha escurece um pouco de cima para baixo, como se a luz viesse da luminária do quadro. */
const PICTURE_SHADE: Range = [1.08, 0.86];

/** Para que lado um painel fica virado: a rotação em y que leva +z à normal da parede. */
const FACING: Record<Side, number> = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 };

const scratch = new Color();

/**
 * Caixa no espaço do painel: x para a direita de quem lê, y para cima, z para fora da parede,
 * com a origem no centro do painel, na face da parede.
 */
function local(x: Range, y: Range, z: Range, color: string, glow = false): Box {
	return {
		x: (x[0] + x[1]) / 2,
		y: (y[0] + y[1]) / 2,
		z: (z[0] + z[1]) / 2,
		w: x[1] - x[0],
		h: y[1] - y[0],
		d: z[1] - z[0],
		color,
		...(glow && { glow })
	};
}

/** Quatro ripas por dentro da borda do retângulo. */
function frameBoxes(x: Range, y: Range, frame: Frame): Box[] {
	const t = frame.width;
	const depth: Range = [0, frame.depth];
	return [
		local(x, [y[1] - t, y[1]], depth, frame.color),
		local(x, [y[0], y[0] + t], depth, frame.color),
		local([x[0], x[0] + t], [y[0] + t, y[1] - t], depth, frame.color),
		local([x[1] - t, x[1]], [y[0] + t, y[1] - t], depth, frame.color)
	];
}

/** Luminária de galeria acima da moldura: só o objeto, a luz do cômodo é que ilumina o quadro. */
function pictureLight(x: Range, top: number): Box[] {
	const center = (x[0] + x[1]) / 2;
	const half = Math.min(0.42, (x[1] - x[0]) * 0.2);
	return [
		local([center - 0.05, center + 0.05], [top + 0.04, top + 0.1], [0, 0.015], OCHRE),
		local([center - 0.012, center + 0.012], [top + 0.06, top + 0.08], [0.015, 0.16], OCHRE),
		local([center - half, center + half], [top + 0.05, top + 0.09], [0.13, 0.19], INK),
		local(
			[center - half + 0.02, center + half - 0.02],
			[top + 0.04, top + 0.05],
			[0.14, 0.18],
			CREAM,
			true
		)
	];
}

/**
 * Os pixels de um canvas pintado sobre fundo transparente, ou null se não dá para confiar neles:
 * há navegadores que, contra rastreio, negam a leitura do canvas ou devolvem outra imagem no
 * lugar. Os quatro cantos denunciam: ficam na margem do painel e nunca têm tinta.
 */
function readPaint(canvas: HTMLCanvasElement): Uint8ClampedArray | null {
	try {
		const { width, height } = canvas;
		const pixels = canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
		const corners = [0, width - 1, (height - 1) * width, height * width - 1];
		return corners.every((pixel) => pixels[pixel * 4 + 3] === 0) ? pixels : null;
	} catch {
		return null;
	}
}

/**
 * A textura de um canvas pintado. Com fundo transparente, os pixels sem tinta ganham a cor do
 * texto (`bleed`): o navegador os entrega pretos, e ao reduzir a textura esse preto escureceria
 * as bordas das letras. Se o navegador não deixa ler o canvas, ele vai como está: as bordas saem
 * um pouco mais escuras, mas o texto continua na parede.
 */
function paintTexture(
	canvas: HTMLCanvasElement,
	bleed: string | null,
	anisotropy: number
): Texture {
	const source = bleed === null ? null : readPaint(canvas);
	let texture: Texture;
	if (bleed === null || source === null) {
		texture = new CanvasTexture(canvas);
	} else {
		const { width, height } = canvas;
		const data = new Uint8Array(source.length);
		const [r, g, b] = scratch
			.set(bleed)
			.convertLinearToSRGB()
			.toArray()
			.map((c) => Math.round(c * 255));
		for (let row = 0; row < height; row++) {
			// o canvas conta as linhas de cima para baixo; a textura, de baixo para cima
			let from = (height - 1 - row) * width * 4;
			let to = row * width * 4;
			for (let column = 0; column < width; column++, from += 4, to += 4) {
				const alpha = source[from + 3];
				// onde há tinta de verdade vale a cor dela (o destaque, os desenhos); no resto, a do texto
				const own = alpha >= OWN_COLOR;
				data[to] = own ? source[from] : r;
				data[to + 1] = own ? source[from + 1] : g;
				data[to + 2] = own ? source[from + 2] : b;
				data[to + 3] = alpha;
			}
		}
		texture = new DataTexture(data, width, height, RGBAFormat);
		texture.magFilter = LinearFilter;
		texture.minFilter = LinearMipmapLinearFilter;
		texture.generateMipmaps = true;
		texture.needsUpdate = true;
	}
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = anisotropy;
	return texture;
}

/**
 * As camadas de uma letra em relevo numa geometria só: `layers` retângulos de w × h, de z = `from`
 * a z = `to`, todos com a mesma textura. Os de trás levam o tom do lado; o da frente, a cor cheia.
 */
export function reliefGeometry(
	w: number,
	h: number,
	from: number,
	to: number,
	layers = RELIEF.layers
): BufferGeometry {
	const positions: number[] = [];
	const uvs: number[] = [];
	const colors: number[] = [];
	const normals: number[] = [];
	const index: number[] = [];
	for (let layer = 0; layer < layers; layer++) {
		const z = layers > 1 ? from + ((to - from) * layer) / (layers - 1) : to;
		const tone = layer === layers - 1 ? 1 : RELIEF.side;
		const first = layer * 4;
		for (const [u, v] of [
			[0, 1],
			[1, 1],
			[0, 0],
			[1, 0]
		]) {
			positions.push((u - 0.5) * w, (v - 0.5) * h, z);
			uvs.push(u, v);
			colors.push(tone, tone, tone);
			normals.push(0, 0, 1);
		}
		index.push(first, first + 2, first + 1, first + 2, first + 3, first + 1);
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
	geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
	geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
	geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
	geometry.setIndex(index);
	return geometry;
}

/**
 * As letras em relevo de um painel: a pilha recortada (o lado, que tapa o que fica atrás) e, um
 * nada à frente dela, a face com a borda suavizada. As duas dividem a mesma textura.
 */
function reliefMeshes(w: number, h: number, map: Texture, from: number, to: number): Mesh[] {
	const stack = new Mesh(
		reliefGeometry(w, h, from, to),
		new MeshStandardMaterial({ map, roughness: 0.9, vertexColors: true, alphaTest: RELIEF.cut })
	);
	const front = paintedPlane(w, h, map, true);
	front.position.z = to + RELIEF.front;
	return [stack, front];
}

/** O plano pintado. `shade` multiplica a cor de cima para baixo; sem ele, a cor é a da textura. */
function paintedPlane(w: number, h: number, map: Texture, seeThrough: boolean, shade?: Range): Mesh {
	const geometry = new PlaneGeometry(w, h);
	if (shade) {
		// PlaneGeometry lista primeiro os dois vértices de cima
		const [top, bottom] = shade;
		const tones = [top, top, bottom, bottom].flatMap((tone) => [tone, tone, tone]);
		geometry.setAttribute('color', new Float32BufferAttribute(tones, 3));
	}
	const material = new MeshStandardMaterial({
		map,
		roughness: 0.9,
		vertexColors: Boolean(shade),
		transparent: seeThrough,
		// o letreiro não tapa nada: quem escreve a profundidade é a parede atrás dele
		depthWrite: !seeThrough,
		// onde não há tinta nenhuma o pixel é descartado antes da conta das luzes
		alphaTest: seeThrough ? NO_PAINT : 0
	});
	return new Mesh(geometry, material);
}

/** As caixas de um painel em até dois meshes: o que recebe a luz do cômodo e o que acende só. */
function solidMeshes(boxes: Box[]): Mesh[] {
	const lit = boxes.filter((box) => !box.glow);
	const glowing = boxes.filter((box) => box.glow);
	const meshes: Mesh[] = [];
	if (lit.length) {
		const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
		meshes.push(new Mesh(boxesToGeometry(lit), material));
	}
	if (glowing.length) {
		const material = new MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
		meshes.push(new Mesh(boxesToGeometry(glowing), material));
	}
	return meshes;
}

const onAccentWall = (slot: PanelSlot) => room(slot.room).accent === slot.side;

/**
 * O painel de uma parada, já posicionado na parede e virado para dentro do cômodo: a face pintada
 * e, se for folha emoldurada, a moldura e a luminária. `painted` é o que `paintPanel` devolveu para
 * este `layout` (a face e o recorte das letras em relevo); sem ele, só os objetos.
 */
export function panelObjects(
	stop: Stop,
	layout: PanelLayout,
	painted: Painted | null,
	anisotropy = 1
): Object3D {
	const slot = stop.slot;
	if (!slot) throw new Error(`A parada ${stop.id} não tem parede para pintar`);
	const spec = MATERIALS[layout.material];
	const group = new Group();
	const { x, y, z } = slotCenter(slot);
	group.position.set(x, y, z);
	group.rotation.y = FACING[slot.side];

	if (painted) {
		const ink = inkFor(layout.material, onAccentWall(slot));
		const seeThrough = ink.paper === null;
		const map = paintTexture(painted.face, seeThrough ? ink.text : null, anisotropy);
		const face = faceOf({ material: layout.material, x: 0, y: 0, w: layout.width, h: layout.height });
		const plane = paintedPlane(face.w, face.h, map, seeThrough, spec.light ? PICTURE_SHADE : undefined);
		plane.position.z = spec.lift;
		group.add(plane);
		const { relief } = painted;
		if (relief) {
			// as letras salientes ficam exatamente onde a diagramação pôs o título
			const letters = paintTexture(relief.canvas, ink.text, anisotropy);
			const from = spec.lift + layout.relief / RELIEF.layers;
			for (const mesh of reliefMeshes(relief.w, relief.h, letters, from, spec.lift + layout.relief)) {
				mesh.position.x = relief.x + relief.w / 2 - layout.width / 2;
				mesh.position.y = layout.height / 2 - (relief.y + relief.h / 2);
				group.add(mesh);
			}
		}
	}
	if (spec.frame) {
		const across: Range = [-layout.width / 2, layout.width / 2];
		const up: Range = [-layout.height / 2, layout.height / 2];
		const boxes = frameBoxes(across, up, spec.frame);
		if (spec.light) boxes.push(...pictureLight(across, up[1]));
		group.add(...solidMeshes(boxes));
	}
	return group;
}

/**
 * Tudo o que vai nas paredes: o painel de cada parada, diagramado com as fontes de verdade e
 * pintado. Chamar depois de as fontes carregarem (e de novo se uma chegar atrasada: o resultado
 * antigo é descartado por quem chamou).
 */
export function wallPanels(options: {
	pxPerMeter: number;
	anisotropy: number;
	shadows: boolean;
}): Group {
	const ruler = document.createElement('canvas').getContext('2d');
	if (!ruler) throw new Error('A casa não conseguiu um canvas 2D para medir o texto das paredes');
	const measure = canvasMeasure(ruler);
	const walls = new Group();
	for (const stop of STOPS) {
		if (!stop.slot) continue;
		const layout = layoutPanel(stop.blocks, stop.slot, measure, THEMES[stop.slot.surface]);
		if (import.meta.env.DEV && layout.cramped) {
			console.warn(`[casa] o painel da parada "${stop.id}" ficou apertado (scale ${layout.scale})`);
		}
		const painted = paintPanel(layout, onAccentWall(stop.slot), options.pxPerMeter);
		walls.add(panelObjects(stop, layout, painted, options.anisotropy));
	}
	walls.traverse((object) => {
		if (!(object instanceof Mesh)) return;
		object.receiveShadow = options.shadows;
		// o letreiro e o papel não fazem sombra; a moldura e a luminária fazem
		object.castShadow = options.shadows && !object.material.map;
	});
	return walls;
}

/** Libera geometrias, materiais e texturas de tudo o que há sob `root`. */
export function disposeTree(root: Object3D): void {
	root.traverse((object) => {
		if (!(object instanceof Mesh)) return;
		object.geometry.dispose();
		object.material.map?.dispose();
		object.material.dispose();
	});
}
