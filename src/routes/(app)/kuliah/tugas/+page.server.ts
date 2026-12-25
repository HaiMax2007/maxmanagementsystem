import { hariIni } from '#lib/format.ts';
import { jalankan } from '#lib/server/db.ts';
import { aksi, bulat, id, teks, waktu } from '#lib/server/isian.ts';
import { daftarTugas, matkulBerjalan } from '../modul.server.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [tugas, matkul] = await Promise.all([daftarTugas(), matkulBerjalan()]);
	return { hariIni: hariIni(), tugas, matkul: matkul.map(({ id, nama }) => ({ id, nama })) };
};

export const actions: Actions = {
	simpan: aksi(async (f) => {
		const isi = [id(f, 'matkul'), teks(f, 'judul'), waktu(f, 'tenggat')];
		if (f.has('id'))
			await jalankan('UPDATE tugas SET matkul_id = $1, judul = $2, tenggat = $3 WHERE id = $4', ...isi, id(f));
		else await jalankan('INSERT INTO tugas (matkul_id, judul, tenggat) VALUES ($1, $2, $3)', ...isi);
	}),
	centang: aksi(async (f) => {
		await jalankan('UPDATE tugas SET selesai = $1 WHERE id = $2', bulat(f, 'selesai', 0, 1), id(f));
	}),
	hapus: aksi(async (f) => {
		await jalankan('DELETE FROM tugas WHERE id = $1', id(f));
	})
};
