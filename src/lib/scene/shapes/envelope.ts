import type { Shape } from '../types';
import { sprite } from './build';
import { CREAM, RED_300 } from './colors';

const ENVELOPE = [
	'rrrrrrrrrrrrr',
	'rrcccccccccrr',
	'rcrcccccccrcr',
	'rccrcccccrccr',
	'rcccrcccrcccr',
	'rccccrrrccccr',
	'rcccccccccccr',
	'rcccccccccccr',
	'rrrrrrrrrrrrr'
];

/** Envelope flutuando ao lado do olho: seção "Contato". */
export const envelope: Shape = {
	id: 'envelope',
	voxels: sprite(5, 4, -1, ENVELOPE, { r: RED_300, c: CREAM }, 2)
};
