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

/** Quanto a íris fica à frente da esclera. */
const IRIS_Z = 1.1;
const IRIS_CHARS = /[IPG]/g;

/**
 * Três camadas, da mais importante para a menos (ver fitShape):
 * 1. íris, pupila e brilho, em relevo, para deslizar sobre a esclera ao olhar para os lados;
 * 2. face da frente: moldura e esclera inteira (inclusive sob a íris);
 * 3. face de trás, igual à da frente, que dá espessura.
 */
function buildEye(): Shape['voxels'] {
	const irisRows = EYE_ROWS.map((row) => row.replace(/[^IPG]/g, '.'));
	const baseRows = EYE_ROWS.map((row) => row.replace(IRIS_CHARS, 'S'));
	const iris = parseGrid(irisRows, EYE_PALETTE).map((voxel) => ({ ...voxel, z: IRIS_Z }));
	return [...iris, ...parseGrid(baseRows, EYE_PALETTE, 2)];
}

export const eye: Shape = { id: 'eye', voxels: buildEye() };
