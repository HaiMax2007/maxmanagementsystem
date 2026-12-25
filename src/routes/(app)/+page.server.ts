import { waktuIni } from '#lib/format.ts';
import { semuaAcara, semuaAngka, semuaRingkasan } from '#lib/server/modul.ts';
import type { PageServerLoad } from './$types';
import { isiForm } from './keuangan/modul.server.ts';
import { terdekat } from './kuliah/modul.server.ts';

export const load: PageServerLoad = async () => {
	const [hariIni, jam] = waktuIni().split('T');
	const [angka, acara, ringkasan, kuliah, transaksi] = await Promise.all([
		semuaAngka(),
		semuaAcara(hariIni),
		semuaRingkasan(),
		terdekat(),
		isiForm()
	]);
	return { hariIni, jam, angka, acara, ringkasan, kuliah, transaksi };
};
