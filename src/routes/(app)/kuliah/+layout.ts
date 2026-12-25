import { hariIni } from '#lib/format.ts';
import type { LayoutLoad } from './$types';

// Dihitung di sini, bukan di server, supaya tetap benar saat datanya salinan dari hari lain.
export const load: LayoutLoad = ({ data }) => ({ ...data, hariIni: hariIni() });
