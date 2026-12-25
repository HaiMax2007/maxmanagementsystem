import { geserBulan } from '#lib/format.ts';
import type { LayoutServerLoad } from './$types';
import { bulanDari, daftarKategori, daftarTahun, isiForm, rekapBulanan, transaksiBulan } from './modul.server.ts';

// Data semua tab dimuat sekali, jadi pindah tab tidak menunggu server. Dimuat ulang hanya saat bulannya berganti.
export const load: LayoutServerLoad = async ({ url }) => {
	const bulan = bulanDari(url);
	const [tahun, form, transaksi, rekap, kategoriLalu] = await Promise.all([
		daftarTahun(bulan),
		isiForm(bulan),
		transaksiBulan(bulan),
		rekapBulanan(bulan, 6),
		daftarKategori(geserBulan(bulan, -1))
	]);
	return { dimuat: Date.now(), bulan, tahun, form, transaksi, rekap, kategoriLalu };
};
