// Só o que não precisa de navegador: onde o painel fica e a moldura dos quadros. A face pintada
// (canvas 2D) é conferida olhando a página.

import { Box3, Mesh, Vector3, type Object3D } from 'three';
import { describe, expect, test, vi } from 'vitest';
import { STOPS, type Stop } from './content';
import { approxMeasure, layoutPanel, type PanelLayout } from './layout';
import { disposeTree, panelObjects, reliefGeometry } from './panels';
import { inward, slotCenter } from './plan';
import { MATERIALS, THEMES } from './themes';

const stop = (id: string) => STOPS.find((s) => s.id === id)!;
const layoutOf = (s: Stop) =>
	layoutPanel(s.blocks, s.slot!, approxMeasure, THEMES[s.slot!.surface]);
/** O painel só com os objetos: sem canvas, a face não é pintada. */
function build(id: string): { panel: Object3D; layout: PanelLayout } {
	const layout = layoutOf(stop(id));
	return { panel: panelObjects(stop(id), layout, null), layout };
}
const meshes = (root: Object3D) => root.children.filter((child): child is Mesh => child instanceof Mesh);
/** A caixa que envolve os objetos, no espaço do painel: x ao longo da parede, y para cima, z para fora. */
function bounds(root: Object3D): Box3 {
	const box = new Box3();
	for (const mesh of meshes(root)) {
		mesh.geometry.computeBoundingBox();
		box.union(mesh.geometry.boundingBox!.clone().translate(mesh.position));
	}
	return box;
}
const boxCount = (mesh: Mesh) => mesh.geometry.getAttribute('position').count / 24;

describe('panelObjects', () => {
	test('o painel fica no centro da vaga, na face da parede, virado para dentro do cômodo', () => {
		for (const s of STOPS) {
			if (!s.slot) continue;
			const panel = panelObjects(s, layoutOf(s), null);
			const center = slotCenter(s.slot);
			expect(panel.position.toArray(), s.id).toEqual([center.x, center.y, center.z]);
			const out = new Vector3(0, 0, 1).applyEuler(panel.rotation);
			const normal = inward(s.slot.side);
			expect(out.x, s.id).toBeCloseTo(normal.x, 9);
			expect(out.z, s.id).toBeCloseTo(normal.z, 9);
		}
	});

	test('letreiro na parede não tem objeto nenhum: é só a escrita', () => {
		for (const s of STOPS) {
			if (!s.slot || s.room === 'galeria') continue;
			expect(meshes(build(s.id).panel), s.id).toEqual([]);
		}
	});

	test('quadro da galeria: quatro ripas de moldura por dentro da borda do painel, e a luminária em cima', () => {
		for (const id of ['empresa-0', 'empresa-1']) {
			const { panel, layout } = build(id);
			const [lit, glowing] = meshes(panel);
			// 4 ripas + 3 peças da luminária, e a fresta acesa à parte
			expect(boxCount(lit), id).toBe(7);
			expect(boxCount(glowing), id).toBe(1);
			// as quatro primeiras caixas são a moldura: ficam exatamente na borda do painel, por dentro
			const corners = lit.geometry.getAttribute('position');
			const frame = new Box3();
			for (let i = 0; i < 4 * 24; i++) {
				frame.expandByPoint(new Vector3(corners.getX(i), corners.getY(i), corners.getZ(i)));
			}
			expect(frame.max.y, id).toBeCloseTo(layout.height / 2);
			expect(frame.min.y, id).toBeCloseTo(-layout.height / 2);
			expect(frame.max.z, id).toBeCloseTo(MATERIALS.print.frame!.depth);
			const { min, max } = bounds(panel);
			expect(min.x, id).toBeCloseTo(-layout.width / 2);
			expect(max.x, id).toBeCloseTo(layout.width / 2);
			expect(min.y, id).toBeCloseTo(-layout.height / 2);
			// só a luminária passa da altura do painel, e por menos de um palmo
			expect(max.y, id).toBeGreaterThan(layout.height / 2);
			expect(max.y, id).toBeLessThanOrEqual(layout.height / 2 + 0.11);
			expect(min.z, id).toBeGreaterThanOrEqual(-1e-9);
			expect(max.z, id).toBeLessThanOrEqual(0.2);
			expect(MATERIALS.print.lift).toBeLessThan(MATERIALS.print.frame!.depth);
		}
	});

	test('parada sem parede dá um erro claro', () => {
		expect(() => panelObjects(stop('fachada'), layoutOf(stop('entrada')), null)).toThrow(
			'A parada fachada não tem parede'
		);
	});
});

