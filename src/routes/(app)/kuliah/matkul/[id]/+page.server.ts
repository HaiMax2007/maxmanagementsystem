import { jalankan } from '#lib/server/db.ts';
import { aksi, bulat, id, jam, opsional, Salah } from '#lib/server/isian.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	jadwal: aksi(async (f, { params }) => {
		const mulai = jam(f, 'mulai');
		const selesai = jam(f, 'selesai');
		if (selesai <= mulai) throw new Salah('Jam selesai harus setelah jam mulai.', 'selesai');
		await jalankan(
			'INSERT INTO jadwal (matkul_id, hari, mulai, selesai, ruang) VALUES ($1, $2, $3, $4, $5)',
			Number(params.id), bulat(f, 'hari', 1, 7), mulai, selesai, opsional(f, 'ruang', 60)
		);
	}),
	hapusJadwal: aksi(async (f) => {
		await jalankan('DELETE FROM jadwal WHERE id = $1', id(f));
	})
};
