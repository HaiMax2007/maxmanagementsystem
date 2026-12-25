import { jalankan, simpanPengaturan } from '#lib/server/db.ts';
import { aksi, bulat, id, opsional, Salah, teks } from '#lib/server/isian.ts';
import { daftarMatkul, daftarSemester, daftarSkala, rekapNilai } from '../modul.server.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [semester, matkul, skala, rekap] = await Promise.all([daftarSemester(), daftarMatkul(), daftarSkala(), rekapNilai()]);
	return { semester, matkul, skala, rekap };
};

export const actions: Actions = {
	nilai: aksi(async (f) => {
		await jalankan('UPDATE matkul SET nilai = $1 WHERE id = $2', opsional(f, 'nilai', 5) || null, id(f));
	}),
	target: aksi(async (f) => {
		await simpanPengaturan('kuliah.sks_lulus', String(bulat(f, 'target', 1, 400)));
	}),
	skala: aksi(async (f) => {
		const bobot = Number(teks(f, 'bobot', 5).replace(',', '.'));
		if (!(bobot >= 0 && bobot <= 4)) throw new Salah('Isi dengan angka dari 0 sampai 4.', 'bobot');
		await jalankan(
			'INSERT INTO skala VALUES ($1, $2) ON CONFLICT (huruf) DO UPDATE SET bobot = excluded.bobot',
			teks(f, 'huruf', 5).toUpperCase(),
			Math.round(bobot * 100)
		);
	}),
	hapusSkala: aksi(async (f) => {
		await jalankan('DELETE FROM skala WHERE huruf = $1', teks(f, 'huruf', 5));
	})
};
