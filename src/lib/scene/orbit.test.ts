import { expect, test } from 'vitest';
import { memberAngle, orbitPoint, spinToFront, type Point } from './orbit';

const out: Point = { x: 0, y: 0, z: 0 };

test('os membros se espalham por igual na volta', () => {
	expect(memberAngle(0, 6, 0)).toBe(0);
	expect(memberAngle(3, 6, 0)).toBeCloseTo(Math.PI);
	expect(memberAngle(1, 6, 0.5) - memberAngle(0, 6, 0.5)).toBeCloseTo((Math.PI * 2) / 6);
});

test('todo ponto da órbita fica à mesma distância do centro', () => {
	for (const angle of [0, 0.7, 1.9, 3.3, 5]) {
		orbitPoint(angle, 13, 0.5, out);
		expect(Math.hypot(out.x, out.y, out.z)).toBeCloseTo(13);
	}
});

test('sem inclinação a órbita é plana, na altura do centro', () => {
	orbitPoint(1.2, 10, 0, out);
	expect(out.y).toBeCloseTo(0);
});

test('inclinada, a órbita passa por baixo do olho na frente e por cima atrás', () => {
	// na frente (perto da câmera, z positivo) o membro desce; atrás, sobe
	orbitPoint(Math.PI / 2, 10, 0.5, out);
	expect(out.z).toBeGreaterThan(0);
	expect(out.y).toBeLessThan(0);
	orbitPoint(-Math.PI / 2, 10, 0.5, out);
	expect(out.z).toBeLessThan(0);
	expect(out.y).toBeGreaterThan(0);
});

test('nas laterais o membro fica na altura do olho', () => {
	orbitPoint(0, 10, 0.5, out);
	expect(out.x).toBeCloseTo(10);
	expect(out.y).toBeCloseTo(0);
	expect(out.z).toBeCloseTo(0);
});

test('spinToFront diz quanto falta girar para o membro escolhido vir para a frente', () => {
	// com esse giro a mais, o ângulo do membro vira 90° (na frente, embaixo do olho)
	for (const [index, spin] of [[0, 0], [2, 1.3], [5, 40.2], [3, -7]] as const) {
		const turn = spinToFront(index, 6, spin);
		const angle = memberAngle(index, 6, spin + turn);
		expect(Math.sin(angle)).toBeCloseTo(1);
		expect(Math.abs(turn)).toBeLessThanOrEqual(Math.PI + 1e-9);
	}
});

test('spinToFront vai pelo caminho mais curto', () => {
	// membro 0 um pouco depois da frente: volta um pouco, não dá a volta inteira
	expect(spinToFront(0, 6, Math.PI / 2 + 0.2)).toBeCloseTo(-0.2);
	expect(spinToFront(0, 6, Math.PI / 2 - 0.2)).toBeCloseTo(0.2);
});
