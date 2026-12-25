import { geserBulan } from '#lib/format.ts';
import { bulanDari, daftarTahun, daftarKategori, rekapBulanan } from '../modul.server.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const bulan = bulanDari(url);
	const [tahun, rekap, kini, sebelum] = await Promise.all([
		daftarTahun(bulan),
		rekapBulanan(bulan, 6),
		daftarKategori(bulan),
		daftarKategori(geserBulan(bulan, -1))
	]);
	const lalu = new Map(sebelum.map((k) => [k.id, k.total]));
	return {
		bulan,
		tahun,
		rekap,
		kategori: kini
			.map((k) => ({ id: k.id, nama: k.nama, jenis: k.jenis, urutan: k.urutan, total: k.total, lalu: lalu.get(k.id) ?? 0 }))
			.filter((k) => k.total || k.lalu)
			.sort((a, b) => b.total - a.total)
	};
};
