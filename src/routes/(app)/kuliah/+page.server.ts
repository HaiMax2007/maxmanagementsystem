import { redirect } from '@sveltejs/kit';
import { jalankan } from '#lib/server/db.ts';
import { aksi, bulat, id, opsional, teks } from '#lib/server/isian.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	semester: aksi(async (f) => {
		const nomor = bulat(f, 'nomor', 1, 20);
		const keterangan = opsional(f, 'keterangan', 60);
		if (f.has('id'))
			await jalankan('UPDATE semester SET nomor = $1, keterangan = $2 WHERE id = $3', nomor, keterangan, id(f));
		else await jalankan('INSERT INTO semester (nomor, keterangan) VALUES ($1, $2)', nomor, keterangan);
		redirect(303, `/kuliah?semester=${nomor}`);
	}),
	hapusSemester: aksi(async (f) => {
		await jalankan('DELETE FROM semester WHERE id = $1', id(f));
		redirect(303, '/kuliah');
	}),
	matkul: aksi(async (f) => {
		const isi = [
			id(f, 'semester'),
			opsional(f, 'kode', 30),
			teks(f, 'nama', 120),
			bulat(f, 'sks', 0, 24),
			opsional(f, 'dosen', 120)
		];
		if (f.has('id'))
			await jalankan(
				'UPDATE matkul SET semester_id = $1, kode = $2, nama = $3, sks = $4, dosen = $5 WHERE id = $6',
				...isi,
				id(f)
			);
		else await jalankan('INSERT INTO matkul (semester_id, kode, nama, sks, dosen) VALUES ($1, $2, $3, $4, $5)', ...isi);
	}),
	hapusMatkul: aksi(async (f) => {
		await jalankan('DELETE FROM matkul WHERE id = $1', id(f));
		redirect(303, '/kuliah');
	})
};