describe('reliefGeometry', () => {
	test('empilha cópias do mesmo retângulo, da parede para fora, todas com a mesma textura', () => {
		const geometry = reliefGeometry(2, 0.3, 0.005, 0.028, 9);
		const position = geometry.getAttribute('position');
		const uv = geometry.getAttribute('uv');
		expect(position.count).toBe(9 * 4);
		expect(geometry.index!.count).toBe(9 * 6);
		geometry.computeBoundingBox();
		const { min, max } = geometry.boundingBox!;
		[min.x, max.x, min.y, max.y].forEach((value, i) => expect(value).toBeCloseTo([-1, 1, -0.15, 0.15][i]));
		expect(min.z).toBeCloseTo(0.005);
		expect(max.z).toBeCloseTo(0.028);
		for (let layer = 0; layer < 9; layer++) {
			const z = position.getZ(layer * 4);
			// cada camada é plana, e fica à frente da anterior por um passo igual
			for (let corner = 0; corner < 4; corner++) expect(position.getZ(layer * 4 + corner)).toBe(z);
			if (layer > 0) expect(z - position.getZ((layer - 1) * 4)).toBeCloseTo((0.028 - 0.005) / 8);
			// o canto de cima à esquerda da textura fica em cima, à esquerda, em todas
			expect([uv.getX(layer * 4), uv.getY(layer * 4)]).toEqual([0, 1]);
			expect(position.getX(layer * 4)).toBe(-1);
			expect(position.getY(layer * 4)).toBeCloseTo(0.15);
		}
	});

	test('as camadas de trás são mais escuras (o lado da letra); a da frente tem a cor cheia', () => {
		const geometry = reliefGeometry(1, 1, 0, 0.02, 5);
		const color = geometry.getAttribute('color');
		for (let i = 0; i < 4 * 4; i++) {
			expect(color.getX(i)).toBeLessThan(0.8);
			expect(color.getX(i)).toBeGreaterThan(0.2);
		}
		for (let i = 4 * 4; i < 5 * 4; i++) expect([color.getX(i), color.getY(i), color.getZ(i)]).toEqual([1, 1, 1]);
	});

	test('as camadas ficam viradas para dentro do cômodo, como o painel', () => {
		const geometry = reliefGeometry(1, 0.5, 0, 0.02, 3);
		const normal = geometry.getAttribute('normal');
		const position = geometry.getAttribute('position');
		for (let i = 0; i < normal.count; i++) expect(normal.getZ(i)).toBe(1);
		// triângulos no sentido anti-horário vistos de +z: senão a camada ficaria invisível de frente
		const [a, b, c] = [0, 1, 2].map((k) => geometry.index!.getX(k));
		const cross =
			(position.getX(b) - position.getX(a)) * (position.getY(c) - position.getY(a)) -
			(position.getY(b) - position.getY(a)) * (position.getX(c) - position.getX(a));
		expect(cross).toBeGreaterThan(0);
	});
});

describe('disposeTree', () => {
	test('libera a geometria e o material de tudo o que há no painel', () => {
		const { panel } = build('empresa-0');
		const parts = meshes(panel);
		expect(parts.length).toBeGreaterThan(0);
		const freed = parts.flatMap((mesh) => [
			vi.spyOn(mesh.geometry, 'dispose'),
			vi.spyOn(mesh.material as { dispose(): void }, 'dispose')
		]);
		disposeTree(panel);
		for (const spy of freed) expect(spy).toHaveBeenCalledTimes(1);
	});
});
