import { expect, test } from 'vitest';
import { staticFade } from './static-fade';

test('com animações ligadas a cena acompanha a seção, sem fade', () => {
	expect(staticFade({ motionOn: true, wanted: 3, shown: 1 })).toEqual({ shown: 3, fading: false, swapTo: null });
});

test('pausado e mudando de seção: esconde e agenda a troca', () => {
	expect(staticFade({ motionOn: false, wanted: 2, shown: 1 })).toEqual({ shown: 1, fading: true, swapTo: 2 });
});

test('pausado e de volta à seção já mostrada: a cena volta a aparecer (não fica presa invisível)', () => {
	expect(staticFade({ motionOn: false, wanted: 1, shown: 1 })).toEqual({ shown: 1, fading: false, swapTo: null });
});
