import { waktuIni } from '#lib/format.ts';
import { semuaAcara, semuaAngka, semuaRingkasan } from '#lib/server/modul.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [hariIni, jam] = waktuIni().split('T');
	const [angka, acara, ringkasan] = await Promise.all([semuaAngka(), semuaAcara(hariIni), semuaRingkasan()]);
	return { hariIni, jam, angka, acara, ringkasan };
};
