import type { Shape } from '../types';
import { CREAM, INK, RED_500, RED_700, WHITE } from './colors';
import { parseGrid, type Palette } from './grid';

/**
 * O olho, em pixel art. Edite aqui para mudar o desenho.
 * F moldura · S esclera · I íris · P pupila · G brilho · . vazio
 */
export const EYE_ROWS = [
	'....FFFFFFFFFFFFF....',
	'..FFFFFFFFFFFFFFFFF..',
	'.FFFFFSSSSSSSSSFFFFF.',
	'FFFFSSSSSIIISSSSSFFFF',
	'FFFSSSSSGIIIISSSSSFFF',
	'FFSSSSSIIGPPIISSSSSFF',
	'FFSSSSSIIPPPIISSSSSFF',
	'FFSSSSSIIPPPIISSSSSFF',
	'FFFSSSSSIIIIISSSSSFFF',
	'FFFFSSSSSIIISSSSSFFFF',
	'.FFFFFSSSSSSSSSFFFFF.',
	'..FFFFFFFFFFFFFFFFF..',
	'....FFFFFFFFFFFFF....'
];

export const EYE_PALETTE: Palette = {
	F: { color: RED_500, part: 'frame' },
	S: { color: CREAM, part: 'sclera' },
	I: { color: RED_700, part: 'iris' },
	P: { color: INK, part: 'pupil' },
	G: { color: WHITE, part: 'glint' }
};

/** Metade da altura da abertura do olho (linhas 2 a 10), em voxels. */
export const EYE_HALF_HEIGHT = 4;

export const eye: Shape = { id: 'eye', voxels: parseGrid(EYE_ROWS, EYE_PALETTE, 2) };
