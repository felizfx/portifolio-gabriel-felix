import { expect, test } from 'vitest';
import { SHAPES } from './shapes/index';
import { MAT, STATIONS } from './stations';

test('há uma estação por seção, com o olho grande na primeira', () => {
	expect(STATIONS).toHaveLength(5);
	expect(STATIONS[0].prop).toBeNull();
	expect(STATIONS[0].mascotScale).toBe(1);
	expect(STATIONS.slice(1).map((s) => s.prop)).toEqual(['laptop', 'stairs', 'stack', 'envelope']);
});

test('os tapetes das estações não se sobrepõem', () => {
	for (let i = 1; i < STATIONS.length; i++) {
		expect(STATIONS[i].center.x - STATIONS[i - 1].center.x).toBeGreaterThan(MAT.width);
	}
});

test('o olho nunca fica dentro do objeto da estação', () => {
	for (const station of STATIONS) {
		if (!station.prop) continue;
		const halfW = (21 * station.mascotScale) / 2;
		const halfH = (13 * station.mascotScale) / 2;
		const { voxels, unit } = SHAPES[station.prop];
		const hit = voxels.some(
			(v) =>
				Math.abs(v.x * unit - station.mascot.x) < halfW &&
				Math.abs(v.y * unit - station.mascot.y) < halfH &&
				Math.abs(v.z * unit - station.mascot.z) < 2.5
		);
		expect(hit, station.prop).toBe(false);
	}
});
