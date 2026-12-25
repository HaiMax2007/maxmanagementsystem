import { hariIni } from '#lib/format.ts';
import type { LayoutServerLoad } from './$types';
import { daftarMateri, daftarMatkul, daftarSemester, daftarSkala, daftarTugas, jadwalSemester, rekapNilai } from './modul.server.ts';

// Data semua tab dimuat sekali, jadi pindah tab tidak menunggu server. Penyegarannya ada di (app)/+layout.svelte.
// shortcut: isi semua catatan ikut terkirim, muat terpisah kalau catatannya sudah banyak dan panjang.
export const load: LayoutServerLoad = async () => {
	const [semester, matkul, jadwal, tugas, materi, skala, rekap] = await Promise.all([
		daftarSemester(),
		daftarMatkul(),
		jadwalSemester(),
		daftarTugas(),
		daftarMateri(),
		daftarSkala(),
		rekapNilai()
	]);
	return { dimuat: Date.now(), hariIni: hariIni(), semester, matkul, jadwal, tugas, materi, skala, rekap };
};
